#!/usr/bin/env node
/**
 * Refresh local aggregate stats via the Token Maxxing MCP server (with fallback
 * to the persisted plugin snapshot), regenerate docs/showcase-data.js, and
 * commit + push ONLY docs/showcase-data.js when stats changed.
 *
 * Usage:
 *   npm run sync:stats
 *   node scripts/sync-showcase.mjs --dry-run
 */

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { exportShowcaseFromPayload, exportShowcaseFromSnapshotFile } from './export-showcase-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const serverEntry = path.join(repoRoot, 'server', 'index.mjs');
const defaultSnapshot =
  process.env.TOKEN_MAXXING_SNAPSHOT ||
  path.join(os.homedir(), '.gemini', 'config', 'plugins', 'token-dashboard', '.dashboard-snapshot.json');
const dryRun = process.argv.includes('--dry-run');

function runGit(args) {
  return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function collectViaMcpStdio(timeoutMs = 25_000) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(serverEntry)) {
      reject(new Error(`Server entry not found: ${serverEntry}`));
      return;
    }

    const child = spawn(process.execPath, [serverEntry], {
      cwd: repoRoot,
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true,
    });

    let settled = false;
    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        child.stdin.end();
      } catch {}
      try {
        child.kill();
      } catch {}
      if (err) reject(err);
      else resolve(val);
    };

    const timer = setTimeout(() => finish(new Error(`MCP refresh timed out after ${timeoutMs}ms`)), timeoutMs);
    child.on('error', (err) => finish(err));
    child.on('exit', (code) => {
      if (!settled) finish(new Error(`MCP server exited early (code=${code})`));
    });

    const rl = readline.createInterface({ input: child.stdout });
    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) return;
      let msg;
      try {
        msg = JSON.parse(trimmed);
      } catch {
        return;
      }
      if (msg.id === 1 && !msg.error) {
        const initNotif = JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' });
        const callReq = JSON.stringify({
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: { name: 'refresh_token_stats', arguments: { range: 'all', phase: 'fast' } },
        });
        child.stdin.write(`${initNotif}\n${callReq}\n`);
      } else if (msg.id === 2) {
        if (msg.error) {
          finish(new Error(msg.error.message || 'refresh_token_stats error'));
          return;
        }
        const payload = msg.result?.structuredContent;
        if (!payload?.ranges?.all?.summary) {
          finish(new Error('MCP response missing structuredContent payload'));
          return;
        }
        finish(null, payload);
      }
    });

    const initReq = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'token-maxxing-sync', version: '1.0.0' },
      },
    });
    child.stdin.write(`${initReq}\n`);
  });
}

async function main() {
  let source = 'mcp-live';
  let out;
  try {
    const payload = await collectViaMcpStdio(25_000);
    out = exportShowcaseFromPayload(payload);
  } catch (err) {
    source = 'snapshot-fallback';
    if (!fs.existsSync(defaultSnapshot)) {
      throw new Error(`Live MCP scan failed (${err.message}) and snapshot not found at ${defaultSnapshot}`);
    }
    out = exportShowcaseFromSnapshotFile(defaultSnapshot);
  }

  const summary = {
    ok: true,
    source,
    endDate: out.endDate,
    allTokens: out.all.total,
    allCostUsd: out.all.cost,
    todayTokens: out.today.total,
    todayCostUsd: out.today.cost,
    activeDays: out.all.activeDays,
  };

  if (dryRun) {
    console.log(JSON.stringify({ ...summary, status: 'dry-run' }));
    return;
  }

  const dirty = runGit(['status', '--porcelain', '--', 'docs/showcase-data.js']);
  if (!dirty) {
    console.log(JSON.stringify({ ...summary, status: 'unchanged' }));
    return;
  }

  runGit(['add', '--', 'docs/showcase-data.js']);
  runGit(['commit', '-m', `chore(showcase): sync usage stats (${out.endDate})`]);
  runGit(['push', 'origin', 'main']);
  const commit = runGit(['rev-parse', '--short', 'HEAD']);
  console.log(JSON.stringify({ ...summary, status: 'pushed', commit }));
}

main().catch((err) => {
  console.log(JSON.stringify({ ok: false, error: err?.message || String(err) }));
  process.exit(1);
});
