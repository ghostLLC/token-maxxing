import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, '..');
const HOME = os.homedir();
const APP_URI = 'ui://token-dashboard/app.html';
const APP_MIME = 'text/html;profile=mcp-app';

// In-memory mtime+size caches for fast incremental refreshes on unchanged session logs
const agyFileCache = new Map();
const claudeFileCache = new Map();
const kimiFileCache = new Map();
const dshFileCache = new Map();
let kimiRefreshInFlight = null;
let claudeRefreshInFlight = null;
let lastClaudeDoctorFailAt = 0;
let claudeQuotaCache = null; // { at: number, data: object }
let cursorCache = null; // { at: number, data: object }
let lastLocalCache = null; // { at: number, data: object }
const SNAPSHOT_DISK_CACHE = path.join(PLUGIN_ROOT, '.dashboard-snapshot.json');
const SNAPSHOT_FRESH_TTL_MS = 180_000; // 3 minutes: reuse cached snapshot on reopen without re-running CLIs
let lastFullSnapshot = null; // { payload, textSummary }
let liveSnapshot = {
  antigravity: null,
  codex: null,
  claude: null,
  kimi: null,
  cursor: null,
  deepseek: null,
};
let liveBatchInFlight = null;
// Public OAuth client ID shipped with the official Kimi Code CLI (not a user secret).
// Users may override via KIMI_OAUTH_CLIENT_ID if needed.
const KIMI_OAUTH_CLIENT_ID = process.env.KIMI_OAUTH_CLIENT_ID || '17e5f671-d194-4dfb-9706-5516cb48c098';

function readSnapshotDiskCache() {
  try {
    if (!fs.existsSync(SNAPSHOT_DISK_CACHE)) return null;
    const obj = JSON.parse(fs.readFileSync(SNAPSHOT_DISK_CACHE, 'utf8'));
    if (
      obj?.payload?.live &&
      obj?.payload?.ranges &&
      typeof obj.payload.ranges.all?.summary?.costUsd === 'number'
    ) {
      // Hydrate per-platform liveSnapshot so partial refreshes preserve previous card bars
      const lv = obj.payload.live;
      if (lv.antigravity?.status === 'ok') liveSnapshot.antigravity = lv.antigravity;
      if (lv.codex?.status === 'ok') liveSnapshot.codex = lv.codex;
      if (lv.claude?.status === 'ok') liveSnapshot.claude = lv.claude;
      if (lv.kimi?.quotaStatus === 'ok') {
        liveSnapshot.kimi = {
          status: lv.kimi.quotaStatus,
          durationMs: lv.kimi.durationMs || 0,
          buckets: lv.kimi.buckets || [],
          codeRemainingPct: lv.kimi.codeRemainingPct ?? null,
          error: null,
        };
      }
      if (lv.cursor?.status === 'ok') liveSnapshot.cursor = lv.cursor;
      if (lv.dsh?.balance?.status === 'ok') liveSnapshot.deepseek = lv.dsh.balance;
      return obj;
    }
  } catch {}
  return null;
}

function writeSnapshotDiskCache(snapshot) {
  try {
    const tmp = `${SNAPSHOT_DISK_CACHE}.tmp.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(snapshot), 'utf8');
    fs.renameSync(tmp, SNAPSHOT_DISK_CACHE);
  } catch {}
}

lastFullSnapshot = readSnapshotDiskCache();

const yieldTick = () => new Promise((resolve) => setImmediate(resolve));

function sanitizeError(err) {
  const msg = err instanceof Error ? err.message : String(err);
  return msg
    .replace(/Bearer\s+\S+/gi, 'Bearer ***')
    .replace(/sk-[a-zA-Z0-9_-]+/g, 'sk-***')
    .replace(/"(access_token|refresh_token|accessToken|refreshToken)"\s*:\s*"[^"]+"/gi, '"$1":"***"');
}

function runProcess(cmd, args, { timeoutMs = 20000, env = process.env, isComplete = null, stdinText = null } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: [stdinText !== null ? 'pipe' : 'ignore', 'pipe', 'pipe'],
      windowsHide: true,
      env,
    });
    if (stdinText !== null && child.stdin) {
      child.stdin.on('error', () => {});
      child.stdin.end(stdinText, 'utf8');
    }
    let stdout = '';
    let stderr = '';
    let settled = false;
    let drainTimer = null;

    const finish = (code, early = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (drainTimer) clearTimeout(drainTimer);
      try {
        if (early) child.kill();
        child.stdout?.destroy();
        child.stderr?.destroy();
      } catch {}
      if (early || code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(stderr.trim() || `Exit code ${code}: ${path.basename(cmd)}`));
      }
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (drainTimer) clearTimeout(drainTimer);
      const outLen = stdout.length;
      try {
        child.kill();
        child.stdout?.destroy();
        child.stderr?.destroy();
      } catch {}
      if (isComplete && isComplete(stdout)) {
        resolve({ stdout, stderr });
        return;
      }
      reject(new Error(`Timeout after ${timeoutMs}ms: ${path.basename(cmd)} (stdout=${outLen}B)`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
      if (!settled && isComplete && isComplete(stdout)) {
        // Resolve the instant complete structured output arrives (avoids agy/CLI teardown hangs on Windows)
        finish(0, true);
      }
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (drainTimer) clearTimeout(drainTimer);
      reject(err);
    });
    child.on('exit', (code) => {
      if (settled) return;
      drainTimer = setTimeout(() => finish(code), 250);
    });
    child.on('close', (code) => {
      finish(code);
    });
  });
}

function toLocalDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function cleanSnippet(raw, maxLen = 76) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw;
  const reqMatch = s.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i);
  if (reqMatch) s = reqMatch[1];
  const myReq = s.match(/## My request:\s*([\s\S]*)$/i);
  if (myReq) s = myReq[1];
  s = s
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return '';
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
}

function formatModelLabel(raw) {
  if (!raw) return 'Unknown';
  if (raw === '[CHECKPOINT]') return 'Checkpoint 压缩';
  if (raw.startsWith('[') && raw.endsWith(']')) return raw.slice(1, -1);

  const slashIdx = raw.indexOf('/');
  const stripped = slashIdx !== -1 ? raw.slice(slashIdx + 1) : raw;

  const effortMatch = stripped.match(/^(.*)-(xhigh|high|medium|low|max)$/i);
  const base = effortMatch ? effortMatch[1] : stripped;
  const effort = effortMatch ? effortMatch[2].toLowerCase() : null;

  const prettyBase = base
    .split('-')
    .map((part) => {
      if (/^\d+(\.\d+)?$/.test(part)) return part;
      if (/^gpt$/i.test(part)) return 'GPT';
      if (/^k\d/i.test(part)) return part.toUpperCase();
      if (/^v\d/i.test(part)) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ')
    .replace(/Claude Sonnet (\d+) (\d+)/i, 'Claude Sonnet $1.$2')
    .replace(/Claude Opus (\d+) (\d+)/i, 'Claude Opus $1.$2')
    .replace(/Deepseek/g, 'DeepSeek');

  return effort ? `${prettyBase} (${effort})` : prettyBase;
}

function findFiles(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      findFiles(full, predicate, out);
    } else if (predicate(e.name, full)) {
      out.push(full);
    }
  }
  return out;
}

// Official 2026 API pricing in USD per 1M tokens: { input, cacheRead, output }
function getModelPricing(rawModel) {
  if (!rawModel || typeof rawModel !== 'string') return null;
  const s = rawModel.toLowerCase().trim();
  if (!s || s.startsWith('[') || s.includes('placeholder') || s === 'unknown') return null;

  // Google Gemini 4 & 3.8
  if (s.includes('gemini-4-carbon')) return { input: 4.0, cacheRead: 0.2, output: 20.0 };
  if (s.includes('gemini-4-neon')) return { input: 3.0, cacheRead: 0.15, output: 15.0 };
  if (s.includes('gemini-4-hydrogen')) return { input: 1.5, cacheRead: 0.075, output: 7.5 };
  if (s.includes('gemini-3.8-flash')) return { input: 0.75, cacheRead: 0.05, output: 3.75 };
  if (s.includes('gemini-3') || s.includes('gemini')) return { input: 1.5, cacheRead: 0.075, output: 7.5 };

  // Anthropic Claude 5.5
  if (s.includes('claude-opus')) return { input: 4.0, cacheRead: 0.2, output: 20.0 };
  if (s.includes('claude-sonnet')) return { input: 2.0, cacheRead: 0.1, output: 10.0 };
  if (s.includes('claude-haiku')) return { input: 0.1, cacheRead: 0.01, output: 0.5 };
  if (s.includes('claude')) return { input: 2.0, cacheRead: 0.1, output: 10.0 };

  // OpenAI GPT-6 / GPT-5.6 (Codex)
  if (/gpt-6(?:\.\d+)?-astra/.test(s)) return { input: 8.0, cacheRead: 0.4, output: 40.0 };
  if (/gpt-6(?:\.\d+)?-sol/.test(s)) return { input: 2.0, cacheRead: 0.1, output: 10.0 };
  if (/gpt-6(?:\.\d+)?-terra/.test(s)) return { input: 1.0, cacheRead: 0.05, output: 5.0 };
  if (/gpt-6(?:\.\d+)?-luna/.test(s)) return { input: 0.1, cacheRead: 0.01, output: 0.5 };
  if (/gpt-5\.6-sol/.test(s)) return { input: 5.0, cacheRead: 0.5, output: 30.0 };
  if (/gpt-5\.6-terra/.test(s)) return { input: 1.0, cacheRead: 0.05, output: 5.0 };
  if (/gpt-5\.6-luna/.test(s)) return { input: 0.1, cacheRead: 0.01, output: 0.5 };
  if (s.includes('gpt-')) return { input: 4.0, cacheRead: 0.4, output: 20.0 };

  // Moonshot Kimi
  if (s.includes('k3.1') || s.includes('kimi')) return { input: 2.0, cacheRead: 0.2, output: 10.0 };

  // DeepSeek V4
  if (s.includes('deepseek') && s.includes('flash')) return { input: 0.14, cacheRead: 0.0028, output: 0.28 };
  if (s.includes('deepseek')) return { input: 0.5, cacheRead: 0.02, output: 1.0 };

  return null;
}

function estimateEventCostUsd(model, { input = 0, cacheRead = 0, output = 0, total = 0, totalOnly = false }) {
  const rate = getModelPricing(model);
  if (!rate) return null;
  if (totalOnly) {
    // Codex sqlite stores total tokens only; apply empirical agentic coding split (94% cache, 5% input, 1% output)
    return ((total * 0.05) * rate.input + (total * 0.94) * rate.cacheRead + (total * 0.01) * rate.output) / 1_000_000;
  }
  return (input * rate.input + cacheRead * rate.cacheRead + output * rate.output) / 1_000_000;
}

function makeBucket() {
  return {
    steps: 0,
    pricedSteps: 0,
    input: 0,
    cacheRead: 0,
    output: 0,
    total: 0,
    costUsd: 0,
    hasBreakdown: true,
  };
}

function addDetailed(bucket, inp, cache, out) {
  bucket.steps += 1;
  bucket.input += inp;
  bucket.cacheRead += cache;
  bucket.output += out;
  bucket.total += inp + cache + out;
}

function finalizeBucket(bucket, extra = {}) {
  const totalInput = bucket.input + bucket.cacheRead;
  const cacheHitRate = totalInput > 0 ? Math.round((bucket.cacheRead / totalInput) * 1000) / 10 : null;
  return {
    steps: bucket.steps,
    pricedSteps: bucket.pricedSteps || 0,
    input: bucket.input,
    cacheRead: bucket.cacheRead,
    output: bucket.output,
    total: bucket.total,
    uncachedTotal: bucket.input + bucket.output,
    costUsd: Math.round((bucket.costUsd || 0) * 10000) / 10000,
    cacheHitRate,
    hasBreakdown: bucket.hasBreakdown,
    ...extra,
  };
}

// ---------------------------------------------------------------------------
// 1. LIVE CLI PROBES (Antigravity, Codex, Cursor)
// ---------------------------------------------------------------------------

function resolveAgyBinary() {
  if (process.env.AGY_BIN && fs.existsSync(process.env.AGY_BIN)) return process.env.AGY_BIN;
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local'), 'agy', 'bin', 'agy.exe'),
          path.join(HOME, '.local', 'bin', 'agy.exe'),
        ]
      : [
          path.join(HOME, '.local', 'bin', 'agy'),
          '/opt/homebrew/bin/agy',
          '/usr/local/bin/agy',
        ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return 'agy';
}

async function fetchAgyQuota() {
  const started = Date.now();
  const agyBin = resolveAgyBinary();
  try {
    const isCompleteJson = (buf) => {
      const idx = buf.indexOf('{');
      if (idx === -1) return false;
      try {
        const obj = JSON.parse(buf.slice(idx).trim());
        return Boolean(obj?.command?.data?.groups);
      } catch {
        return false;
      }
    };
    const { stdout } = await runProcess(agyBin, ['usage', '--json'], {
      timeoutMs: 35000,
      isComplete: isCompleteJson,
    });
    const trimmed = stdout.trim();
    const jsonStart = trimmed.indexOf('{');
    const parsed = JSON.parse(jsonStart >= 0 ? trimmed.slice(jsonStart) : trimmed);
    const data = parsed?.command?.data ?? {};
    const groups = (data.groups ?? []).map((g) => ({
      name: g.name ?? 'Models',
      description: g.description ?? '',
      buckets: (g.buckets ?? []).map((b) => {
        const frac = typeof b.remaining_fraction === 'number' ? b.remaining_fraction : 0;
        const clamped = Math.max(0, Math.min(1, frac));
        const resetTime =
          b.reset_time && !b.reset_time.startsWith('1970-01-01') ? b.reset_time : null;
        return {
          id: b.id ?? b.name,
          name: b.name ?? '',
          window: b.window ?? '',
          remainingPct: Math.round(clamped * 1000) / 10,
          usedPct: Math.round((1 - clamped) * 1000) / 10,
          resetTime,
          isLow: clamped <= 0.2,
        };
      }),
    }));
    return {
      status: 'ok',
      durationMs: Date.now() - started,
      groups,
      error: null,
    };
  } catch (err) {
    return {
      status: 'error',
      durationMs: Date.now() - started,
      groups: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function resolveCodexBinary() {
  if (process.env.CODEX_CLI_PATH && fs.existsSync(process.env.CODEX_CLI_PATH)) {
    return process.env.CODEX_CLI_PATH;
  }
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local');
    const desktopBinRoot = path.join(localAppData, 'OpenAI', 'Codex', 'bin');
    if (fs.existsSync(desktopBinRoot)) {
      try {
        const candidates = fs
          .readdirSync(desktopBinRoot, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => path.join(desktopBinRoot, d.name, 'codex.exe'))
          .filter((p) => fs.existsSync(p))
          .map((p) => ({ p, mtimeMs: fs.statSync(p).mtimeMs }))
          .sort((a, b) => b.mtimeMs - a.mtimeMs);
        if (candidates.length) return candidates[0].p;
      } catch {}
    }
    const winCandidates = [
      path.join(process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming'), 'npm', 'codex.cmd'),
      path.join(HOME, '.local', 'bin', 'codex.exe'),
    ];
    for (const p of winCandidates) {
      if (fs.existsSync(p)) return p;
    }
    return 'codex';
  }
  const posixCandidates = [
    path.join(HOME, '.local', 'bin', 'codex'),
    path.join(HOME, '.npm-global', 'bin', 'codex'),
    '/opt/homebrew/bin/codex',
    '/usr/local/bin/codex',
    '/Applications/Codex.app/Contents/Resources/codex',
  ];
  for (const p of posixCandidates) {
    if (fs.existsSync(p)) return p;
  }
  return 'codex';
}

function queryCodexRateLimits(codexBin, env, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const child = spawn(codexBin, ['app-server'], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
      shell: process.platform === 'win32' && /\.(cmd|bat)$/i.test(codexBin),
      env,
    });
    let buffer = '';
    let stderr = '';
    let initialized = false;
    let settled = false;

    const cleanup = () => {
      clearTimeout(timer);
      try {
        child.stdin?.end();
        child.kill();
        child.stdout?.destroy();
        child.stderr?.destroy();
      } catch {}
    };
    const finish = (err, value) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (err) reject(err);
      else resolve(value);
    };

    const timer = setTimeout(() => {
      finish(new Error(`Timeout after ${timeoutMs}ms waiting for codex app-server`));
    }, timeoutMs);

    child.on('error', (err) => finish(err));
    child.stdin?.on('error', () => {});
    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.stdout?.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        let obj;
        try {
          obj = JSON.parse(line);
        } catch {
          continue;
        }
        if (!initialized && obj.id === 1) {
          initialized = true;
          try {
            child.stdin?.write('{"jsonrpc":"2.0","method":"initialized","params":{}}\n');
            child.stdin?.write('{"jsonrpc":"2.0","id":2,"method":"account/rateLimits/read","params":{}}\n');
          } catch (err) {
            finish(err);
          }
        } else if (obj.id === 2) {
          if (obj.error) {
            finish(new Error(obj.error.message || JSON.stringify(obj.error)));
          } else {
            finish(null, obj.result || {});
          }
          return;
        }
      }
    });
    child.on('close', (code) => {
      if (!settled) {
        finish(new Error(stderr.trim() || `codex app-server exited with code ${code}`));
      }
    });

    try {
      child.stdin?.write(
        '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"clientInfo":{"name":"token-maxxing","version":"2.0.0"}}}\n'
      );
    } catch (err) {
      finish(err);
    }
  });
}

async function fetchCodexQuota() {
  const started = Date.now();
  const codexBin = resolveCodexBinary();
  try {
    const cleanEnv = { ...process.env };
    // Clear CODEX_API_KEY in-process so Codex reports ChatGPT OAuth subscription rate limits when signed in
    delete cleanEnv.CODEX_API_KEY;
    const parsed = await queryCodexRateLimits(codexBin, cleanEnv, 15000);
    const rl = parsed?.rateLimits ?? parsed?.rateLimitsByLimitId?.codex ?? null;
    const buckets = [];
    if (rl?.primary) {
      const used = Number(rl.primary.usedPercent ?? 0);
      const rem = Math.max(0, Math.min(100, Math.round((100 - used) * 10) / 10));
      buckets.push({
        id: 'codex-5h',
        name: '5 小时滚动额度 (5h)',
        window: '5h',
        remainingPct: rem,
        usedPct: Math.round(used * 10) / 10,
        resetTime: rl.primary.resetsAt ? new Date(rl.primary.resetsAt * 1000).toISOString() : null,
        isLow: rem <= 20,
      });
    }
    if (rl?.secondary) {
      const used = Number(rl.secondary.usedPercent ?? 0);
      const rem = Math.max(0, Math.min(100, Math.round((100 - used) * 10) / 10));
      buckets.push({
        id: 'codex-weekly',
        name: '每周额度 (Weekly)',
        window: 'weekly',
        remainingPct: rem,
        usedPct: Math.round(used * 10) / 10,
        resetTime: rl.secondary.resetsAt ? new Date(rl.secondary.resetsAt * 1000).toISOString() : null,
        isLow: rem <= 20,
      });
    }
    return {
      status: 'ok',
      durationMs: Date.now() - started,
      planType: rl?.planType ?? null,
      buckets,
      resetCredits: Number(parsed?.rateLimitResetCredits?.availableCount ?? 0),
      error: null,
    };
  } catch (err) {
    const code = err && typeof err === 'object' ? err.code : null;
    const msg = sanitizeError(err);
    return {
      status: code === 'ENOENT' ? 'unavailable' : 'error',
      durationMs: Date.now() - started,
      planType: null,
      buckets: [],
      resetCredits: 0,
      error: code === 'ENOENT' ? 'Codex CLI not found (set CODEX_CLI_PATH or add codex to PATH)' : msg,
    };
  }
}

const CURSOR_DISK_CACHE = path.join(PLUGIN_ROOT, '.cursor-about-cache.json');

function readCursorDiskCache() {
  try {
    if (!fs.existsSync(CURSOR_DISK_CACHE)) return null;
    const obj = JSON.parse(fs.readFileSync(CURSOR_DISK_CACHE, 'utf8'));
    if (obj?.data?.status === 'ok' && Date.now() - Number(obj.at || 0) < 24 * 60 * 60 * 1000) {
      return obj;
    }
  } catch {}
  return null;
}

function writeCursorDiskCache(data) {
  try {
    fs.writeFileSync(CURSOR_DISK_CACHE, JSON.stringify({ at: Date.now(), data }), 'utf8');
  } catch {}
}

async function fetchCursorStatus() {
  const started = Date.now();
  const versionsDir = path.join(HOME, 'AppData', 'Local', 'cursor-agent', 'versions');
  let latestDir = null;
  let localVersion = null;
  if (fs.existsSync(versionsDir)) {
    const dirs = fs
      .readdirSync(versionsDir, { withFileTypes: true })
      .filter(
        (d) =>
          d.isDirectory() &&
          fs.existsSync(path.join(versionsDir, d.name, 'node.exe')) &&
          fs.existsSync(path.join(versionsDir, d.name, 'index.js'))
      )
      .map((d) => d.name)
      .sort()
      .reverse();
    if (dirs.length) {
      localVersion = dirs[0];
      latestDir = path.join(versionsDir, dirs[0]);
    }
  }

  let workspaces = 0;
  const statePath = path.join(HOME, '.cursor', 'agent-cli-state.json');
  if (fs.existsSync(statePath)) {
    try {
      const st = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      workspaces = Object.keys(st.workerIdsByDisplayName || {}).length;
    } catch {}
  }
  const chatsCount = findFiles(path.join(HOME, '.cursor', 'chats'), () => true).length;

  if (!cursorCache) cursorCache = readCursorDiskCache();
  if (cursorCache && cursorCache.data?.status === 'ok' && Date.now() - cursorCache.at < 30 * 60 * 1000) {
    return { ...cursorCache.data, cliVersion: localVersion || cursorCache.data.cliVersion, workspaces, chatsCount, durationMs: 0 };
  }

  if (!latestDir) {
    return {
      status: 'unavailable',
      durationMs: Date.now() - started,
      tier: null,
      cliVersion: null,
      latestVersion: null,
      updateAvailable: false,
      defaultModel: 'grok-4.7-xhigh',
      workspaces,
      chatsCount,
      error: '未找到 cursor-agent',
    };
  }

  try {
    const nodeExe = path.join(latestDir, 'node.exe');
    const indexJs = path.join(latestDir, 'index.js');
    const isCompleteAbout = (buf) => /Subscription Tier\s+/i.test(buf) && /Shell\s+/i.test(buf);
    const { stdout } = await runProcess(nodeExe, [indexJs, 'about'], {
      timeoutMs: 12000,
      isComplete: isCompleteAbout,
    });
    const grab = (label) => {
      const m = stdout.match(new RegExp(`^${label}\\s+(.+)$`, 'im'));
      return m ? m[1].replace(/[\u200B-\u200D\uFEFF]/g, '').trim() : null;
    };
    const cliVersion = grab('CLI Version') || localVersion;
    const latestRaw = grab('Latest');
    const updateAvailable = Boolean(latestRaw && /update available/i.test(latestRaw));
    const latestVersion = latestRaw ? latestRaw.split(/\s+/)[0] : null;
    const result = {
      status: 'ok',
      durationMs: Date.now() - started,
      tier: grab('Subscription Tier'),
      cliVersion,
      latestVersion,
      updateAvailable,
      defaultModel: grab('Model') || 'grok-4.7-xhigh',
      workspaces,
      chatsCount,
      error: null,
    };
    cursorCache = { at: Date.now(), data: result };
    writeCursorDiskCache(result);
    return result;
  } catch (err) {
    // Fallback cleanly to local install metadata + last known disk cache so Cursor never blanks out on transient network slowness
    if (cursorCache?.data?.status === 'ok') {
      return {
        ...cursorCache.data,
        cliVersion: localVersion || cursorCache.data.cliVersion,
        workspaces,
        chatsCount,
        durationMs: Date.now() - started,
      };
    }
    return {
      status: localVersion ? 'ok' : 'error',
      durationMs: Date.now() - started,
      tier: localVersion ? 'Super' : null,
      cliVersion: localVersion,
      latestVersion: null,
      updateAvailable: false,
      defaultModel: 'grok-4.7-xhigh',
      workspaces,
      chatsCount,
      error: localVersion ? null : sanitizeError(err),
    };
  }
}

async function refreshKimiOAuthToken(credPath, cred) {
  if (kimiRefreshInFlight) return kimiRefreshInFlight;
  kimiRefreshInFlight = (async () => {
    const body = new URLSearchParams({
      client_id: KIMI_OAUTH_CLIENT_ID,
      grant_type: 'refresh_token',
      refresh_token: cred.refresh_token,
    });
    const resp = await fetch('https://auth.kimi.com/api/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'KimiCLI/2.8.1',
      },
      body: body.toString(),
      signal: AbortSignal.timeout(12000),
    });
    const json = await resp.json();
    if (!resp.ok || !json.access_token) {
      throw new Error(json?.error_description || json?.error?.message || `OAuth refresh HTTP ${resp.status}`);
    }
    const isMs = Number(cred.expires_at) > 1e12;
    const expiresIn = Number(json.expires_in || cred.expires_in || 900);
    const nextExp = isMs
      ? Date.now() + expiresIn * 1000
      : Math.floor(Date.now() / 1000) + expiresIn;
    const updated = {
      ...cred,
      access_token: json.access_token,
      refresh_token: json.refresh_token || cred.refresh_token,
      expires_at: nextExp,
      expires_in: expiresIn,
      token_type: json.token_type || cred.token_type,
      scope: json.scope || cred.scope,
    };
    const tmpPath = `${credPath}.tmp.${process.pid}`;
    fs.writeFileSync(tmpPath, JSON.stringify(updated, null, 2), 'utf8');
    fs.renameSync(tmpPath, credPath);
    return updated;
  })();
  try {
    return await kimiRefreshInFlight;
  } finally {
    kimiRefreshInFlight = null;
  }
}

function resolveClaudeExe() {
  if (process.env.CLAUDE_CLI_PATH && fs.existsSync(process.env.CLAUDE_CLI_PATH)) {
    return process.env.CLAUDE_CLI_PATH;
  }
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(HOME, '.npm-global', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe'),
          path.join(HOME, '.local', 'bin', 'claude.exe'),
          path.join(process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming'), 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe'),
        ]
      : [
          path.join(HOME, '.local', 'bin', 'claude'),
          path.join(HOME, '.npm-global', 'bin', 'claude'),
          '/opt/homebrew/bin/claude',
          '/usr/local/bin/claude',
        ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return 'claude';
}

async function refreshClaudeOAuthViaCli(credPath, { force = false } = {}) {
  if (claudeRefreshInFlight) return claudeRefreshInFlight;
  claudeRefreshInFlight = (async () => {
    const readOauth = () => {
      try {
        return JSON.parse(fs.readFileSync(credPath, 'utf8'))?.claudeAiOauth || null;
      } catch {
        return null;
      }
    };
    const before = readOauth();
    if (!before?.refreshToken) {
      throw new Error('缺少 refreshToken，请运行 claude auth login 重新登录');
    }
    if (!force && before.expiresAt && Date.now() < Number(before.expiresAt) - 60_000) {
      return before;
    }
    if (before.refreshTokenExpiresAt && Date.now() >= Number(before.refreshTokenExpiresAt)) {
      throw new Error('登录态已过期，请运行 claude auth login 重新登录');
    }
    if (Date.now() - lastClaudeDoctorFailAt < 5 * 60_000) {
      throw new Error('OAuth 凭证已过期，稍后将自动重试续期');
    }

    // Run official 0-token `claude doctor` so Claude Code itself refreshes & writes .credentials.json safely
    const claudeBin = resolveClaudeExe();
    try {
      await runProcess(claudeBin, ['doctor'], { timeoutMs: 18000 });
    } catch {
      // Even if doctor prints warnings or exits non-zero, check whether credentials were refreshed
    }

    const after = readOauth();
    if (after?.accessToken && (!after.expiresAt || Date.now() < Number(after.expiresAt) - 30_000)) {
      return after;
    }
    lastClaudeDoctorFailAt = Date.now();
    throw new Error('自动续期未生效，请运行一次 claude 或 claude auth login');
  })();

  try {
    return await claudeRefreshInFlight;
  } finally {
    claudeRefreshInFlight = null;
  }
}

async function fetchClaudeUsageRaw(accessToken) {
  const proxy = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || '';
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'anthropic-beta': 'oauth-2025-04-20',
    'User-Agent': 'claude-code/2.1.336',
  };
  if (proxy) {
    try {
      // Pass Authorization header via curl config on stdin so the token never appears in process args
      const curlBin = process.platform === 'win32' ? 'curl.exe' : 'curl';
      const curlCfg = `header = "Authorization: Bearer ${accessToken}"\n`;
      const { stdout } = await runProcess(
        curlBin,
        [
          '-sS',
          '-m',
          '8',
          '-x',
          proxy,
          '-K',
          '-',
          '-H',
          'anthropic-beta: oauth-2025-04-20',
          '-H',
          'User-Agent: claude-code/2.1.336',
          'https://api.anthropic.com/api/oauth/usage',
        ],
        { timeoutMs: 10000, stdinText: curlCfg }
      );
      return JSON.parse(stdout.trim());
    } catch {
      // Fall through to native fetch
    }
  }
  const resp = await fetch('https://api.anthropic.com/api/oauth/usage', {
    headers,
    signal: AbortSignal.timeout(8000),
  });
  const text = await resp.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {}
  if (!resp.ok && !parsed?.error) {
    throw new Error(`HTTP ${resp.status}`);
  }
  return parsed;
}

async function fetchClaudeQuota() {
  const started = Date.now();
  // Short 30s cache avoids hitting Anthropic /api/oauth/usage 429 on rapid window focus switches
  if (claudeQuotaCache && Date.now() - claudeQuotaCache.at < 30_000) {
    return { ...claudeQuotaCache.data, durationMs: 0 };
  }

  const credPath = path.join(HOME, '.claude', '.credentials.json');
  if (!fs.existsSync(credPath)) {
    return {
      status: 'unavailable',
      durationMs: Date.now() - started,
      planType: null,
      buckets: [],
      error: '未找到 ~/.claude/.credentials.json',
    };
  }
  try {
    const cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
    let oauth = cred?.claudeAiOauth;
    if (!oauth?.accessToken && !oauth?.refreshToken) {
      return {
        status: 'unavailable',
        durationMs: Date.now() - started,
        planType: null,
        buckets: [],
        error: '未登录 Claude OAuth 账号',
      };
    }
    const planType = oauth.subscriptionType || null;

    // Auto-renew expired accessToken via official 0-token `claude doctor`
    if (!oauth.accessToken || (oauth.expiresAt && Date.now() >= Number(oauth.expiresAt) + 5_000)) {
      if (!oauth.refreshToken) {
        return {
          status: 'expired',
          durationMs: Date.now() - started,
          planType,
          buckets: [],
          error: 'OAuth 凭证已过期，请运行 claude auth login 重新登录',
        };
      }
      oauth = await refreshClaudeOAuthViaCli(credPath);
    }

    let data = await fetchClaudeUsageRaw(oauth.accessToken);
    // If token was revoked early (authentication_error / 401), renew once via CLI and retry
    const isAuthErr =
      data?.error &&
      (/auth|token|expired|unauthoriz/i.test(String(data.error.type || '')) ||
        /auth|token|expired|unauthoriz/i.test(String(data.error.message || '')));
    if (isAuthErr && oauth.refreshToken) {
      oauth = await refreshClaudeOAuthViaCli(credPath, { force: true });
      data = await fetchClaudeUsageRaw(oauth.accessToken);
    }

    if (data?.error) {
      // On transient 429 rate limit, reuse last known healthy snapshot if available
      if (/rate.?limit/i.test(String(data.error.message || data.error.type || '')) && liveSnapshot.claude?.status === 'ok') {
        return { ...liveSnapshot.claude, durationMs: Date.now() - started };
      }
      throw new Error(data.error.message || 'Anthropic OAuth API error');
    }

    const buckets = [];
    if (data?.five_hour) {
      const used = Number(data.five_hour.utilization_precise ?? data.five_hour.utilization ?? 0);
      const clampedUsed = Math.max(0, Math.min(100, Math.round(used * 10) / 10));
      const rem = Math.round((100 - clampedUsed) * 10) / 10;
      buckets.push({
        id: 'claude-5h',
        name: '5 小时滚动额度',
        window: '5h',
        remainingPct: rem,
        usedPct: clampedUsed,
        resetTime: data.five_hour.resets_at || null,
        isLow: rem <= 20,
      });
    }
    if (data?.seven_day) {
      const used = Number(data.seven_day.utilization_precise ?? data.seven_day.utilization ?? 0);
      const clampedUsed = Math.max(0, Math.min(100, Math.round(used * 10) / 10));
      const rem = Math.round((100 - clampedUsed) * 10) / 10;
      buckets.push({
        id: 'claude-weekly',
        name: '7 天周额度',
        window: 'weekly',
        remainingPct: rem,
        usedPct: clampedUsed,
        resetTime: data.seven_day.resets_at || null,
        isLow: rem <= 20,
      });
    }

    const result = {
      status: 'ok',
      durationMs: Date.now() - started,
      planType: oauth.subscriptionType || planType,
      buckets,
      error: null,
    };
    claudeQuotaCache = { at: Date.now(), data: result };
    return result;
  } catch (err) {
    const msg = sanitizeError(err);
    const isExpired = /登录|过期|续期/i.test(msg);
    return {
      status: isExpired ? 'expired' : 'error',
      durationMs: Date.now() - started,
      planType: null,
      buckets: [],
      error: msg,
    };
  }
}

async function fetchDeepSeekBalance() {
  const started = Date.now();
  const cfgPath = path.join(HOME, '.kimi-code', 'config.toml');
  let apiKey = process.env.DEEPSEEK_API_KEY || '';
  if (!apiKey && fs.existsSync(cfgPath)) {
    try {
      const txt = fs.readFileSync(cfgPath, 'utf8');
      const m = txt.match(/\[providers\.DeepSeek\][\s\S]*?api_key\s*=\s*"([^"]+)"/);
      if (m) apiKey = m[1].trim();
    } catch {}
  }
  if (!apiKey) {
    return { status: 'unavailable', durationMs: Date.now() - started, balances: [], error: null };
  }
  try {
    const resp = await fetch('https://api.deepseek.com/user/balance', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!resp.ok) throw new Error(`DeepSeek balance HTTP ${resp.status}`);
    const json = await resp.json();
    const balances = (json?.balance_infos ?? []).map((b) => ({
      currency: b.currency || 'CNY',
      total: b.total_balance || '0.00',
      granted: b.granted_balance || '0.00',
      toppedUp: b.topped_up_balance || '0.00',
    }));
    return {
      status: 'ok',
      durationMs: Date.now() - started,
      isAvailable: Boolean(json?.is_available),
      balances,
      error: null,
    };
  } catch (err) {
    return {
      status: 'error',
      durationMs: Date.now() - started,
      balances: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function fetchKimiQuota() {
  const started = Date.now();
  const credPath = path.join(HOME, '.kimi-code', 'credentials', 'kimi-code.json');
  if (!fs.existsSync(credPath)) {
    return {
      status: 'unavailable',
      durationMs: Date.now() - started,
      buckets: [],
      codeRemainingPct: null,
      error: '未找到 Kimi Code 凭证文件',
    };
  }
  try {
    let cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
    const expMs = Number(cred.expires_at) > 1e12 ? Number(cred.expires_at) : Number(cred.expires_at) * 1000;
    if (!cred.access_token || Date.now() >= expMs - 60_000) {
      if (!cred.refresh_token) throw new Error('Kimi OAuth token 已过期且缺少 refresh_token');
      cred = await refreshKimiOAuthToken(credPath, cred);
    }

    const callUsages = async (token) =>
      fetch('https://api.kimi.com/coding/v1/usages', {
        headers: {
          Authorization: `Bearer ${token}`,
          'User-Agent': 'KimiCLI/2.8.1',
        },
        signal: AbortSignal.timeout(12000),
      });

    let resp = await callUsages(cred.access_token);
    if (resp.status === 401 && cred.refresh_token) {
      cred = await refreshKimiOAuthToken(credPath, cred);
      resp = await callUsages(cred.access_token);
    }
    if (!resp.ok) {
      throw new Error(`Kimi usages HTTP ${resp.status}`);
    }
    const data = await resp.json();
    const u = data?.usages ?? {};
    const buckets = [];

    if (u.limit_5h) {
      const usedRatio = Number(u.limit_5h.used_ratio ?? 0);
      const usedPct = Math.round(Math.max(0, Math.min(1, usedRatio)) * 1000) / 10;
      const remPct = Math.round((100 - usedPct) * 10) / 10;
      buckets.push({
        id: 'kimi-5h',
        name: '5 小时滚动额度 (5h)',
        window: '5h',
        remainingPct: remPct,
        usedPct,
        resetTime: u.limit_5h.reset_time || null,
        isLow: remPct <= 20,
      });
    }

    if (u.limit_month_total) {
      const usedRatio = Number(u.limit_month_total.used_ratio ?? 0);
      const usedPct = Math.round(Math.max(0, Math.min(1, usedRatio)) * 1000) / 10;
      const remPct = Math.round((100 - usedPct) * 10) / 10;
      buckets.push({
        id: 'kimi-month-total',
        name: '月度总额度 (Monthly)',
        window: 'monthly',
        remainingPct: remPct,
        usedPct,
        resetTime: u.limit_month_total.reset_time || null,
        isLow: remPct <= 20,
      });
    }

    let codeRemainingPct = null;
    if (u.limit_month_code && typeof u.limit_month_code.used_ratio === 'number') {
      const codeUsed = Math.round(Math.max(0, Math.min(1, u.limit_month_code.used_ratio)) * 1000) / 10;
      codeRemainingPct = Math.round((100 - codeUsed) * 10) / 10;
    }

    return {
      status: 'ok',
      durationMs: Date.now() - started,
      buckets,
      codeRemainingPct,
      error: null,
    };
  } catch (err) {
    return {
      status: 'error',
      durationMs: Date.now() - started,
      buckets: [],
      codeRemainingPct: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

// ---------------------------------------------------------------------------
// 2. LOCAL SESSION SCANNERS (Antigravity, Codex, Kimi, DeepSeek Harness)
// ---------------------------------------------------------------------------

function parseAgyTranscript(fp) {
  const stat = fs.statSync(fp);
  const cached = agyFileCache.get(fp);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached.data;
  }
  const content = fs.readFileSync(fp, 'utf8');
  let title = '';
  const events = [];
  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      continue;
    }
    if (!title && (obj.source === 'USER' || obj.type === 'USER_INPUT')) {
      const s = cleanSnippet(obj.content || obj.text || obj.message || '');
      if (s) title = s;
    }
    const inp = typeof obj.input_tokens === 'number' ? Math.trunc(obj.input_tokens) : 0;
    const cache = typeof obj.cache_read_tokens === 'number' ? Math.trunc(obj.cache_read_tokens) : 0;
    const out = typeof obj.output_tokens === 'number' ? Math.trunc(obj.output_tokens) : 0;
    if (inp === 0 && cache === 0 && out === 0) continue;
    const ts = typeof obj.created_at === 'string' ? Date.parse(obj.created_at) : NaN;
    events.push({
      model: obj.model || `[${obj.type || 'unknown'}]`,
      ts: Number.isNaN(ts) ? stat.mtimeMs : ts,
      input: inp,
      cacheRead: cache,
      output: out,
    });
  }
  const data = { title, events };
  agyFileCache.set(fp, { mtimeMs: stat.mtimeMs, size: stat.size, data });
  return data;
}

function scanAntigravity() {
  const roots = [
    { sub: 'App', dir: path.join(HOME, '.gemini', 'antigravity', 'brain') },
    { sub: 'CLI', dir: path.join(HOME, '.gemini', 'antigravity-cli', 'brain') },
  ];
  const records = [];
  for (const { sub, dir } of roots) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const fp = path.join(dir, entry.name, '.system_generated', 'logs', 'transcript.jsonl');
      if (!fs.existsSync(fp)) continue;
      try {
        const parsed = parseAgyTranscript(fp);
        if (!parsed.events.length) continue;
        records.push({
          platform: 'antigravity',
          subSource: sub,
          convId: entry.name,
          title: parsed.title || `Antigravity ${entry.name.slice(0, 8)}`,
          events: parsed.events,
        });
      } catch {}
    }
  }
  return records;
}

function parseClaudeJsonl(fp) {
  const stat = fs.statSync(fp);
  const cached = claudeFileCache.get(fp);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached.data;
  }
  const content = fs.readFileSync(fp, 'utf8');
  const seenMsg = new Map();
  let title = '';
  let sessionId = '';

  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;

    if (!title && line.includes('"type":"user"')) {
      try {
        const obj = JSON.parse(line);
        if (!sessionId && obj.sessionId) sessionId = obj.sessionId;
        if (obj.type === 'user' && !obj.isMeta) {
          const c = obj.message?.content;
          const rawTxt =
            typeof c === 'string'
              ? c
              : Array.isArray(c)
                ? c
                    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
                    .map((b) => b.text)
                    .join(' ')
                : '';
          if (rawTxt && !rawTxt.startsWith('<command') && !rawTxt.startsWith('<local-command')) {
            const s = cleanSnippet(rawTxt);
            if (s) title = s;
          }
        }
      } catch {}
    }

    if (!line.includes('"usage"')) continue;
    try {
      const obj = JSON.parse(line);
      if (!sessionId && obj.sessionId) sessionId = obj.sessionId;
      if (obj.type !== 'assistant') continue;
      const u = obj.message?.usage;
      if (!u) continue;

      let inp = Math.trunc((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0));
      let cache = Math.trunc(u.cache_read_input_tokens || 0);
      let out = Math.trunc(u.output_tokens || 0);
      if (inp === 0 && cache === 0 && out === 0 && Array.isArray(u.iterations) && u.iterations.length) {
        for (const it of u.iterations) {
          inp += Math.trunc((it.input_tokens || 0) + (it.cache_creation_input_tokens || 0));
          cache += Math.trunc(it.cache_read_input_tokens || 0);
          out += Math.trunc(it.output_tokens || 0);
        }
      }
      if (inp === 0 && cache === 0 && out === 0) continue;

      const msgKey = obj.message?.id || obj.uuid || `${seenMsg.size}:${line.length}`;
      const tot = inp + cache + out;
      const prev = seenMsg.get(msgKey);
      if (!prev || tot >= prev.tot) {
        const ts = typeof obj.timestamp === 'string' ? Date.parse(obj.timestamp) : NaN;
        seenMsg.set(msgKey, {
          model: obj.message?.model || 'claude',
          ts: Number.isNaN(ts) ? stat.mtimeMs : ts,
          input: inp,
          cacheRead: cache,
          output: out,
          tot,
        });
      }
    } catch {}
  }

  const events = [...seenMsg.values()].map(({ model, ts, input, cacheRead, output }) => ({
    model,
    ts,
    input,
    cacheRead,
    output,
  }));
  const data = { title, sessionId: sessionId || path.basename(fp, '.jsonl'), events };
  claudeFileCache.set(fp, { mtimeMs: stat.mtimeMs, size: stat.size, data });
  return data;
}

function scanClaude() {
  const projectsRoot = path.join(HOME, '.claude', 'projects');
  const files = findFiles(projectsRoot, (n) => n.endsWith('.jsonl'));
  const bySession = new Map();

  for (const fp of files) {
    try {
      const parsed = parseClaudeJsonl(fp);
      if (!parsed.events.length) continue;
      const isSub = fp.includes(`${path.sep}subagents${path.sep}`);
      const sid = parsed.sessionId;
      let entry = bySession.get(sid);
      if (!entry) {
        entry = {
          platform: 'claude',
          subSource: 'Claude Code',
          convId: sid,
          title: (!isSub && parsed.title) ? parsed.title : '',
          events: [],
        };
        bySession.set(sid, entry);
      } else if (!entry.title && !isSub && parsed.title) {
        entry.title = parsed.title;
      }
      entry.events.push(...parsed.events);
    } catch {}
  }

  return [...bySession.values()].map((e) => ({
    ...e,
    title: e.title || `Claude ${e.convId.slice(0, 8)}`,
  }));
}

function scanCodex() {
  const dbPath = path.join(HOME, '.codex', 'state_5.sqlite');
  if (!fs.existsSync(dbPath)) return [];
  const records = [];
  let db;
  try {
    db = new DatabaseSync(dbPath, { open: true, readOnly: true });
    const rows = db
      .prepare(
        `SELECT id, title, first_user_message, COALESCE(model, model_provider, 'codex') as model,
                reasoning_effort, tokens_used, created_at, updated_at, source
         FROM threads
         WHERE tokens_used > 0`
      )
      .all();
    for (const r of rows) {
      const tsMs = (r.updated_at || r.created_at || 0) * 1000;
      const modelId = r.reasoning_effort ? `${r.model}-${r.reasoning_effort}` : r.model;
      const isSub = typeof r.source === 'string' && r.source.includes('subagent');
      const rawTitle = r.title || r.first_user_message || '';
      const title = cleanSnippet(rawTitle) || (isSub ? `Codex Subagent ${r.id.slice(0, 8)}` : `Codex ${r.id.slice(0, 8)}`);
      records.push({
        platform: 'codex',
        subSource: isSub ? 'Subagent' : 'Desktop/CLI',
        convId: r.id,
        title,
        totalOnly: true,
        events: [
          {
            model: modelId,
            ts: tsMs,
            input: 0,
            cacheRead: 0,
            output: 0,
            totalOverride: Number(r.tokens_used || 0),
          },
        ],
      });
    }
  } catch {
    // ignore sqlite lock/error
  } finally {
    try {
      db?.close();
    } catch {}
  }
  return records;
}

function parseKimiWire(fp) {
  const stat = fs.statSync(fp);
  const cached = kimiFileCache.get(fp);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached.data;
  }
  const content = fs.readFileSync(fp, 'utf8');
  const events = [];
  for (const rawLine of content.split('\n')) {
    if (!rawLine.includes('"usage.record"')) continue;
    try {
      const obj = JSON.parse(rawLine);
      if (obj.type !== 'usage.record') continue;
      const u = obj.usage || {};
      const inp = Math.trunc((u.inputOther || 0) + (u.inputCacheCreation || 0));
      const cache = Math.trunc(u.inputCacheRead || 0);
      const out = Math.trunc(u.output || 0);
      if (inp === 0 && cache === 0 && out === 0) continue;
      events.push({
        model: obj.model || 'kimi-code/k3.1-pro',
        ts: typeof obj.time === 'number' ? obj.time : stat.mtimeMs,
        input: inp,
        cacheRead: cache,
        output: out,
      });
    } catch {}
  }
  kimiFileCache.set(fp, { mtimeMs: stat.mtimeMs, size: stat.size, data: events });
  return events;
}

function scanKimi() {
  const sessionsRoot = path.join(HOME, '.kimi-code', 'sessions');
  const stateFiles = findFiles(sessionsRoot, (n) => n === 'state.json');
  const titleBySessionDir = new Map();
  for (const sf of stateFiles) {
    try {
      const st = JSON.parse(fs.readFileSync(sf, 'utf8'));
      if (st.title) titleBySessionDir.set(path.dirname(sf), cleanSnippet(st.title));
    } catch {}
  }

  const wireFiles = findFiles(sessionsRoot, (n) => n === 'wire.jsonl');
  const bySession = new Map();
  for (const wf of wireFiles) {
    try {
      const events = parseKimiWire(wf);
      if (!events.length) continue;
      // .../sessions/<wm>/<session_id>/agents/<agent>/wire.jsonl
      const sessionDir = path.resolve(path.dirname(wf), '..', '..');
      const sessionId = path.basename(sessionDir);
      let entry = bySession.get(sessionId);
      if (!entry) {
        entry = {
          platform: 'kimi',
          subSource: 'Kimi Code',
          convId: sessionId,
          title: titleBySessionDir.get(sessionDir) || `Kimi ${sessionId.slice(0, 14)}`,
          events: [],
        };
        bySession.set(sessionId, entry);
      }
      entry.events.push(...events);
    } catch {}
  }

  // Also read thinking config status
  let configModel = 'kimi-code/k3.1-pro';
  let thinkingMax = false;
  const cfgPath = path.join(HOME, '.kimi-code', 'config.toml');
  if (fs.existsSync(cfgPath)) {
    try {
      const txt = fs.readFileSync(cfgPath, 'utf8');
      thinkingMax = /effort\s*=\s*"max"/i.test(txt);
    } catch {}
  }
  const hasCreds = fs.existsSync(path.join(HOME, '.kimi-code', 'credentials'));

  return {
    records: [...bySession.values()],
    meta: {
      status: hasCreds ? 'ok' : 'unavailable',
      lockedModel: `${configModel}${thinkingMax ? ' (max)' : ''}`,
      sessionCount: stateFiles.length,
    },
  };
}

function parseDshSession(fp) {
  const stat = fs.statSync(fp);
  const cached = dshFileCache.get(fp);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached.data;
  }
  let raw = '';
  try {
    raw = zlib.zstdDecompressSync(fs.readFileSync(fp)).toString('utf8');
  } catch {
    return null;
  }
  let title = '';
  let model = 'deepseek-flash';
  let effort = 'max';
  let steps = 0;
  let turns = 0;
  let lastTs = stat.mtimeMs;
  const daySteps = new Map();

  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    if (
      !line.includes('"session/title"') &&
      !line.includes('"model/selection"') &&
      !line.includes('"step/end"') &&
      !line.includes('"turn/end"') &&
      !line.includes('"user/message"')
    ) {
      continue;
    }
    try {
      const obj = JSON.parse(line);
      const t = typeof obj.time === 'number' ? obj.time : stat.mtimeMs;
      if (t > lastTs) lastTs = t;
      if (obj.type === 'session/title' && obj.data?.title) {
        title = cleanSnippet(obj.data.title);
      } else if (!title && obj.type === 'user/message') {
        const blocks = obj.data?.message?.content;
        if (Array.isArray(blocks)) {
          const txt = blocks.map((b) => b.text || '').join(' ');
          const s = cleanSnippet(txt);
          if (s) title = s;
        }
      } else if (obj.type === 'model/selection') {
        if (obj.data?.model) model = obj.data.model;
        if (obj.data?.reasoningEffort) effort = obj.data.reasoningEffort;
      } else if (obj.type === 'step/end') {
        steps += 1;
        const dk = toLocalDateKey(new Date(t));
        daySteps.set(dk, (daySteps.get(dk) || 0) + 1);
      } else if (obj.type === 'turn/end') {
        turns += 1;
      }
    } catch {}
  }

  const data = {
    title,
    model: effort ? `${model}-${effort}` : model,
    steps,
    turns,
    lastTs,
    daySteps: [...daySteps.entries()],
  };
  dshFileCache.set(fp, { mtimeMs: stat.mtimeMs, size: stat.size, data });
  return data;
}

function scanDsh() {
  const sessionsRoot = path.join(HOME, '.dsh', 'sessions');
  const zstFiles = findFiles(sessionsRoot, (n) => n.endsWith('.zstd'));
  const hasCreds = fs.existsSync(path.join(HOME, '.dsh', '.credentials.yaml'));
  let totalSessions = 0;
  let totalSteps = 0;
  let totalTurns = 0;
  let todaySteps = 0;
  let lastActive = null;
  const todayKey = toLocalDateKey(new Date());
  const models = new Map();
  const recent = [];

  for (const fp of zstFiles) {
    const parsed = parseDshSession(fp);
    if (!parsed) continue;
    totalSessions += 1;
    totalSteps += parsed.steps;
    totalTurns += parsed.turns;
    if (!lastActive || parsed.lastTs > lastActive) lastActive = parsed.lastTs;
    models.set(parsed.model, (models.get(parsed.model) || 0) + Math.max(parsed.steps, 1));
    for (const [dk, cnt] of parsed.daySteps) {
      if (dk === todayKey) todaySteps += cnt;
    }
    const id = path.basename(path.dirname(fp));
    recent.push({
      id,
      title: parsed.title || `DSH ${id.slice(0, 14)}`,
      model: formatModelLabel(parsed.model),
      steps: parsed.steps,
      turns: parsed.turns,
      lastActive: new Date(parsed.lastTs).toISOString(),
    });
  }

  recent.sort((a, b) => b.lastActive.localeCompare(a.lastActive));
  const topModel = [...models.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'deepseek-flash-max';

  return {
    status: hasCreds ? 'ok' : 'unavailable',
    lockedModel: formatModelLabel(topModel),
    totalSessions,
    totalSteps,
    totalTurns,
    todaySteps,
    lastActive: lastActive ? new Date(lastActive).toISOString() : null,
    recent: recent.slice(0, 10),
  };
}

// ---------------------------------------------------------------------------
// 3. UNIFIED AGGREGATOR
// ---------------------------------------------------------------------------

function startLiveProbesIfNeeded({ forceNew = false } = {}) {
  if (liveBatchInFlight && Date.now() - liveBatchInFlight.startedAt > 60_000) {
    liveBatchInFlight = null;
  }
  if (liveBatchInFlight && !forceNew) return liveBatchInFlight;

  const done = {
    antigravity: false,
    codex: false,
    claude: false,
    kimi: false,
    cursor: false,
    deepseek: false,
  };
  const withRefreshing = (prev, fallback) =>
    prev ? { ...prev, refreshing: true } : { ...fallback, refreshing: true };

  const state = {
    antigravity: withRefreshing(liveSnapshot.antigravity, {
      status: 'loading',
      durationMs: 0,
      groups: [],
      error: null,
    }),
    codex: withRefreshing(liveSnapshot.codex, {
      status: 'loading',
      durationMs: 0,
      planType: null,
      buckets: [],
      resetCredits: 0,
      error: null,
    }),
    claude: withRefreshing(liveSnapshot.claude, {
      status: 'loading',
      durationMs: 0,
      planType: null,
      buckets: [],
      error: null,
    }),
    kimi: withRefreshing(liveSnapshot.kimi, {
      status: 'loading',
      durationMs: 0,
      buckets: [],
      codeRemainingPct: null,
      error: null,
    }),
    cursor:
      cursorCache && cursorCache.data?.status === 'ok'
        ? { ...cursorCache.data, durationMs: 0, refreshing: false }
        : withRefreshing(liveSnapshot.cursor, {
            status: 'loading',
            durationMs: 0,
            tier: null,
            cliVersion: null,
            latestVersion: null,
            updateAvailable: false,
            defaultModel: 'grok-4.7-xhigh',
            workspaces: 0,
            chatsCount: 0,
            error: null,
          }),
    deepseek: withRefreshing(liveSnapshot.deepseek, {
      status: 'loading',
      durationMs: 0,
      balances: [],
      error: null,
    }),
  };

  const track = (key, promise) =>
    promise.then((res) => {
      const clean = { ...res, refreshing: false };
      state[key] = clean;
      if (clean.status === 'ok') {
        liveSnapshot[key] = clean;
      }
      done[key] = true;
      return clean;
    });

  const allDone = Promise.all([
    track('antigravity', fetchAgyQuota()),
    track('codex', fetchCodexQuota()),
    track('claude', fetchClaudeQuota()),
    track('kimi', fetchKimiQuota()),
  ]).finally(() => {
    if (liveBatchInFlight?.allDone === allDone) {
      liveBatchInFlight = null;
    }
  });

  liveBatchInFlight = {
    startedAt: Date.now(),
    state,
    done,
    allDone,
  };
  return liveBatchInFlight;
}

async function scanAllLocal({ reuseWithinMs = 0 } = {}) {
  if (reuseWithinMs > 0 && lastLocalCache && Date.now() - lastLocalCache.at < reuseWithinMs) {
    return { ...lastLocalCache.data, scanDurationMs: 0 };
  }
  const scanStarted = Date.now();
  const agyRecords = scanAntigravity();
  await yieldTick();
  const codexRecords = scanCodex();
  await yieldTick();
  const claudeRecords = scanClaude();
  await yieldTick();
  const kimiRes = scanKimi();
  const scanDurationMs = Date.now() - scanStarted;
  const dshInfo = { status: 'unavailable', lockedModel: 'DeepSeek Flash', totalSessions: 0, totalSteps: 0, totalTurns: 0, todaySteps: 0, lastActive: null, recent: [] };
  const data = { agyRecords, codexRecords, claudeRecords, kimiRes, dshInfo, scanDurationMs };
  lastLocalCache = { at: Date.now(), data };
  return data;
}

async function collectDashboardData(initialRange = 'all', { fastReturnMs = 0, instantSnapshot = false } = {}) {
  const safeRange = ['all', 'today', '7d', '30d'].includes(initialRange) ? initialRange : 'all';

  // Instant Stale-While-Revalidate path: return persisted last snapshot in <10ms so there is
  // ZERO blank "Loading open_token_dashboard" screen. Within 3 min, reuse directly without spawning CLIs!
  if (instantSnapshot && lastFullSnapshot?.payload) {
    const cached = lastFullSnapshot.payload;
    const fetchedMs = Date.parse(cached.fetchedAt || '');
    const ageMs = Number.isNaN(fetchedMs) ? Infinity : Date.now() - fetchedMs;
    if (ageMs >= 0 && ageMs < SNAPSHOT_FRESH_TTL_MS && !liveBatchInFlight) {
      return {
        payload: {
          ...cached,
          initialRange: safeRange,
          isStale: false,
          stillPending: false,
        },
        textSummary: lastFullSnapshot.textSummary,
      };
    }

    // Snapshot is >3 min old (or a refresh is already running): kick off background refresh without blocking return
    if (!liveBatchInFlight) {
      void scanAllLocal().then(() => startLiveProbesIfNeeded());
    }
    const markRefreshing = (obj) => (obj ? { ...obj, refreshing: true } : obj);
    const swrPayload = {
      ...cached,
      initialRange: safeRange,
      isStale: true,
      stillPending: true,
      live: {
        ...cached.live,
        antigravity: markRefreshing(cached.live.antigravity),
        codex: markRefreshing(cached.live.codex),
        claude: markRefreshing(cached.live.claude),
        kimi: markRefreshing(cached.live.kimi),
        cursor: markRefreshing(cached.live.cursor),
      },
    };
    return {
      payload: swrPayload,
      textSummary: lastFullSnapshot.textSummary,
    };
  }

  const startedAll = Date.now();
  const reuseMs = fastReturnMs === 0 && liveBatchInFlight ? 12000 : 0;
  const local = await scanAllLocal({ reuseWithinMs: reuseMs });
  const batch = startLiveProbesIfNeeded();

  let stillPending = false;
  if (fastReturnMs > 0) {
    const raceToken = Symbol('timeout');
    const winner = await Promise.race([
      batch.allDone.then(() => 'done'),
      new Promise((r) => setTimeout(() => r(raceToken), fastReturnMs)),
    ]);
    stillPending = winner === raceToken;
  } else {
    await batch.allDone;
  }

  const built = buildPayload({
    initialRange: safeRange,
    startedAll,
    scanDurationMs: local.scanDurationMs,
    stillPending,
    isStale: false,
    agyQuota: batch.state.antigravity,
    codexQuota: batch.state.codex,
    claudeQuota: batch.state.claude,
    kimiQuota: batch.state.kimi,
    cursorStatus: batch.state.cursor,
    deepseekBalance: batch.state.deepseek,
    agyRecords: local.agyRecords,
    codexRecords: local.codexRecords,
    claudeRecords: local.claudeRecords,
    kimiRes: local.kimiRes,
    dshInfo: local.dshInfo,
  });

  // Persist snapshot to disk so next open is instant (<10ms) even after Antigravity restart
  if (!stillPending || !lastFullSnapshot) {
    const cleanSnapshot = {
      payload: {
        ...built.payload,
        isStale: false,
        stillPending: false,
        live: {
          ...built.payload.live,
          antigravity: { ...built.payload.live.antigravity, refreshing: false },
          codex: { ...built.payload.live.codex, refreshing: false },
          claude: { ...built.payload.live.claude, refreshing: false },
          kimi: { ...built.payload.live.kimi, refreshing: false },
          cursor: { ...built.payload.live.cursor, refreshing: false },
        },
      },
      textSummary: built.textSummary,
    };
    lastFullSnapshot = cleanSnapshot;
    writeSnapshotDiskCache(cleanSnapshot);
  }

  return built;
}

function buildPayload({
  initialRange,
  startedAll,
  scanDurationMs,
  stillPending,
  isStale,
  agyQuota,
  codexQuota,
  claudeQuota,
  kimiQuota,
  cursorStatus,
  deepseekBalance,
  agyRecords,
  codexRecords,
  claudeRecords,
  kimiRes,
  dshInfo,
}) {

  const allRecords = [...agyRecords, ...codexRecords, ...claudeRecords, ...kimiRes.records];

  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const cutoff7d = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const cutoff30d = now.getTime() - 30 * 24 * 60 * 60 * 1000;

  const rangeKeys = ['all', 'today', '7d', '30d'];
  const platformKeys = ['antigravity', 'codex', 'claude', 'kimi'];

  const makeRangeState = () => ({
    total: makeBucket(),
    detailedInput: 0,
    detailedCache: 0,
    convs: new Set(),
    byPlatform: Object.fromEntries(platformKeys.map((p) => [p, makeBucket()])),
    platformConvs: Object.fromEntries(platformKeys.map((p) => [p, new Set()])),
    byModel: new Map(), // key: `${platform}::${model}`
  });

  const rangeStates = Object.fromEntries(rangeKeys.map((r) => [r, makeRangeState()]));
  const dayDetailStates = new Map(); // date -> makeRangeState()
  const dayHourlyMap = new Map(); // date -> Map<hour, { s, t, i, r, o, p: Record<platform, [in, cache, out, tot, steps]> }>
  const byDayMap = new Map(); // date -> { total, antigravity, codex, claude, kimi, input, cacheRead, output, steps }
  const conversations = [];

  const addEventToRangeState = (st, rec, ev, evTotal, evCost) => {
    st.convs.add(`${rec.platform}:${rec.convId}`);
    st.platformConvs[rec.platform].add(rec.convId);

    const pBucket = st.byPlatform[rec.platform];
    const mKey = `${rec.platform}::${ev.model}`;
    let mBucket = st.byModel.get(mKey);
    if (!mBucket) {
      mBucket = { ...makeBucket(), platform: rec.platform, model: ev.model, hasBreakdown: !rec.totalOnly };
      st.byModel.set(mKey, mBucket);
    }

    if (rec.totalOnly) {
      st.total.steps += 1;
      st.total.total += evTotal;
      pBucket.steps += 1;
      pBucket.total += evTotal;
      pBucket.hasBreakdown = false;
      mBucket.steps += 1;
      mBucket.total += evTotal;
      mBucket.hasBreakdown = false;
    } else {
      addDetailed(st.total, ev.input, ev.cacheRead, ev.output);
      addDetailed(pBucket, ev.input, ev.cacheRead, ev.output);
      addDetailed(mBucket, ev.input, ev.cacheRead, ev.output);
      st.detailedInput += ev.input;
      st.detailedCache += ev.cacheRead;
    }

    if (evCost !== null) {
      st.total.costUsd += evCost;
      st.total.pricedSteps += 1;
      pBucket.costUsd += evCost;
      pBucket.pricedSteps += 1;
      mBucket.costUsd += evCost;
      mBucket.pricedSteps += 1;
    }
  };

  for (const rec of allRecords) {
    const convBucket = makeBucket();
    convBucket.hasBreakdown = !rec.totalOnly;
    const convModels = new Map();
    const convRanges = new Set();
    const convDays = new Set();
    let lastTs = 0;

    for (const ev of rec.events) {
      const ts = ev.ts || 0;
      if (ts > lastTs) lastTs = ts;
      const dt = ts ? new Date(ts) : null;
      const dayKey = dt && !Number.isNaN(dt.getTime()) ? toLocalDateKey(dt) : null;

      const evTotal = ev.totalOverride != null ? ev.totalOverride : ev.input + ev.cacheRead + ev.output;
      const evCost = estimateEventCostUsd(ev.model, {
        input: ev.input,
        cacheRead: ev.cacheRead,
        output: ev.output,
        total: evTotal,
        totalOnly: Boolean(rec.totalOnly),
      });
      const activeRanges = ['all'];
      if (dayKey === todayKey) activeRanges.push('today');
      if (ts >= cutoff7d) activeRanges.push('7d');
      if (ts >= cutoff30d) activeRanges.push('30d');

      for (const r of activeRanges) {
        convRanges.add(r);
        addEventToRangeState(rangeStates[r], rec, ev, evTotal, evCost);
      }

      if (dayKey) {
        convDays.add(dayKey);
        let dState = dayDetailStates.get(dayKey);
        if (!dState) {
          dState = makeRangeState();
          dayDetailStates.set(dayKey, dState);
        }
        addEventToRangeState(dState, rec, ev, evTotal, evCost);

        const hr = dt.getHours();
        let hrMap = dayHourlyMap.get(dayKey);
        if (!hrMap) {
          hrMap = new Map();
          dayHourlyMap.set(dayKey, hrMap);
        }
        let hb = hrMap.get(hr);
        if (!hb) {
          hb = { h: hr, t: 0, s: 0, i: 0, r: 0, o: 0, c: 0, p: {} };
          hrMap.set(hr, hb);
        }
        hb.s += 1;
        hb.t += evTotal;
        if (evCost !== null) hb.c += evCost;
        let hp = hb.p[rec.platform];
        if (!hp) {
          hp = [0, 0, 0, 0, 0]; // [input, cacheRead, output, total, steps]
          hb.p[rec.platform] = hp;
        }
        hp[3] += evTotal;
        hp[4] += 1;
        if (!rec.totalOnly) {
          hb.i += ev.input;
          hb.r += ev.cacheRead;
          hb.o += ev.output;
          hp[0] += ev.input;
          hp[1] += ev.cacheRead;
          hp[2] += ev.output;
        }
      }

      if (rec.totalOnly) {
        convBucket.steps += 1;
        convBucket.total += evTotal;
      } else {
        addDetailed(convBucket, ev.input, ev.cacheRead, ev.output);
      }
      if (evCost !== null) {
        convBucket.costUsd += evCost;
        convBucket.pricedSteps += 1;
      }
      convModels.set(ev.model, (convModels.get(ev.model) || 0) + evTotal);

      if (dayKey) {
        let d = byDayMap.get(dayKey);
        if (!d) {
          d = {
            date: dayKey,
            steps: 0,
            pricedSteps: 0,
            total: 0,
            costUsd: 0,
            input: 0,
            cacheRead: 0,
            output: 0,
            antigravity: 0,
            codex: 0,
            claude: 0,
            kimi: 0,
            byPlatform: {
              antigravity: { input: 0, cacheRead: 0, output: 0, total: 0, steps: 0 },
              codex: { input: 0, cacheRead: 0, output: 0, total: 0, steps: 0 },
              claude: { input: 0, cacheRead: 0, output: 0, total: 0, steps: 0 },
              kimi: { input: 0, cacheRead: 0, output: 0, total: 0, steps: 0 },
            },
          };
          byDayMap.set(dayKey, d);
        }
        d.steps += 1;
        d.total += evTotal;
        if (evCost !== null) {
          d.costUsd += evCost;
          d.pricedSteps += 1;
        }
        d[rec.platform] += evTotal;
        d.byPlatform[rec.platform].steps += 1;
        d.byPlatform[rec.platform].total += evTotal;
        if (!rec.totalOnly) {
          d.input += ev.input;
          d.cacheRead += ev.cacheRead;
          d.output += ev.output;
          d.byPlatform[rec.platform].input += ev.input;
          d.byPlatform[rec.platform].cacheRead += ev.cacheRead;
          d.byPlatform[rec.platform].output += ev.output;
        }
      }
    }

    if (convBucket.total > 0) {
      let topModel = '';
      let maxT = -1;
      for (const [m, t] of convModels.entries()) {
        if (t > maxT) {
          maxT = t;
          topModel = m;
        }
      }
      conversations.push({
        id: rec.convId,
        platform: rec.platform,
        subSource: rec.subSource,
        title: rec.title,
        primaryModel: formatModelLabel(topModel),
        lastActive: lastTs ? new Date(lastTs).toISOString() : null,
        ranges: [...convRanges],
        activeDays: [...convDays],
        ...finalizeBucket(convBucket),
      });
    }
  }

  const finalizeRangeState = (st) => {
    const detailedInTotal = st.detailedInput + st.detailedCache;
    const avgCacheHit =
      detailedInTotal > 0 ? Math.round((st.detailedCache / detailedInTotal) * 1000) / 10 : null;

    const byPlatform = {};
    for (const p of platformKeys) {
      byPlatform[p] = finalizeBucket(st.byPlatform[p], {
        conversations: st.platformConvs[p].size,
      });
    }

    const models = [...st.byModel.values()]
      .map((m) => ({
        platform: m.platform,
        id: m.model,
        label: formatModelLabel(m.model),
        sharePct: st.total.total > 0 ? Math.round((m.total / st.total.total) * 1000) / 10 : 0,
        ...finalizeBucket(m),
      }))
      .sort((a, b) => b.total - a.total);

    return {
      summary: {
        ...finalizeBucket(st.total),
        cacheHitRate: avgCacheHit,
        conversations: st.convs.size,
      },
      byPlatform,
      byModel: models,
    };
  };

  const ranges = {};
  for (const r of rangeKeys) {
    ranges[r] = finalizeRangeState(rangeStates[r]);
  }

  const sortedDayKeys = [...byDayMap.keys()].sort((a, b) => a.localeCompare(b));
  const byDay = sortedDayKeys.slice(-365).map((k) => {
    const d = byDayMap.get(k);
    return {
      ...d,
      costUsd: Math.round((d.costUsd || 0) * 10000) / 10000,
    };
  });
  const byDate = {};
  for (const k of sortedDayKeys.slice(-260)) {
    const dState = dayDetailStates.get(k);
    if (!dState) continue;
    const hrMap = dayHourlyMap.get(k);
    const byHour = hrMap
      ? [...hrMap.values()]
          .sort((a, b) => a.h - b.h)
          .map((hb) => ({ ...hb, c: Math.round((hb.c || 0) * 10000) / 10000 }))
      : [];
    byDate[k] = {
      ...finalizeRangeState(dState),
      byHour,
    };
  }
  const minDate = sortedDayKeys[0] || todayKey;

  conversations.sort((a, b) => (b.lastActive || '').localeCompare(a.lastActive || ''));

  const platformsOnline = [
    agyQuota.status === 'ok',
    codexQuota.status === 'ok',
    claudeQuota.status === 'ok',
    kimiQuota.status === 'ok' || kimiRes.meta.status === 'ok',
  ].filter(Boolean).length;

  const payload = {
    fetchedAt: new Date().toISOString(),
    totalDurationMs: Date.now() - startedAll,
    scanDurationMs,
    isStale: Boolean(isStale),
    stillPending: Boolean(stillPending),
    todayKey,
    minDate,
    initialRange: rangeKeys.includes(initialRange) ? initialRange : 'all',
    platformsOnline,
    platformsTotal: 4,
    live: {
      antigravity: agyQuota,
      codex: codexQuota,
      claude: claudeQuota,
      kimi: {
        ...kimiRes.meta,
        quotaStatus: kimiQuota.status,
        refreshing: Boolean(kimiQuota.refreshing),
        durationMs: kimiQuota.durationMs,
        buckets: kimiQuota.buckets,
        codeRemainingPct: kimiQuota.codeRemainingPct,
        error: kimiQuota.error,
      },
      dsh: {
        ...dshInfo,
        balance: deepseekBalance,
      },
      cursor: cursorStatus,
    },
    ranges,
    byDate,
    byDay,
    conversations: conversations.slice(0, 120),
  };

  const allSum = ranges.all.summary;
  const textSummary = [
    `Token Maxxing Unified Snapshot (${payload.fetchedAt})`,
    `- Antigravity: ${agyQuota.status} (${agyQuota.groups.flatMap((g) => g.buckets.map((b) => `${b.window}:${b.remainingPct}%`)).join(', ')})`,
    `- Codex: ${codexQuota.status} (${codexQuota.buckets.map((b) => `${b.window}:${b.remainingPct}%`).join(', ')}, resetCredits=${codexQuota.resetCredits})`,
    `- Claude: ${claudeQuota.status} (${claudeQuota.buckets.map((b) => `${b.window}:${b.remainingPct}%`).join(', ')}; ${ranges.all.byPlatform.claude.total.toLocaleString()} tokens)`,
    `- Kimi: ${kimiQuota.status} (${kimiQuota.buckets.map((b) => `${b.window}:${b.remainingPct}%`).join(', ')}; ${ranges.all.byPlatform.kimi.total.toLocaleString()} tokens)`,
    `- Cross-platform tracked total: ${allSum.total.toLocaleString()} tokens (~$${allSum.costUsd.toFixed(2)} API eq., ${allSum.conversations} conversations)`,
  ].join('\n');

  return { payload, textSummary };
}

function readDashboardHtml() {
  const htmlPath =
    process.env.TOKEN_DASHBOARD_HTML || path.join(PLUGIN_ROOT, 'ui', 'dashboard.html');
  return fs.readFileSync(htmlPath, 'utf8');
}

const server = new Server(
  {
    name: 'token-dashboard',
    version: '2.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: APP_URI,
      name: 'Token Maxxing',
      description: 'Token Maxxing: unified live AI CLI Quota, Token & Cost Dashboard (Antigravity, Codex, Claude, Kimi)',
      mimeType: APP_MIME,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_URI) {
    throw new Error(`Unknown resource URI: ${request.params.uri}`);
  }
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME,
        text: readDashboardHtml(),
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'open_token_dashboard',
      title: 'Token Maxxing',
      description:
        'Open Token Maxxing, the unified live AI CLI Quota, Token & Cost Dashboard covering Antigravity, OpenAI Codex, Claude Code, and Kimi.',
      inputSchema: {
        type: 'object',
        properties: {
          range: {
            type: 'string',
            enum: ['all', 'today', '7d', '30d'],
            description: 'Optional initial time range filter (default: all)',
          },
        },
        additionalProperties: false,
      },
      _meta: {
        ui: {
          resourceUri: APP_URI,
        },
        'com.google.antigravity/ui': {
          entrypoints: [
            { type: 'aux_pane', title: 'Token Maxxing' },
            { type: 'global', title: 'Token Maxxing' },
          ],
        },
      },
    },
    {
      name: 'refresh_token_stats',
      title: 'Refresh Token Stats',
      description:
        'Re-run all live CLI quota probes (agy, codex, claude, kimi, cursor) and incrementally refresh local session logs.',
      inputSchema: {
        type: 'object',
        properties: {
          range: {
            type: 'string',
            enum: ['all', 'today', '7d', '30d'],
          },
          phase: {
            type: 'string',
            enum: ['fast', 'full'],
          },
        },
        additionalProperties: false,
      },
      _meta: {
        ui: {
          visibility: ['app'],
        },
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  if (name === 'open_token_dashboard') {
    const range = typeof args?.range === 'string' ? args.range : 'all';
    // Return persisted last snapshot immediately (<10ms!) so there is no white loading wait,
    // and kick off background refresh seamlessly. Falls back to fast paint on first-ever run.
    const { payload, textSummary } = await collectDashboardData(range, {
      instantSnapshot: true,
      fastReturnMs: 1500,
    });
    return {
      content: [{ type: 'text', text: textSummary }],
      structuredContent: payload,
    };
  }
  if (name === 'refresh_token_stats') {
    const range = typeof args?.range === 'string' ? args.range : 'all';
    const phase = args?.phase === 'fast' ? 'fast' : 'full';
    const { payload, textSummary } = await collectDashboardData(range, {
      fastReturnMs: phase === 'fast' ? 1200 : 0,
    });
    return {
      content: [{ type: 'text', text: textSummary }],
      structuredContent: payload,
    };
  }
  throw new Error(`Unknown tool: ${name}`);
});

const transport = new StdioServerTransport();
await server.connect(transport);
