#!/usr/bin/env node
/**
 * Export a 100% privacy-sanitized, aggregate-only showcase snapshot from the
 * local Token Maxxing cache into docs/showcase-data.js.
 *
 * Output contains ONLY numeric totals, per-day/per-hour platform breakdowns,
 * and rolled-up model families — zero emails, paths, credentials, quotas, or
 * conversation titles.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const START_DATE = process.env.TOKEN_MAXXING_START_DATE || '2026-08-10';
const SNAPSHOT_PATH =
  process.env.TOKEN_MAXXING_SNAPSHOT ||
  path.join(os.homedir(), '.gemini', 'config', 'plugins', 'token-dashboard', '.dashboard-snapshot.json');
const OUT_PATH = path.join(repoRoot, 'docs', 'showcase-data.js');

const PLAT_KEYS = ['antigravity', 'codex', 'claude', 'kimi'];

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function round1(n) {
  return Math.round((Number(n) || 0) * 10) / 10;
}

function normalizeBaseModel(rawId) {
  if (!rawId || typeof rawId !== 'string') return '';
  let s = rawId.trim();
  if (!s || s.startsWith('[') || /placeholder/i.test(s) || s.toLowerCase() === 'unknown') return '';
  const slashIdx = s.indexOf('/');
  if (slashIdx !== -1) {
    const prefix = s.slice(0, slashIdx).toLowerCase();
    const rest = s.slice(slashIdx + 1);
    s = prefix.includes('kimi') && !rest.toLowerCase().includes('kimi') ? `kimi-${rest}` : rest;
  }
  s = s
    .replace(/-(?:tiered-)?(?:xhigh|high|medium|low|max|ultra)$/i, '')
    .replace(/-tiered$/i, '')
    .toLowerCase();
  if (s === 'deepseek-flash') s = 'deepseek-v4-flash';
  if (s.includes('checkpoint') || s.includes('qwen')) return '';
  return s;
}

function classifyVendorAndTier(name) {
  const s = name.toLowerCase();
  if (s.startsWith('claude')) {
    const tier = s.includes('opus') ? 0 : s.includes('haiku') ? 2 : 1;
    return { vendor: 'claude', tier };
  }
  if (s.startsWith('gemini')) {
    let tier = 2;
    if (s.includes('carbon') || s.includes('ultra')) tier = 0;
    else if (s.includes('neon') || s.includes('pro')) tier = 1;
    else if (s.includes('helium')) tier = 2;
    else if (s.includes('hydrogen')) tier = 3;
    else if (s.includes('flash') || s.includes('lite') || s.includes('nano')) tier = 4;
    return { vendor: 'gemini', tier };
  }
  if (s.startsWith('gpt') || /^o[134](?:-|$)/.test(s)) {
    let tier = 1;
    if (s.includes('astra') || s.includes('pro')) tier = 0;
    else if (s.includes('sol')) tier = 1;
    else if (s.includes('terra') || s.includes('reserve')) tier = 2;
    else if (s.includes('luna') || s.includes('mini') || s.includes('nano')) tier = 3;
    return { vendor: 'gpt', tier };
  }
  if (s.includes('kimi') || /^k\d/.test(s)) {
    const tier = s.includes('pro') || s.includes('max') ? 0 : 1;
    return { vendor: 'kimi', tier };
  }
  if (s.includes('deepseek')) {
    const tier = s.includes('pro') || s.includes('r1') || s.includes('reasoner') ? 0 : 1;
    return { vendor: 'deepseek', tier };
  }
  return null;
}

function extractPlatTotals(bpObj) {
  const out = {};
  for (const k of PLAT_KEYS) {
    out[k] = Math.round(Number(bpObj?.[k]?.total) || 0);
  }
  return out;
}

export function exportShowcaseFromPayload(payload, { startDate = START_DATE, outPath = OUT_PATH } = {}) {
  const endDate = String(payload?.todayKey || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    throw new Error(`Invalid todayKey in payload: ${endDate}`);
  }

  const allRange = payload.ranges?.all;
  const todayRange = payload.ranges?.today;
  if (!allRange?.summary || !todayRange?.summary) {
    throw new Error('Payload missing ranges.all or ranges.today summaries.');
  }

  const days = [];
  for (const d of payload.byDay || []) {
    if (!d?.date || d.date < startDate || d.date > endDate) continue;
    const total = Math.round(Number(d.total) || 0);
    if (total <= 0) continue;
    const bp = d.byPlatform || {};
    days.push([
      d.date,
      total,
      round2(d.costUsd),
      Math.round(Number(d.steps) || 0),
      Math.round(Number(bp.antigravity?.total) || 0),
      Math.round(Number(bp.codex?.total) || 0),
      Math.round(Number(bp.claude?.total) || 0),
      Math.round(Number(bp.kimi?.total) || 0),
    ]);
  }
  days.sort((a, b) => a[0].localeCompare(b[0]));

  const dayHours = {};
  const todayHours = [];
  const byDate = payload.byDate || {};
  for (const [dk, dd] of Object.entries(byDate)) {
    if (dk < startDate || dk > endDate) continue;
    const hrs = [];
    for (const hb of dd?.byHour || []) {
      const total = Math.round(Number(hb.t) || 0);
      if (total <= 0) continue;
      const p = hb.p || {};
      const row = [
        Number(hb.h) || 0,
        total,
        Math.round(Number(hb.s) || 0),
        Math.round(Number(p.antigravity?.[3]) || 0),
        Math.round(Number(p.codex?.[3]) || 0),
        Math.round(Number(p.claude?.[3]) || 0),
        Math.round(Number(p.kimi?.[3]) || 0),
      ];
      hrs.push(row);
      if (dk === endDate) {
        todayHours.push([
          Number(hb.h) || 0,
          total,
          round2(hb.c),
          Math.round(Number(hb.s) || 0),
          row[3],
          row[4],
          row[5],
          row[6],
        ]);
      }
    }
    hrs.sort((a, b) => a[0] - b[0]);
    if (hrs.length > 0) dayHours[dk] = hrs;
  }
  todayHours.sort((a, b) => a[0] - b[0]);

  const modelMap = new Map();
  for (const m of allRange.byModel || []) {
    const name = normalizeBaseModel(m.id);
    if (!name) continue;
    const cls = classifyVendorAndTier(name);
    if (!cls) continue;
    const tokens = Math.round(Number(m.total) || 0);
    const cost = Number(m.costUsd) || 0;
    if (tokens <= 0 && cost <= 0) continue;
    const cur = modelMap.get(name) || { name, vendor: cls.vendor, tier: cls.tier, tokens: 0, cost: 0 };
    cur.tokens += tokens;
    cur.cost += cost;
    modelMap.set(name, cur);
  }
  const models = [...modelMap.values()]
    .map((m) => ({ name: m.name, vendor: m.vendor, tier: m.tier, tokens: m.tokens, cost: round2(m.cost) }))
    .sort((a, b) => b.tokens - a.tokens || b.cost - a.cost);

  const out = {
    startDate,
    endDate,
    all: {
      total: Math.round(Number(allRange.summary.total) || 0),
      cost: round2(allRange.summary.costUsd),
      steps: Math.round(Number(allRange.summary.steps) || 0),
      conversations: Math.round(Number(allRange.summary.conversations) || 0),
      cacheHitRate: round1(allRange.summary.cacheHitRate),
      activeDays: days.length,
      plat: extractPlatTotals(allRange.byPlatform),
    },
    today: {
      date: endDate,
      total: Math.round(Number(todayRange.summary.total) || 0),
      cost: round2(todayRange.summary.costUsd),
      steps: Math.round(Number(todayRange.summary.steps) || 0),
      conversations: Math.round(Number(todayRange.summary.conversations) || 0),
      cacheHitRate: round1(todayRange.summary.cacheHitRate),
      plat: extractPlatTotals(todayRange.byPlatform),
      hours: todayHours,
    },
    days,
    dayHours,
    models,
  };

  const banner =
    '/* Auto-generated aggregate-only showcase snapshot (zero PII, zero paths, zero titles).\n' +
    ' * Refresh via: npm run export:showcase\n' +
    ' */\n';
  fs.writeFileSync(outPath, `${banner}window.TOKEN_MAXXING_SHOWCASE = ${JSON.stringify(out, null, 2)};\n`, 'utf8');
  return out;
}

export function exportShowcaseFromSnapshotFile(snapshotPath = SNAPSHOT_PATH, opts = {}) {
  if (!fs.existsSync(snapshotPath)) {
    throw new Error(`Snapshot not found: ${snapshotPath}`);
  }
  const raw = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
  return exportShowcaseFromPayload(raw.payload || raw, opts);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const out = exportShowcaseFromSnapshotFile(SNAPSHOT_PATH, { startDate: START_DATE, outPath: OUT_PATH });
  console.log(
    `Exported ${OUT_PATH}: ${out.all.total.toLocaleString('en-US')} tokens, $${out.all.cost.toFixed(2)}, ${out.days.length} active days (${out.startDate}..${out.endDate}), ${out.models.length} models`
  );
}
