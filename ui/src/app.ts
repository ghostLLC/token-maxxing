import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

type RangeKey = 'all' | 'today' | '7d' | '30d';
type PlatformFilter = 'all' | 'antigravity' | 'codex' | 'claude' | 'kimi';
type TabKey = 'models' | 'conversations' | 'days';
type TrackedPlatform = 'antigravity' | 'codex' | 'claude' | 'kimi';

interface QuotaBucket {
  id: string;
  name: string;
  window: string;
  remainingPct: number;
  usedPct: number;
  resetTime: string | null;
  isLow: boolean;
}

interface TokenBucket {
  steps: number;
  pricedSteps?: number;
  input: number;
  cacheRead: number;
  output: number;
  total: number;
  uncachedTotal: number;
  costUsd?: number;
  cacheHitRate: number | null;
  hasBreakdown: boolean;
  conversations?: number;
}

interface ModelRow extends TokenBucket {
  platform: TrackedPlatform;
  id: string;
  label: string;
  sharePct: number;
}

interface ConvRow extends TokenBucket {
  id: string;
  platform: TrackedPlatform;
  subSource: string;
  title: string;
  primaryModel: string;
  lastActive: string | null;
  ranges: string[];
  activeDays?: string[];
}

interface DayRow {
  date: string;
  steps: number;
  pricedSteps?: number;
  total: number;
  costUsd?: number;
  input: number;
  cacheRead: number;
  output: number;
  antigravity: number;
  codex: number;
  claude: number;
  kimi: number;
  byPlatform: Record<TrackedPlatform, { input: number; cacheRead: number; output: number; total: number; steps: number }>;
}

interface HourlyEntry {
  h: number;
  t: number;
  s: number;
  i: number;
  r: number;
  o: number;
  c?: number;
  p: Partial<Record<TrackedPlatform, [number, number, number, number, number]>>;
}

interface RangeData {
  summary: TokenBucket;
  byPlatform: Record<TrackedPlatform, TokenBucket>;
  byModel: ModelRow[];
  byHour?: HourlyEntry[];
}

interface DashboardPayload {
  fetchedAt: string;
  totalDurationMs: number;
  scanDurationMs: number;
  isStale?: boolean;
  stillPending?: boolean;
  todayKey: string;
  minDate?: string;
  initialRange: RangeKey;
  platformsOnline: number;
  platformsTotal: number;
  live: {
    antigravity: {
      status: string;
      refreshing?: boolean;
      durationMs: number;
      groups: { name: string; description: string; buckets: QuotaBucket[] }[];
      error: string | null;
    };
    codex: {
      status: string;
      refreshing?: boolean;
      durationMs: number;
      planType: string | null;
      buckets: QuotaBucket[];
      resetCredits: number;
      error: string | null;
    };
    claude: {
      status: string;
      refreshing?: boolean;
      durationMs: number;
      planType: string | null;
      buckets: QuotaBucket[];
      error: string | null;
    };
    kimi: {
      status: string;
      quotaStatus: string;
      refreshing?: boolean;
      durationMs: number;
      lockedModel: string;
      sessionCount: number;
      buckets: QuotaBucket[];
      codeRemainingPct: number | null;
      error: string | null;
    };
    dsh: {
      status: string;
      lockedModel: string;
      totalSessions: number;
      totalSteps: number;
      totalTurns: number;
      todaySteps: number;
      lastActive: string | null;
      balance?: {
        status: string;
        refreshing?: boolean;
        isAvailable?: boolean;
        balances: { currency: string; total: string; granted: string; toppedUp: string }[];
      };
    };
    cursor: {
      status: string;
      refreshing?: boolean;
      durationMs: number;
      tier: string | null;
      email: string | null;
      cliVersion: string | null;
      latestVersion: string | null;
      updateAvailable: boolean;
      defaultModel: string;
      workspaces: number;
      chatsCount: number;
      error: string | null;
    };
  };
  ranges: Record<RangeKey, RangeData>;
  byDate?: Record<string, RangeData>;
  byDay: DayRow[];
  conversations: ConvRow[];
}

const PLATFORM_NAMES: Record<string, string> = {
  antigravity: 'Antigravity',
  codex: 'Codex',
  claude: 'Claude',
  kimi: 'Kimi',
  dsh: 'DeepSeek',
  cursor: 'Cursor',
};

const state = {
  data: null as DashboardPayload | null,
  range: 'all' as RangeKey,
  dateStart: null as string | null,
  dateEnd: null as string | null,
  chartDayMode: 'hourly' as 'hourly' | 'daily',
  heatmapMode: 'day' as 'day' | 'week' | 'month',
  kpiTokenScope: null as 'today' | 'all' | null,
  kpiCostScope: null as 'today' | 'all' | null,
  platform: 'all' as PlatformFilter,
  tab: 'models' as TabKey,
  autoMode: 'focus' as 'focus' | '60s' | 'manual',
  loading: false,
  error: null as string | null,
  lastFetchAt: 0,
  receivedToolInput: false,
  receivedInitial: false,
};

let pollTimer: number | null = null;
const app = new App({ name: 'Token Maxxing', version: '2.0.0' }, {});

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtCompact(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString('en-US');
}

function fmtCompact1(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString('en-US');
}

function fmtExact(n: number): string {
  return n.toLocaleString('en-US');
}

function fmtClock(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (v: number) => String(v).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function fmtDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (v: number) => String(v).padStart(2, '0');
  return `${d.getMonth() + 1}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fmtCountdown(iso: string | null): string {
  if (!iso) return '满额可用';
  const diff = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(diff)) return '—';
  if (diff <= 0) return '即将刷新';
  const mins = Math.floor(diff / 60000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const remMins = mins % 60;
  if (days > 0) return `${days}天 ${hours}小时后刷新`;
  if (hours > 0) return `${hours}小时 ${remMins}分后刷新`;
  return `${remMins}分钟后刷新`;
}

function setStatus(kind: 'loading' | 'ok' | 'warn' | 'error', text: string): void {
  const dot = document.getElementById('status-dot');
  const el = document.getElementById('status-text');
  if (dot) dot.className = `status-dot is-${kind}`;
  if (el) el.textContent = text;
}

function setLoading(flag: boolean): void {
  state.loading = flag;
  const btn = document.getElementById('refresh-btn') as HTMLButtonElement | null;
  if (btn) {
    btn.disabled = flag;
    btn.classList.toggle('is-loading', flag);
  }
  if (flag) {
    setStatus('loading', '正在并行拉取 agy / codex / claude / kimi 配额并刷新日志…');
  }
}

const AUTO_STALE_MS = 180_000; // 3 minutes

function maybeAutoRefresh(): void {
  if (state.autoMode === 'manual' || state.loading || calState.open || !state.data) return;
  if (Date.now() - state.lastFetchAt < AUTO_STALE_MS) return;
  void refreshLive('focus');
}

async function refreshLive(reason: 'manual' | 'focus' | 'timer' | 'init' | 'swr' = 'manual'): Promise<void> {
  if (state.loading) return;
  if (reason === 'focus' && (calState.open || Date.now() - state.lastFetchAt < AUTO_STALE_MS)) return;

  setLoading(true);
  state.error = null;
  try {
    // Phase A: fast pass (~0.5–1.5s) -> updates local flipboard numbers + fast HTTP probes while keeping previous cards intact
    const fastRes = await app.callServerTool({
      name: 'refresh_token_stats',
      arguments: { range: state.range, phase: 'fast' },
    });
    const fastPayload = (fastRes as { structuredContent?: DashboardPayload })?.structuredContent;
    if (fastPayload) {
      state.data = fastPayload;
      state.lastFetchAt = Date.now();
      state.receivedInitial = true;
      renderAll();
      if (!fastPayload.stillPending) {
        return;
      }
      setStatus('loading', `已更新本地统计，正在同步剩余 CLI 配额…`);
    }

    // Phase B: await remaining slow CLI probes (agy / codex) sharing the exact same in-flight batch
    const fullRes = await app.callServerTool({
      name: 'refresh_token_stats',
      arguments: { range: state.range, phase: 'full' },
    });
    const fullPayload = (fullRes as { structuredContent?: DashboardPayload })?.structuredContent;
    if (fullPayload) {
      state.data = fullPayload;
      state.lastFetchAt = Date.now();
      state.receivedInitial = true;
      renderAll();
    } else if (!fastPayload) {
      state.error = '未收到结构化统计数据';
      setStatus('error', state.error);
    }
  } catch (err) {
    state.error = err instanceof Error ? err.message : String(err);
    setStatus('error', `刷新失败：${state.error}`);
  } finally {
    setLoading(false);
    if (state.data && !state.error) renderStatus();
  }
}

function renderStatus(): void {
  if (!state.data) return;
  if (state.data.isStale) {
    setStatus('loading', `显示上次快照 (${fmtClock(state.data.fetchedAt)}) · 正在后台静默更新…`);
    return;
  }
  const { platformsOnline, platformsTotal, fetchedAt, totalDurationMs } = state.data;
  const kind = platformsOnline === platformsTotal ? 'ok' : platformsOnline > 0 ? 'warn' : 'error';
  setStatus(
    kind,
    `更新于 ${fmtClock(fetchedAt)} · ${platformsOnline}/${platformsTotal} 平台在线 · 耗时 ${(totalDurationMs / 1000).toFixed(1)}s`
  );
}

const reducedMotionQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomDigitExcluding(...excluded: string[]): string {
  const pool = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].filter((d) => !excluded.includes(d));
  return pool[Math.floor(Math.random() * pool.length)] ?? '0';
}

class SplitFlapBoard {
  private container: HTMLElement | null = null;
  private currentText = '';
  private timers: number[] = [];

  attach(el: HTMLElement | null): void {
    this.container = el;
  }

  private clearTimers(): void {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers = [];
  }

  private createDigitTile(ch: string): HTMLElement {
    const tile = document.createElement('span');
    tile.className = 'flap-tile';
    tile.setAttribute('aria-hidden', 'true');
    tile.dataset.digit = ch;
    tile.innerHTML =
      `<span class="flap-rest">${ch}</span>` +
      `<span class="flap-half flap-top"><span>${ch}</span></span>` +
      `<span class="flap-half flap-bottom"><span>${ch}</span></span>` +
      `<span class="flap-half flap-leaf-top"><span>${ch}</span></span>` +
      `<span class="flap-half flap-leaf-bottom"><span>${ch}</span></span>`;
    return tile;
  }

  private setTileStatic(tile: HTMLElement, ch: string): void {
    tile.dataset.digit = ch;
    tile.classList.remove('is-flipping');
    const rest = tile.querySelector<HTMLElement>('.flap-rest');
    if (rest) rest.textContent = ch;
    tile.querySelectorAll<HTMLElement>('.flap-half > span').forEach((sp) => {
      sp.textContent = ch;
    });
  }

  private flipTileOnce(tile: HTMLElement, fromCh: string, toCh: string, halfMs: number, onDone: () => void): void {
    const rest = tile.querySelector<HTMLElement>('.flap-rest');
    const topStatic = tile.querySelector<HTMLElement>('.flap-top > span');
    const bottomStatic = tile.querySelector<HTMLElement>('.flap-bottom > span');
    const topLeaf = tile.querySelector<HTMLElement>('.flap-leaf-top > span');
    const bottomLeaf = tile.querySelector<HTMLElement>('.flap-leaf-bottom > span');
    if (!rest || !topStatic || !bottomStatic || !topLeaf || !bottomLeaf) {
      this.setTileStatic(tile, toCh);
      onDone();
      return;
    }

    tile.style.setProperty('--flip-half', `${halfMs}ms`);
    topStatic.textContent = toCh;
    bottomStatic.textContent = fromCh;
    topLeaf.textContent = fromCh;
    bottomLeaf.textContent = toCh;

    tile.classList.remove('is-flipping');
    void tile.offsetWidth;
    tile.classList.add('is-flipping');

    const tid = window.setTimeout(() => {
      rest.textContent = toCh;
      bottomStatic.textContent = toCh;
      topLeaf.textContent = toCh;
      tile.dataset.digit = toCh;
      tile.classList.remove('is-flipping');
      onDone();
    }, halfMs * 2 + 12);
    this.timers.push(tid);
  }

  private runSequence(tile: HTMLElement, steps: string[], startDelayMs: number): void {
    const halfMs = 350 + Math.floor(Math.random() * 90); // ~700–880ms per full flap (unhurried, leisurely pace)
    const kick = window.setTimeout(() => {
      let idx = 0;
      const next = () => {
        if (idx >= steps.length - 1) return;
        const fromCh = steps[idx];
        const toCh = steps[idx + 1];
        idx += 1;
        this.flipTileOnce(tile, fromCh, toCh, halfMs, () => {
          if (idx < steps.length - 1) {
            const beat = window.setTimeout(next, 90);
            this.timers.push(beat);
          }
        });
      };
      next();
    }, startDelayMs);
    this.timers.push(kick);
  }

  update(value: number, { skipFirstPaintAnim = false, instant = false } = {}): void {
    if (!this.container) return;
    const nextText = fmtExact(Math.max(0, Math.trunc(value)));
    const prevText = this.currentText;
    this.container.setAttribute('aria-label', nextText);
    this.container.title = `${nextText} tokens`;

    // No change at all -> keep static
    if (prevText === nextText) return;

    this.clearTimers();
    const reduceMotion = Boolean(reducedMotionQuery?.matches);
    const isFirstPaint = prevText === '';

    // Extract old digits right-aligned by ones-place so length changes preserve right-side positions
    const prevDigits = prevText.replace(/\D/g, '');
    const nextDigits = nextText.replace(/\D/g, '');

    // Build/sync DOM structure cleanly
    const existingTiles = Array.from(this.container.querySelectorAll<HTMLElement>('.flap-tile'));
    let digitTiles: HTMLElement[] = [];

    if (prevText.length === nextText.length && existingTiles.length === nextDigits.length) {
      digitTiles = existingTiles;
    } else {
      this.container.innerHTML = '';
      let dIdx = 0;
      for (const ch of nextText) {
        if (ch >= '0' && ch <= '9') {
          const fromRight = nextDigits.length - 1 - dIdx;
          const prevPos = prevDigits.length - 1 - fromRight;
          const initialCh = !isFirstPaint && prevPos >= 0 ? prevDigits[prevPos] : ch;
          const tile = this.createDigitTile(initialCh);
          this.container.appendChild(tile);
          digitTiles.push(tile);
          dIdx += 1;
        } else {
          const sep = document.createElement('span');
          sep.className = 'flap-sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = ch;
          this.container.appendChild(sep);
        }
      }
    }

    this.currentText = nextText;

    if (reduceMotion || instant || (isFirstPaint && skipFirstPaintAnim)) {
      digitTiles.forEach((tile, i) => this.setTileStatic(tile, nextDigits[i]));
      return;
    }

    // Decide which digit positions should flip
    const toFlip: { idx: number; from: string; to: string; hops: number }[] = [];

    if (isFirstPaint) {
      // Playful first-load settle: pick a random 45%-65% of digits (at least 3) to flip cleanly into place
      const allIdx = digitTiles.map((_, i) => i);
      shuffleInPlace(allIdx);
      const pickCount = Math.min(allIdx.length, Math.max(3, Math.ceil(allIdx.length * 0.55)));
      for (const idx of allIdx.slice(0, pickCount)) {
        const target = nextDigits[idx];
        const start = randomDigitExcluding(target);
        this.setTileStatic(digitTiles[idx], start);
        toFlip.push({ idx, from: start, to: target, hops: Math.random() < 0.45 ? 2 : 1 });
      }
    } else {
      for (let i = 0; i < nextDigits.length; i++) {
        const cur = digitTiles[i].dataset.digit ?? '0';
        const target = nextDigits[i];
        if (cur !== target) {
          // 1 to 3 playful flips with random intermediate digits (neither strictly ascending nor descending)
          const roll = Math.random();
          const hops = roll < 0.35 ? 1 : roll < 0.8 ? 2 : 3;
          toFlip.push({ idx: i, from: cur, to: target, hops });
        }
      }
    }

    // Randomize the order in which changed digit slots flip!
    shuffleInPlace(toFlip);

    toFlip.forEach((item, order) => {
      const steps: string[] = [item.from];
      let last = item.from;
      for (let h = 1; h < item.hops; h++) {
        const mid = randomDigitExcluding(last, item.to);
        steps.push(mid);
        last = mid;
      }
      steps.push(item.to);
      // Very relaxed, unhurried random-order stagger
      const delay = order * 190 + Math.floor(Math.random() * 130);
      this.runSequence(digitTiles[item.idx], steps, delay);
    });
  }
}

const totalBoard = new SplitFlapBoard();

function fmtUsd(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0.00';
  if (amount >= 1000) {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (amount >= 0.01) return `$${amount.toFixed(2)}`;
  return `$${amount.toFixed(4)}`;
}

function fmtUsdDonut(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0.00';
  if (amount >= 10_000) return `$${(amount / 1000).toFixed(1)}K`;
  if (amount >= 1000) {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (amount >= 0.01) return `$${amount.toFixed(2)}`;
  return `$${amount.toFixed(3)}`;
}

function makeEmptyBucket(): TokenBucket {
  return {
    steps: 0,
    pricedSteps: 0,
    input: 0,
    cacheRead: 0,
    output: 0,
    total: 0,
    uncachedTotal: 0,
    costUsd: 0,
    cacheHitRate: null,
    hasBreakdown: true,
    conversations: 0,
  };
}

const TRACKED_PLATFORMS: TrackedPlatform[] = ['antigravity', 'codex', 'claude', 'kimi'];

function parseDateKey(key: string): { y: number; m: number; d: number } | null {
  const parts = key.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return { y: parts[0], m: parts[1] - 1, d: parts[2] };
}

function fmtDateKey(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function shiftDateKey(key: string, deltaDays: number): string {
  const p = parseDateKey(key);
  if (!p) return key;
  const dt = new Date(p.y, p.m, p.d + deltaDays);
  return fmtDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

function enumerateDateKeys(start: string, end: string, maxDays = 400): string[] {
  const p1 = parseDateKey(start);
  const p2 = parseDateKey(end);
  if (!p1 || !p2) return [];
  const out: string[] = [];
  const cur = new Date(p1.y, p1.m, p1.d);
  const last = new Date(p2.y, p2.m, p2.d);
  while (cur <= last && out.length < maxDays) {
    out.push(fmtDateKey(cur.getFullYear(), cur.getMonth(), cur.getDate()));
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

function getSelectedDateBounds(): { start: string; end: string; isSingle: boolean; dayCount: number } | null {
  if (!state.dateStart) return null;
  const end = state.dateEnd || state.dateStart;
  const [start, finish] = state.dateStart <= end ? [state.dateStart, end] : [end, state.dateStart];
  const p1 = parseDateKey(start);
  const p2 = parseDateKey(finish);
  let dayCount = 1;
  if (p1 && p2) {
    const t1 = Date.UTC(p1.y, p1.m, p1.d);
    const t2 = Date.UTC(p2.y, p2.m, p2.d);
    dayCount = Math.max(1, Math.round((t2 - t1) / 86_400_000) + 1);
  }
  return { start, end: finish, isSingle: start === finish, dayCount };
}

function getActiveSingleDay(): string | null {
  const b = getSelectedDateBounds();
  if (b) return b.isSingle ? b.start : null;
  if (state.range === 'today' && state.data?.todayKey) return state.data.todayKey;
  return null;
}

function formatDateShort(key: string): string {
  const todayYear = state.data?.todayKey?.slice(0, 4);
  return todayYear && key.startsWith(`${todayYear}-`) ? key.slice(5) : key;
}

function formatDateRangeLabel(): string {
  const b = getSelectedDateBounds();
  if (!b) return '';
  if (b.isSingle) return formatDateShort(b.start);
  return `${formatDateShort(b.start)} ~ ${formatDateShort(b.end)}`;
}

function dayRowToRangeData(dayRow: DayRow): RangeData {
  const mkP = (p: TrackedPlatform): TokenBucket => {
    const bp = dayRow.byPlatform[p];
    const inTot = bp.input + bp.cacheRead;
    return {
      steps: bp.steps,
      input: bp.input,
      cacheRead: bp.cacheRead,
      output: bp.output,
      total: bp.total,
      uncachedTotal: bp.input + bp.output,
      cacheHitRate: inTot > 0 ? Math.round((bp.cacheRead / inTot) * 1000) / 10 : null,
      hasBreakdown: p !== 'codex',
      conversations: 0,
    };
  };
  const inTot = dayRow.input + dayRow.cacheRead;
  return {
    summary: {
      steps: dayRow.steps,
      pricedSteps: dayRow.pricedSteps || 0,
      input: dayRow.input,
      cacheRead: dayRow.cacheRead,
      output: dayRow.output,
      total: dayRow.total,
      uncachedTotal: dayRow.input + dayRow.output,
      costUsd: dayRow.costUsd || 0,
      cacheHitRate: inTot > 0 ? Math.round((dayRow.cacheRead / inTot) * 1000) / 10 : null,
      hasBreakdown: true,
      conversations: 0,
    },
    byPlatform: {
      antigravity: mkP('antigravity'),
      codex: mkP('codex'),
      claude: mkP('claude'),
      kimi: mkP('kimi'),
    },
    byModel: [],
  };
}

function getActiveRangeData(): RangeData {
  if (!state.data) {
    const empty = makeEmptyBucket();
    return {
      summary: empty,
      byPlatform: {
        antigravity: makeEmptyBucket(),
        codex: makeEmptyBucket(),
        claude: makeEmptyBucket(),
        kimi: makeEmptyBucket(),
      },
      byModel: [],
    };
  }

  const bounds = getSelectedDateBounds();
  if (!bounds) {
    return state.data.ranges[state.range];
  }

  if (bounds.isSingle) {
    const hit = state.data.byDate?.[bounds.start];
    if (hit) return hit;
    const dayRow = state.data.byDay.find((d) => d.date === bounds.start);
    if (dayRow) return dayRowToRangeData(dayRow);
    return {
      summary: makeEmptyBucket(),
      byPlatform: {
        antigravity: makeEmptyBucket(),
        codex: makeEmptyBucket(),
        claude: makeEmptyBucket(),
        kimi: makeEmptyBucket(),
      },
      byModel: [],
    };
  }

  // Multi-day custom range [bounds.start, bounds.end] -> aggregate across active days
  const sumBucket = makeEmptyBucket();
  const byPlatform: Record<TrackedPlatform, TokenBucket> = {
    antigravity: makeEmptyBucket(),
    codex: makeEmptyBucket(),
    claude: makeEmptyBucket(),
    kimi: makeEmptyBucket(),
  };
  byPlatform.codex.hasBreakdown = false;

  const modelMap = new Map<string, ModelRow>();
  let detailedIn = 0;
  let detailedCache = 0;
  const maxDayConvs: Record<TrackedPlatform, number> = {
    antigravity: 0,
    codex: 0,
    claude: 0,
    kimi: 0,
  };

  const matchedKeys = new Set<string>();
  const mergeDayData = (dayData: RangeData) => {
    sumBucket.steps += dayData.summary.steps;
    sumBucket.pricedSteps = (sumBucket.pricedSteps || 0) + (dayData.summary.pricedSteps || 0);
    sumBucket.input += dayData.summary.input;
    sumBucket.cacheRead += dayData.summary.cacheRead;
    sumBucket.output += dayData.summary.output;
    sumBucket.total += dayData.summary.total;
    sumBucket.uncachedTotal += dayData.summary.uncachedTotal;
    sumBucket.costUsd = (sumBucket.costUsd || 0) + (dayData.summary.costUsd || 0);

    for (const p of TRACKED_PLATFORMS) {
      const src = dayData.byPlatform[p];
      if (!src) continue;
      const dst = byPlatform[p];
      dst.steps += src.steps;
      dst.pricedSteps = (dst.pricedSteps || 0) + (src.pricedSteps || 0);
      dst.input += src.input;
      dst.cacheRead += src.cacheRead;
      dst.output += src.output;
      dst.total += src.total;
      dst.uncachedTotal += src.uncachedTotal;
      dst.costUsd = (dst.costUsd || 0) + (src.costUsd || 0);
      if (src.hasBreakdown) {
        detailedIn += src.input;
        detailedCache += src.cacheRead;
      } else {
        dst.hasBreakdown = false;
      }
      if ((src.conversations || 0) > maxDayConvs[p]) {
        maxDayConvs[p] = src.conversations || 0;
      }
    }

    for (const m of dayData.byModel) {
      const mKey = `${m.platform}::${m.id}`;
      let dst = modelMap.get(mKey);
      if (!dst) {
        dst = { ...m, sharePct: 0 };
        modelMap.set(mKey, dst);
      } else {
        dst.steps += m.steps;
        dst.pricedSteps = (dst.pricedSteps || 0) + (m.pricedSteps || 0);
        dst.input += m.input;
        dst.cacheRead += m.cacheRead;
        dst.output += m.output;
        dst.total += m.total;
        dst.uncachedTotal += m.uncachedTotal;
        dst.costUsd = (dst.costUsd || 0) + (m.costUsd || 0);
        dst.hasBreakdown = dst.hasBreakdown && m.hasBreakdown;
      }
    }
  };

  if (state.data.byDate) {
    for (const [dk, dd] of Object.entries(state.data.byDate)) {
      if (dk >= bounds.start && dk <= bounds.end) {
        matchedKeys.add(dk);
        mergeDayData(dd);
      }
    }
  }
  for (const d of state.data.byDay) {
    if (d.date >= bounds.start && d.date <= bounds.end && !matchedKeys.has(d.date)) {
      matchedKeys.add(d.date);
      mergeDayData(dayRowToRangeData(d));
    }
  }

  // Deduplicated conversation count from conversations list overlapping [start, end]
  const convCountByPlatform: Record<TrackedPlatform, number> = {
    antigravity: 0,
    codex: 0,
    claude: 0,
    kimi: 0,
  };
  let totalConvs = 0;
  for (const c of state.data.conversations) {
    const activeInRange = Array.isArray(c.activeDays)
      ? c.activeDays.some((dk) => dk >= bounds.start && dk <= bounds.end)
      : Boolean(c.lastActive && c.lastActive.slice(0, 10) >= bounds.start && c.lastActive.slice(0, 10) <= bounds.end);
    if (activeInRange) {
      convCountByPlatform[c.platform] += 1;
      totalConvs += 1;
    }
  }

  const detTot = detailedIn + detailedCache;
  sumBucket.cacheHitRate = detTot > 0 ? Math.round((detailedCache / detTot) * 1000) / 10 : null;
  sumBucket.conversations = totalConvs;

  for (const p of TRACKED_PLATFORMS) {
    const bp = byPlatform[p];
    const inTot = bp.input + bp.cacheRead;
    bp.cacheHitRate = bp.hasBreakdown && inTot > 0 ? Math.round((bp.cacheRead / inTot) * 1000) / 10 : null;
    bp.conversations = Math.max(convCountByPlatform[p], maxDayConvs[p]);
  }

  const byModel = [...modelMap.values()]
    .map((m) => {
      const inTot = m.input + m.cacheRead;
      return {
        ...m,
        cacheHitRate: m.hasBreakdown && inTot > 0 ? Math.round((m.cacheRead / inTot) * 1000) / 10 : null,
        sharePct: sumBucket.total > 0 ? Math.round((m.total / sumBucket.total) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  return {
    summary: sumBucket,
    byPlatform,
    byModel,
  };
}

const calState = {
  open: false,
  year: new Date().getFullYear(),
  month: new Date().getMonth(), // 0-indexed
  pickingEnd: false,
  hoverDate: null as string | null,
};

function syncDatePickerUi(): void {
  const wrap = document.getElementById('date-wrap');
  const trigger = document.getElementById('date-trigger');
  const label = document.getElementById('date-btn-label');
  const clearBtn = document.getElementById('date-clear');

  const bounds = getSelectedDateBounds();
  const active = Boolean(bounds);
  wrap?.classList.toggle('is-active', active);
  wrap?.classList.toggle('is-open', calState.open);
  trigger?.setAttribute('aria-expanded', String(calState.open));

  if (label) {
    label.textContent = formatDateRangeLabel();
  }
  if (clearBtn) {
    clearBtn.hidden = !active;
  }
  syncSegmented('range', active ? '' : state.range);
}

function positionDatePopover(): void {
  const wrap = document.getElementById('date-wrap');
  const pop = document.getElementById('date-popover');
  if (!wrap || !pop) return;

  const rect = wrap.getBoundingClientRect();
  const popRect = pop.getBoundingClientRect();
  const margin = 10;

  let left = rect.left;
  if (left + popRect.width > window.innerWidth - margin) {
    left = rect.right - popRect.width;
  }
  left = Math.max(margin, Math.min(window.innerWidth - popRect.width - margin, left));

  let top = rect.bottom + 6;
  if (top + popRect.height > window.innerHeight - margin && rect.top - popRect.height - 6 >= margin) {
    top = rect.top - popRect.height - 6;
  }

  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
}

function closeDatePopover(): void {
  if (!calState.open) return;
  calState.open = false;
  // If user picked only start date and closed the popover, commit it cleanly as a single day
  if (calState.pickingEnd && state.dateStart && !state.dateEnd) {
    state.dateEnd = state.dateStart;
  }
  calState.pickingEnd = false;
  calState.hoverDate = null;
  const pop = document.getElementById('date-popover');
  if (pop) {
    pop.classList.remove('is-open');
    pop.setAttribute('aria-hidden', 'true');
  }
  syncDatePickerUi();
}

function updateCalendarRangeClasses(): void {
  const pop = document.getElementById('date-popover');
  if (!pop) return;

  let rangeStart: string | null = null;
  let rangeEnd: string | null = null;
  let isPreview = false;

  if (calState.pickingEnd && state.dateStart) {
    if (calState.hoverDate) {
      [rangeStart, rangeEnd] =
        state.dateStart <= calState.hoverDate
          ? [state.dateStart, calState.hoverDate]
          : [calState.hoverDate, state.dateStart];
      isPreview = true;
    } else {
      rangeStart = state.dateStart;
      rangeEnd = state.dateStart;
    }
  } else {
    const b = getSelectedDateBounds();
    if (b) {
      rangeStart = b.start;
      rangeEnd = b.end;
    }
  }

  pop.querySelectorAll<HTMLButtonElement>('[data-cal-date]').forEach((btn) => {
    const key = btn.dataset.calDate || '';
    const isStart = Boolean(rangeStart && key === rangeStart);
    const isEnd = Boolean(rangeEnd && key === rangeEnd);
    const inBetween = Boolean(rangeStart && rangeEnd && key > rangeStart && key < rangeEnd);
    const isSingle = Boolean(rangeStart && rangeEnd && rangeStart === rangeEnd && key === rangeStart);

    btn.classList.toggle('is-range-start', isStart);
    btn.classList.toggle('is-range-end', isEnd);
    btn.classList.toggle('is-single', isSingle);
    btn.classList.toggle('is-in-range', inBetween && !isPreview);
    btn.classList.toggle('is-preview', inBetween && isPreview);
  });
}

function renderCalendarPopover(): void {
  const pop = document.getElementById('date-popover');
  if (!pop) return;

  const todayKey =
    state.data?.todayKey || fmtDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  const todayParsed = parseDateKey(todayKey) || {
    y: new Date().getFullYear(),
    m: new Date().getMonth(),
    d: new Date().getDate(),
  };

  const dayTotals = new Map<string, number>();
  if (state.data) {
    for (const d of state.data.byDay) {
      if (d.total > 0) dayTotals.set(d.date, d.total);
    }
    if (state.data.byDate) {
      for (const [k, v] of Object.entries(state.data.byDate)) {
        if (v.summary.total > 0) dayTotals.set(k, v.summary.total);
      }
    }
  }

  const y = calState.year;
  const m = calState.month;
  const firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const prevMonthDays = new Date(y, m, 0).getDate();
  const totalCells = Math.ceil((firstDow + daysInMonth) / 7) * 7;

  const canGoNext = y < todayParsed.y || (y === todayParsed.y && m < todayParsed.m);

  const cells: string[] = [];
  for (let i = 0; i < totalCells; i++) {
    let cellY = y;
    let cellM = m;
    let cellD: number;
    let outside = false;

    if (i < firstDow) {
      outside = true;
      cellD = prevMonthDays - firstDow + i + 1;
      cellM -= 1;
      if (cellM < 0) {
        cellM = 11;
        cellY -= 1;
      }
    } else if (i >= firstDow + daysInMonth) {
      outside = true;
      cellD = i - firstDow - daysInMonth + 1;
      cellM += 1;
      if (cellM > 11) {
        cellM = 0;
        cellY += 1;
      }
    } else {
      cellD = i - firstDow + 1;
    }

    const key = fmtDateKey(cellY, cellM, cellD);
    const isFuture = key > todayKey;
    const isToday = key === todayKey;
    const total = dayTotals.get(key) || 0;

    const cls = ['cal-day', outside ? 'is-outside' : '', isToday ? 'is-today' : '', total > 0 ? 'has-data' : '']
      .filter(Boolean)
      .join(' ');

    const tip = isFuture
      ? key
      : total > 0
        ? `${key} · ${fmtCompact(total)} Token`
        : `${key} · 无消耗记录`;

    cells.push(
      `<button type="button" class="${cls}" data-cal-date="${key}" title="${esc(tip)}"${isFuture ? ' disabled' : ''}>${cellD}</button>`
    );
  }

  const bounds = getSelectedDateBounds();
  let statusHtml = '依次点击两天选区间，点同日看单日';
  if (calState.pickingEnd && state.dateStart) {
    statusHtml = `起点 <strong>${esc(formatDateShort(state.dateStart))}</strong> · 再点一天确定终点`;
  } else if (bounds) {
    statusHtml = bounds.isSingle
      ? `已选单日 <strong>${esc(formatDateShort(bounds.start))}</strong> · 点两天重选区间`
      : `已选 <strong>${esc(formatDateShort(bounds.start))} ~ ${esc(formatDateShort(bounds.end))}</strong>（${bounds.dayCount} 天）`;
  }

  pop.innerHTML = `
    <div class="cal-head">
      <button type="button" class="cal-nav" data-cal-nav="-1" aria-label="上个月">‹</button>
      <span class="cal-month">${y}年 ${m + 1}月</span>
      <button type="button" class="cal-nav" data-cal-nav="1" aria-label="下个月"${canGoNext ? '' : ' disabled'}>›</button>
    </div>
    <div class="cal-status">${statusHtml}</div>
    <div class="cal-weekdays" aria-hidden="true">
      <span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span>
    </div>
    <div class="cal-grid">${cells.join('')}</div>
    <div class="cal-foot">
      <span class="cal-foot-hint"><span class="cal-foot-dot"></span>有消耗记录</span>
      <span class="cal-foot-actions">
        <button type="button" class="cal-action is-primary" data-cal-today="1">今天</button>
        ${bounds ? '<button type="button" class="cal-action" data-cal-clear="1">清除</button>' : ''}
      </span>
    </div>
  `;

  updateCalendarRangeClasses();

  pop.querySelectorAll<HTMLButtonElement>('[data-cal-nav]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const delta = Number(btn.dataset.calNav);
      let nextM = calState.month + delta;
      let nextY = calState.year;
      if (nextM < 0) {
        nextM = 11;
        nextY -= 1;
      } else if (nextM > 11) {
        nextM = 0;
        nextY += 1;
      }
      calState.year = nextY;
      calState.month = nextM;
      renderCalendarPopover();
      positionDatePopover();
    });
  });

  pop.querySelectorAll<HTMLButtonElement>('[data-cal-date]').forEach((btn) => {
    const key = btn.dataset.calDate || '';
    btn.addEventListener('pointerenter', () => {
      if (!calState.pickingEnd) return;
      calState.hoverDate = key;
      updateCalendarRangeClasses();
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!key) return;
      if (!calState.pickingEnd) {
        // First click: set start date, keep popover open for choosing end date, preview single-day stats immediately
        state.dateStart = key;
        state.dateEnd = null;
        state.kpiTokenScope = null;
        state.kpiCostScope = null;
        state.chartDayMode = 'hourly';
        calState.pickingEnd = true;
        calState.hoverDate = null;
        syncDatePickerUi();
        renderCalendarPopover();
        if (state.data) {
          renderKpis();
          renderHeatmap();
          updateCliCardFooters();
          renderDistCards();
          renderChart();
          renderTables();
        }
      } else {
        // Second click: finalize [start, end] sorted cleanly and close popover
        const a = state.dateStart || key;
        const [s, f] = a <= key ? [a, key] : [key, a];
        selectDateRange(s, f);
      }
    });
  });

  pop.querySelector('.cal-grid')?.addEventListener('pointerleave', () => {
    if (!calState.pickingEnd) return;
    calState.hoverDate = null;
    updateCalendarRangeClasses();
  });

  pop.querySelector('[data-cal-today]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    selectDateRange(todayKey, todayKey);
  });

  pop.querySelector('[data-cal-clear]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    selectDateRange(null, null);
  });
}

function openDatePopover(): void {
  const pop = document.getElementById('date-popover');
  if (!pop) return;
  hideChartTooltip();

  const bounds = getSelectedDateBounds();
  const anchorKey = bounds?.end || bounds?.start || state.data?.todayKey;
  const parsed = anchorKey ? parseDateKey(anchorKey) : null;
  if (parsed) {
    calState.year = parsed.y;
    calState.month = parsed.m;
  } else {
    const now = new Date();
    calState.year = now.getFullYear();
    calState.month = now.getMonth();
  }

  calState.open = true;
  calState.pickingEnd = false;
  calState.hoverDate = null;
  renderCalendarPopover();
  pop.setAttribute('aria-hidden', 'false');
  pop.classList.add('is-open');
  positionDatePopover();
  syncDatePickerUi();
}

function toggleDatePopover(): void {
  if (calState.open) closeDatePopover();
  else openDatePopover();
}

function selectDateRange(start: string | null, end: string | null): void {
  state.dateStart = start;
  state.dateEnd = start ? end || start : null;
  state.kpiTokenScope = null;
  state.kpiCostScope = null;
  if (state.dateStart && state.dateStart === state.dateEnd) {
    state.chartDayMode = 'hourly';
  }
  calState.open = false;
  calState.pickingEnd = false;
  calState.hoverDate = null;
  const pop = document.getElementById('date-popover');
  if (pop) {
    pop.classList.remove('is-open');
    pop.setAttribute('aria-hidden', 'true');
  }
  syncDatePickerUi();
  if (state.data) {
    renderKpis();
    renderHeatmap();
    updateCliCardFooters();
    renderDistCards();
    renderChart();
    renderTables();
  }
}

function toggleSingleDay(dateKey: string): void {
  const b = getSelectedDateBounds();
  if (b && b.isSingle && b.start === dateKey) {
    selectDateRange(null, null);
  } else {
    selectDateRange(dateKey, dateKey);
  }
}

function isGlobalToday(): boolean {
  if (!state.data) return false;
  const b = getSelectedDateBounds();
  if (b) return b.isSingle && b.start === state.data.todayKey;
  return state.range === 'today';
}

function toggleKpiCardScope(kind: 'token' | 'cost'): void {
  if (!state.data) return;
  const key = kind === 'token' ? 'kpiTokenScope' : 'kpiCostScope';
  if (state[key] !== null) {
    state[key] = null;
  } else {
    state[key] = isGlobalToday() ? 'all' : 'today';
  }
  renderKpis();
}

function resetEphemeralKpiScopes(): void {
  if (state.kpiTokenScope === null && state.kpiCostScope === null) return;
  state.kpiTokenScope = null;
  state.kpiCostScope = null;
  if (state.data) {
    renderKpis({ instant: true });
  }
}

function buildKpiSparklineSvg(
  metric: 'total' | 'costUsd',
  gradId: string,
  strokeColor: string,
  overrideScope: 'today' | 'all' | null = null
): string {
  if (!state.data) return '';
  const singleDay =
    overrideScope === 'today'
      ? state.data.todayKey
      : overrideScope === 'all'
        ? null
        : getActiveSingleDay();
  const bounds = overrideScope ? null : getSelectedDateBounds();
  let vals: number[] = [];

  if (singleDay) {
    const hrMap = new Map<number, number>();
    let maxActiveHr = 0;
    for (const hb of state.data.byDate?.[singleDay]?.byHour || []) {
      const v = metric === 'total' ? hb.t || 0 : hb.c || 0;
      hrMap.set(hb.h, v);
      if (v > 0 && hb.h > maxActiveHr) maxActiveHr = hb.h;
    }
    const endHr =
      singleDay === state.data.todayKey ? Math.max(new Date().getHours(), maxActiveHr, 1) : 23;
    for (let h = 0; h <= endHr; h++) vals.push(hrMap.get(h) || 0);
  } else {
    const byDayMap = new Map<string, number>();
    for (const d of state.data.byDay) {
      byDayMap.set(d.date, metric === 'total' ? d.total || 0 : d.costUsd || 0);
    }
    if (bounds && !bounds.isSingle) {
      if (bounds.dayCount <= 60) {
        vals = enumerateDateKeys(bounds.start, bounds.end, 60).map((dk) => byDayMap.get(dk) || 0);
      } else {
        vals = state.data.byDay
          .filter((d) => d.date >= bounds.start && d.date <= bounds.end)
          .map((d) => (metric === 'total' ? d.total || 0 : d.costUsd || 0));
      }
    } else if (!overrideScope && state.range === '7d') {
      const start7 = shiftDateKey(state.data.todayKey, -6);
      vals = enumerateDateKeys(start7, state.data.todayKey, 7).map((dk) => byDayMap.get(dk) || 0);
    } else if (!overrideScope && state.range === '30d') {
      const start30 = shiftDateKey(state.data.todayKey, -29);
      vals = enumerateDateKeys(start30, state.data.todayKey, 30).map((dk) => byDayMap.get(dk) || 0);
    } else {
      vals = state.data.byDay.map((d) => (metric === 'total' ? d.total || 0 : d.costUsd || 0));
    }
  }

  // Convert per-bucket values into cumulative prefix sum
  let running = 0;
  const cumVals = vals.map((v) => {
    running += v;
    return running;
  });

  if (cumVals.length < 2) {
    cumVals.unshift(0);
  }

  const W = 200;
  const H = 22;
  const padTop = 2.5;
  const padBot = 2;
  const maxV = Math.max(...cumVals, 0);

  const pts = cumVals.map((v, i) => {
    const x = (i / (cumVals.length - 1)) * W;
    const y = maxV > 0 ? padTop + (1 - v / maxV) * (H - padTop - padBot) : H - padBot;
    return [x, y] as const;
  });

  const linePoints = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPath =
    `M ${pts[0][0].toFixed(1)} ${H} ` +
    pts.map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') +
    ` L ${pts[pts.length - 1][0].toFixed(1)} ${H} Z`;

  return `
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#${gradId})"/>
      <polyline points="${linePoints}" fill="none" stroke="${strokeColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    </svg>`;
}

function renderKpis({ instant = false } = {}): void {
  if (!state.data) return;

  const globalRange = getActiveRangeData();
  const bounds = getSelectedDateBounds();
  const tokenScope = state.kpiTokenScope;
  const costScope = state.kpiCostScope;

  const tokenRange =
    tokenScope === 'today'
      ? state.data.ranges.today
      : tokenScope === 'all'
        ? state.data.ranges.all
        : globalRange;
  const costRange =
    costScope === 'today'
      ? state.data.ranges.today
      : costScope === 'all'
        ? state.data.ranges.all
        : globalRange;

  const bp = tokenRange.byPlatform;

  const tokenLabel =
    tokenScope === 'today'
      ? '今日全平台 Token'
      : tokenScope === 'all'
        ? '全平台累计 Token'
        : bounds
          ? bounds.isSingle
            ? `${formatDateShort(bounds.start)} 全平台 Token`
            : `${formatDateShort(bounds.start)} ~ ${formatDateShort(bounds.end)} Token`
          : state.range === 'all'
            ? '全平台累计 Token'
            : state.range === 'today'
              ? '今日全平台 Token'
              : state.range === '7d'
                ? '近 7 天 Token'
                : '近 30 天 Token';

  const costLabel =
    costScope === 'today'
      ? '今日费用'
      : costScope === 'all'
        ? '累计费用'
        : bounds
          ? bounds.isSingle
            ? `${formatDateShort(bounds.start)} 费用`
            : `${formatDateShort(bounds.start)} ~ ${formatDateShort(bounds.end)} 费用`
          : state.range === 'all'
            ? '费用'
            : state.range === 'today'
              ? '今日费用'
              : state.range === '7d'
                ? '近 7 天费用'
                : '近 30 天费用';

  const totalCardEl = document.getElementById('kpi-total-card');
  const totalLabelEl = document.getElementById('kpi-total-label');
  const totalSubEl = document.getElementById('kpi-total-sub');
  const totalSparkEl = document.getElementById('kpi-total-spark');
  const costCardEl = document.getElementById('kpi-cost-card');
  const costLabelEl = document.getElementById('kpi-cost-label');
  const costValEl = document.getElementById('kpi-cost-val');
  const costMetaEl = document.getElementById('kpi-cost-meta');
  const costSparkEl = document.getElementById('kpi-cost-spark');

  if (totalCardEl) {
    totalCardEl.setAttribute('aria-pressed', String(tokenScope !== null));
    totalCardEl.title =
      tokenScope === 'today'
        ? '点击恢复累计 Token'
        : tokenScope === 'all'
          ? '点击切回今日 Token'
          : isGlobalToday()
            ? '点击查看累计 Token'
            : '点击切换为今日 Token';
  }
  if (totalLabelEl) totalLabelEl.textContent = tokenLabel;
  if (totalSubEl) {
    const claudeTot = bp.claude?.total ?? 0;
    totalSubEl.title = `AGY ${fmtExact(bp.antigravity.total)} · Codex ${fmtExact(bp.codex.total)} · Claude ${fmtExact(claudeTot)} · Kimi ${fmtExact(bp.kimi.total)}`;
    totalSubEl.innerHTML =
      `<span>AGY <strong>${fmtCompact1(bp.antigravity.total)}</strong></span>` +
      `<span>Codex <strong>${fmtCompact1(bp.codex.total)}</strong></span>` +
      `<span>Claude <strong>${fmtCompact1(claudeTot)}</strong></span>` +
      `<span>Kimi <strong>${fmtCompact1(bp.kimi.total)}</strong></span>`;
  }
  const skipInitAnim = Boolean(state.data.isStale);
  totalBoard.attach(document.getElementById('kpi-total-board'));
  totalBoard.update(tokenRange.summary.total, { skipFirstPaintAnim: skipInitAnim, instant });
  if (totalSparkEl) {
    totalSparkEl.innerHTML = buildKpiSparklineSvg('total', 'token-spark-grad', 'var(--accent)', tokenScope);
  }

  const totalCost = costRange.summary.costUsd || 0;
  const pricedSteps = costRange.summary.pricedSteps || 0;
  const avgCost = pricedSteps > 0 ? totalCost / pricedSteps : null;

  if (costCardEl) {
    costCardEl.setAttribute('aria-pressed', String(costScope !== null));
    const costHint =
      costScope === 'today'
        ? '点击恢复累计费用'
        : costScope === 'all'
          ? '点击切回今日费用'
          : isGlobalToday()
            ? '点击查看累计费用'
            : '点击切换为今日费用';
    costCardEl.title = `按各模型公开 API 单价估算的等效费用（USD）· ${costHint}`;
  }
  if (costLabelEl) {
    costLabelEl.textContent = costLabel;
  }
  if (costValEl) {
    costValEl.textContent = fmtUsd(totalCost);
  }
  if (costMetaEl) {
    costMetaEl.innerHTML = `<span>单次均价 <strong>${avgCost !== null ? fmtUsd(avgCost) : '—'}</strong></span>`;
  }
  if (costSparkEl) {
    costSparkEl.innerHTML = buildKpiSparklineSvg('costUsd', 'cost-spark-grad', 'var(--ok)', costScope);
  }
}

interface TooltipData {
  title: string;
  total: number;
  steps: number;
  cacheHitRate: number | null;
  emptyText: string;
  segs: { label: string; color: string; val: number }[];
}

interface HeatmapItem {
  start: string;
  end: string;
  hasData: boolean;
  tip: TooltipData;
}

let heatmapItems: HeatmapItem[] = [];

function toggleDateRange(start: string, end: string): void {
  const b = getSelectedDateBounds();
  if (b && b.start === start && b.end === end) {
    selectDateRange(null, null);
  } else {
    selectDateRange(start, end);
  }
}

function cycleHeatmapMode(): void {
  hideChartTooltip();
  state.heatmapMode = state.heatmapMode === 'day' ? 'week' : state.heatmapMode === 'week' ? 'month' : 'day';
  renderHeatmap(true);
}

function makeQuantileLevelFn(values: number[]): (val: number) => number {
  const nonZero = values.filter((v) => v > 0).sort((a, b) => a - b);
  if (!nonZero.length) return () => 0;
  const q = (ratio: number): number => {
    const idx = Math.min(nonZero.length - 1, Math.floor((nonZero.length - 1) * ratio));
    return nonZero[idx];
  };
  const maxVal = nonZero[nonZero.length - 1] || 1;
  const t1 = nonZero.length >= 4 ? q(0.25) : maxVal * 0.25;
  const t2 = nonZero.length >= 4 ? q(0.5) : maxVal * 0.5;
  const t3 = nonZero.length >= 4 ? q(0.75) : maxVal * 0.75;
  return (val: number): number => {
    if (val <= 0) return 0;
    if (val <= t1) return 1;
    if (val <= t2) return 2;
    if (val <= t3) return 3;
    return 4;
  };
}

function buildPeriodTooltipData(title: string, rows: DayRow[], pf: PlatformFilter, emptyText: string): TooltipData {
  if (!rows.length) {
    return { title, total: 0, steps: 0, cacheHitRate: null, emptyText, segs: [] };
  }
  if (pf === 'all') {
    let total = 0;
    let steps = 0;
    let input = 0;
    let cacheRead = 0;
    let agy = 0;
    let codex = 0;
    let claude = 0;
    let kimi = 0;
    for (const d of rows) {
      total += d.total;
      steps += d.steps;
      input += d.input;
      cacheRead += d.cacheRead;
      agy += d.antigravity;
      codex += d.codex;
      claude += d.claude || 0;
      kimi += d.kimi;
    }
    const inTot = input + cacheRead;
    return {
      title,
      total,
      steps,
      cacheHitRate: inTot > 0 ? Math.round((cacheRead / inTot) * 1000) / 10 : null,
      emptyText,
      segs: [
        { label: 'Kimi', color: 'var(--p-kimi)', val: kimi },
        { label: 'Claude', color: 'var(--p-claude)', val: claude },
        { label: 'Codex', color: 'var(--p-codex)', val: codex },
        { label: 'Antigravity', color: 'var(--p-agy)', val: agy },
      ],
    };
  }
  let total = 0;
  let steps = 0;
  let input = 0;
  let cacheRead = 0;
  let output = 0;
  for (const d of rows) {
    const p = d.byPlatform[pf];
    total += p.total;
    steps += p.steps;
    input += p.input;
    cacheRead += p.cacheRead;
    output += p.output;
  }
  if (pf === 'codex') {
    return {
      title,
      total,
      steps,
      cacheHitRate: null,
      emptyText,
      segs: [{ label: 'Codex', color: 'var(--p-codex)', val: total }],
    };
  }
  const inTot = input + cacheRead;
  return {
    title,
    total,
    steps,
    cacheHitRate: inTot > 0 ? Math.round((cacheRead / inTot) * 1000) / 10 : null,
    emptyText,
    segs: [
      { label: '输出', color: 'var(--seg-output)', val: output },
      { label: '新增输入', color: 'var(--seg-input)', val: input },
      { label: '缓存读取', color: 'var(--seg-cache)', val: cacheRead },
    ],
  };
}

function buildDayTooltipData(dateKey: string, dayRow: DayRow | undefined, pf: PlatformFilter): TooltipData {
  const weekday = getWeekdayZh(dateKey);
  const title = `${dateKey} ${weekday}`;
  if (!dayRow) {
    return { title, total: 0, steps: 0, cacheHitRate: null, emptyText: '当日无消耗记录', segs: [] };
  }
  if (pf === 'all') {
    const inTot = dayRow.input + dayRow.cacheRead;
    return {
      title,
      total: dayRow.total,
      steps: dayRow.steps,
      cacheHitRate: inTot > 0 ? Math.round((dayRow.cacheRead / inTot) * 1000) / 10 : null,
      emptyText: '当日无消耗记录',
      segs: [
        { label: 'Kimi', color: 'var(--p-kimi)', val: dayRow.kimi },
        { label: 'Claude', color: 'var(--p-claude)', val: dayRow.claude || 0 },
        { label: 'Codex', color: 'var(--p-codex)', val: dayRow.codex },
        { label: 'Antigravity', color: 'var(--p-agy)', val: dayRow.antigravity },
      ],
    };
  }
  const p = dayRow.byPlatform[pf];
  if (pf === 'codex') {
    return {
      title,
      total: p.total,
      steps: p.steps,
      cacheHitRate: null,
      emptyText: '当日无 Codex 记录',
      segs: [{ label: 'Codex', color: 'var(--p-codex)', val: p.total }],
    };
  }
  const inTot = p.input + p.cacheRead;
  return {
    title,
    total: p.total,
    steps: p.steps,
    cacheHitRate: inTot > 0 ? Math.round((p.cacheRead / inTot) * 1000) / 10 : null,
    emptyText: `当日无 ${PLATFORM_NAMES[pf]} 记录`,
    segs: [
      { label: '输出', color: 'var(--seg-output)', val: p.output },
      { label: '新增输入', color: 'var(--seg-input)', val: p.input },
      { label: '缓存读取', color: 'var(--seg-cache)', val: p.cacheRead },
    ],
  };
}

function bindHeatmapCells(host: HTMLElement): void {
  host.querySelectorAll<HTMLButtonElement>('[data-hm-idx]').forEach((el) => {
    if (el.disabled) return;
    const idx = Number(el.dataset.hmIdx);
    const entry = heatmapItems[idx];
    if (!entry) return;
    el.addEventListener('pointerenter', () => showRichTooltip(el, entry.tip));
    el.addEventListener('pointerleave', () => scheduleHideTooltip());
    el.addEventListener('focus', () => showRichTooltip(el, entry.tip));
    el.addEventListener('blur', () => scheduleHideTooltip());
    el.addEventListener('click', (e) => {
      if (!entry.hasData) {
        // Uncolored empty cells count as blank heatmap space -> let click bubble to cycle day/week/month
        return;
      }
      e.stopPropagation();
      if (entry.start === entry.end) {
        toggleSingleDay(entry.start);
      } else {
        toggleDateRange(entry.start, entry.end);
      }
    });
  });
}

function renderHeatmap(animate = false): void {
  const host = document.getElementById('token-heatmap');
  const scrollEl = document.getElementById('heatmap-scroll');
  if (!host || !state.data) return;

  const boardCls = animate ? 'hm-board is-morphing' : 'hm-board';

  const todayKey = state.data.todayKey;
  const todayParsed = parseDateKey(todayKey);
  if (!todayParsed) return;

  const pf = state.platform;
  const byDayMap = new Map<string, DayRow>();
  for (const d of state.data.byDay) {
    byDayMap.set(d.date, d);
  }
  const bounds = getSelectedDateBounds();
  const mode = state.heatmapMode;

  if (mode === 'month') {
    const MONTHS = 9;
    const monthBuckets: {
      year: number;
      month: number;
      label: string;
      start: string;
      end: string;
      total: number;
      rows: DayRow[];
    }[] = [];

    for (let i = MONTHS - 1; i >= 0; i--) {
      const dt = new Date(todayParsed.y, todayParsed.m - i, 1);
      const y = dt.getFullYear();
      const m = dt.getMonth();
      const daysInM = new Date(y, m + 1, 0).getDate();
      const start = fmtDateKey(y, m, 1);
      const rawEnd = fmtDateKey(y, m, daysInM);
      const end = rawEnd > todayKey ? todayKey : rawEnd;
      const prefix = `${y}-${String(m + 1).padStart(2, '0')}-`;
      const rows: DayRow[] = [];
      let total = 0;
      for (const d of state.data.byDay) {
        if (d.date.startsWith(prefix) && d.date <= todayKey) {
          rows.push(d);
          total += pf === 'all' ? d.total : d.byPlatform[pf].total;
        }
      }
      monthBuckets.push({ year: y, month: m + 1, label: `${m + 1}月`, start, end, total, rows });
    }

    const getLevel = makeQuantileLevelFn(monthBuckets.map((b) => b.total));
    heatmapItems = monthBuckets.map((b) => ({
      start: b.start,
      end: b.end,
      hasData: b.total > 0,
      tip: buildPeriodTooltipData(`${b.year}年${b.month}月`, b.rows, pf, '当月无消耗记录'),
    }));

    const monthsHtml = monthBuckets.map((b) => `<span class="hm-month-lbl">${b.label}</span>`).join('');
    const gridHtml = monthBuckets
      .map((b, idx) => {
        const lvl = getLevel(b.total);
        const isSel = bounds
          ? bounds.start <= b.end && bounds.end >= b.start
          : state.range === 'today' && todayKey >= b.start && todayKey <= b.end;
        const cls = ['hm-cell', 'hm-month-block', isSel ? 'is-selected' : ''].filter(Boolean).join(' ');
        return `<button type="button" class="${cls}" data-level="${lvl}" data-hm-idx="${idx}" aria-label="${b.year}年${b.month}月"></button>`;
      })
      .join('');

    host.innerHTML = `
      <div class="${boardCls}">
        <div class="hm-months-month">${monthsHtml}</div>
        <div class="hm-grid-month">${gridHtml}</div>
      </div>
    `;
    bindHeatmapCells(host);
    if (scrollEl && scrollEl.scrollWidth > scrollEl.clientWidth) {
      scrollEl.scrollLeft = scrollEl.scrollWidth;
    }
    return;
  }

  // Shared 35-week timeline for both Day (7x35 squares) and Week (35 vertical columns) modes
  const WEEKS = 35;
  const todayDt = new Date(todayParsed.y, todayParsed.m, todayParsed.d);
  const todayDow = (todayDt.getDay() + 6) % 7; // Monday=0 .. Sunday=6
  const startDt = new Date(todayParsed.y, todayParsed.m, todayParsed.d - todayDow - (WEEKS - 1) * 7);

  const monthLabels: { col: number; label: string }[] = [];
  let lastMonthCol = -4;
  let lastMonthNum = -1;

  if (mode === 'week') {
    const weekBuckets: { start: string; end: string; total: number; rows: DayRow[] }[] = [];

    for (let w = 0; w < WEEKS; w++) {
      let weekFirstMonth: number | null = null;
      const wStartDt = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate() + w * 7);
      const wEndDt = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate() + w * 7 + 6);
      const wStart = fmtDateKey(wStartDt.getFullYear(), wStartDt.getMonth(), wStartDt.getDate());
      const rawEnd = fmtDateKey(wEndDt.getFullYear(), wEndDt.getMonth(), wEndDt.getDate());
      const wEnd = rawEnd > todayKey ? todayKey : rawEnd;

      const rows: DayRow[] = [];
      let total = 0;
      for (let r = 0; r < 7; r++) {
        const dt = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate() + w * 7 + r);
        const key = fmtDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
        if (key <= todayKey) {
          const dayRow = byDayMap.get(key);
          if (dayRow) {
            rows.push(dayRow);
            total += pf === 'all' ? dayRow.total : dayRow.byPlatform[pf].total;
          }
          if (dt.getDate() === 1) weekFirstMonth = dt.getMonth() + 1;
        }
      }

      weekBuckets.push({ start: wStart, end: wEnd, total, rows });

      if (w === 0) {
        const nextMonthCheck = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate() + 14);
        const firstM = startDt.getMonth() + 1;
        if (nextMonthCheck.getMonth() + 1 === firstM) {
          monthLabels.push({ col: 1, label: `${firstM}月` });
          lastMonthCol = 1;
          lastMonthNum = firstM;
        }
      } else if (weekFirstMonth !== null && weekFirstMonth !== lastMonthNum && w + 1 - lastMonthCol >= 3) {
        monthLabels.push({ col: w + 1, label: `${weekFirstMonth}月` });
        lastMonthCol = w + 1;
        lastMonthNum = weekFirstMonth;
      }
    }

    const getLevel = makeQuantileLevelFn(weekBuckets.map((b) => b.total));
    heatmapItems = weekBuckets.map((b) => ({
      start: b.start,
      end: b.end,
      hasData: b.total > 0,
      tip: buildPeriodTooltipData(`${formatDateShort(b.start)} ~ ${formatDateShort(b.end)}`, b.rows, pf, '该周无消耗记录'),
    }));

    const monthsHtml = monthLabels
      .map((ml) => `<span class="hm-month-lbl" style="grid-column:${ml.col}">${ml.label}</span>`)
      .join('');
    const gridHtml = weekBuckets
      .map((b, idx) => {
        const lvl = getLevel(b.total);
        const isSel = bounds
          ? bounds.start <= b.end && bounds.end >= b.start
          : state.range === 'today' && todayKey >= b.start && todayKey <= b.end;
        const cls = ['hm-cell', 'hm-week-col', isSel ? 'is-selected' : ''].filter(Boolean).join(' ');
        return `<button type="button" class="${cls}" data-level="${lvl}" data-hm-idx="${idx}" aria-label="${b.start} 至 ${b.end}"></button>`;
      })
      .join('');

    host.innerHTML = `
      <div class="${boardCls}">
        <div class="hm-months" style="grid-template-columns:repeat(${WEEKS}, 11px)">${monthsHtml}</div>
        <div class="hm-grid-week">${gridHtml}</div>
      </div>
    `;
    bindHeatmapCells(host);
    if (scrollEl && scrollEl.scrollWidth > scrollEl.clientWidth) {
      scrollEl.scrollLeft = scrollEl.scrollWidth;
    }
    return;
  }

  // Default: Day mode (35 weeks x 7 days)
  const cells: { key: string; isFuture: boolean; total: number; dayRow?: DayRow }[] = [];

  for (let w = 0; w < WEEKS; w++) {
    let weekFirstMonth: number | null = null;
    for (let r = 0; r < 7; r++) {
      const dt = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate() + w * 7 + r);
      const key = fmtDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
      const isFuture = key > todayKey;
      const dayRow = byDayMap.get(key);
      const total = !isFuture && dayRow ? (pf === 'all' ? dayRow.total : dayRow.byPlatform[pf].total) : 0;
      cells.push({ key, isFuture, total, dayRow });
      if (!isFuture && dt.getDate() === 1) {
        weekFirstMonth = dt.getMonth() + 1;
      }
    }
    if (w === 0) {
      const nextMonthCheck = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate() + 14);
      const firstM = startDt.getMonth() + 1;
      if (nextMonthCheck.getMonth() + 1 === firstM) {
        monthLabels.push({ col: 1, label: `${firstM}月` });
        lastMonthCol = 1;
        lastMonthNum = firstM;
      }
    } else if (weekFirstMonth !== null && weekFirstMonth !== lastMonthNum && w + 1 - lastMonthCol >= 3) {
      monthLabels.push({ col: w + 1, label: `${weekFirstMonth}月` });
      lastMonthCol = w + 1;
      lastMonthNum = weekFirstMonth;
    }
  }

  const getLevel = makeQuantileLevelFn(cells.filter((c) => !c.isFuture).map((c) => c.total));

  heatmapItems = cells.map((c) => ({
    start: c.key,
    end: c.key,
    hasData: !c.isFuture && c.total > 0,
    tip: buildDayTooltipData(c.key, c.dayRow, pf),
  }));

  const monthsHtml = monthLabels
    .map((ml) => `<span class="hm-month-lbl" style="grid-column:${ml.col}">${ml.label}</span>`)
    .join('');

  const gridHtml = cells
    .map((c, idx) => {
      if (c.isFuture) {
        return `<span class="hm-cell is-future" aria-hidden="true"></span>`;
      }
      const lvl = getLevel(c.total);
      const isSel = bounds
        ? c.key >= bounds.start && c.key <= bounds.end
        : state.range === 'today' && c.key === todayKey;
      const cls = ['hm-cell', isSel ? 'is-selected' : ''].filter(Boolean).join(' ');
      return `<button type="button" class="${cls}" data-level="${lvl}" data-hm-idx="${idx}" aria-label="${c.key}"></button>`;
    })
    .join('');

  host.innerHTML = `
    <div class="${boardCls}">
      <div class="hm-months" style="grid-template-columns:repeat(${WEEKS}, 11px)">${monthsHtml}</div>
      <div class="hm-grid">${gridHtml}</div>
    </div>
  `;

  bindHeatmapCells(host);

  if (scrollEl && scrollEl.scrollWidth > scrollEl.clientWidth) {
    scrollEl.scrollLeft = scrollEl.scrollWidth;
  }
}

function renderQuotaRow(label: string, b: QuotaBucket): string {
  const cls = b.remainingPct <= 20 ? 'is-danger' : b.remainingPct <= 50 ? 'is-warn' : 'is-ok';
  return `
    <div class="q-row">
      <div class="q-row-head">
        <span class="q-name">${esc(label)}</span>
        <span class="q-pct ${cls}"><strong>${b.remainingPct.toFixed(1)}%</strong> 剩余</span>
      </div>
      <div class="bar-track" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${b.remainingPct}">
        <div class="bar-fill ${cls}" style="width:${b.remainingPct}%"></div>
      </div>
      <div class="q-meta">
        <span>${esc(fmtCountdown(b.resetTime))}</span>
        <span>${b.resetTime ? esc(fmtDateTime(b.resetTime)) : ''}</span>
      </div>
    </div>`;
}

type VendorKey = 'claude' | 'gpt' | 'gemini' | 'deepseek' | 'kimi' | 'other';

const VENDOR_META: Record<VendorKey, { label: string; swatch: string }> = {
  claude: { label: 'Claude', swatch: 'var(--vc-claude-1)' },
  gpt: { label: 'GPT', swatch: 'var(--vc-gpt-2)' },
  gemini: { label: 'Gemini', swatch: 'var(--vc-gemini-1)' },
  deepseek: { label: 'DeepSeek', swatch: 'var(--vc-deepseek-0)' },
  kimi: { label: 'Kimi', swatch: 'var(--vc-kimi-0)' },
  other: { label: '其他', swatch: 'var(--vc-other-0)' },
};

const VENDOR_TIER_SHADES: Record<VendorKey, Record<number, string[]>> = {
  claude: {
    0: ['var(--vc-claude-0)', 'var(--vc-claude-1)', 'var(--vc-claude-2)'],
    1: ['var(--vc-claude-3)', 'var(--vc-claude-2)'],
    2: ['var(--vc-claude-4)', 'var(--vc-claude-3)'],
  },
  gemini: {
    0: ['var(--vc-gemini-0)', 'var(--vc-gemini-1)'],
    1: ['var(--vc-gemini-1)', 'var(--vc-gemini-2)'],
    2: ['var(--vc-gemini-2)', 'var(--vc-gemini-3)'],
    3: ['var(--vc-gemini-3)', 'var(--vc-gemini-4)'],
    4: ['var(--vc-gemini-4)', 'var(--vc-gemini-3)'],
  },
  gpt: {
    0: ['var(--vc-gpt-0)', 'var(--vc-gpt-1)', 'var(--vc-gpt-2)'],
    1: ['var(--vc-gpt-3)', 'var(--vc-gpt-4)', 'var(--vc-gpt-2)'],
    2: ['var(--vc-gpt-5)', 'var(--vc-gpt-6)'],
    3: ['var(--vc-gpt-6)', 'var(--vc-gpt-5)'],
  },
  deepseek: {
    0: ['var(--vc-deepseek-0)', 'var(--vc-deepseek-1)'],
    1: ['var(--vc-deepseek-1)', 'var(--vc-deepseek-2)'],
    2: ['var(--vc-deepseek-2)', 'var(--vc-deepseek-3)'],
  },
  kimi: {
    0: ['var(--vc-kimi-0)', 'var(--vc-kimi-1)'],
    1: ['var(--vc-kimi-1)', 'var(--vc-kimi-2)'],
    2: ['var(--vc-kimi-2)', 'var(--vc-kimi-1)'],
  },
  other: {
    0: ['var(--vc-other-0)', 'var(--vc-other-1)'],
  },
};

function normalizeBaseModel(rawId: string, fallbackLabel: string): string {
  if (!rawId) return fallbackLabel || 'unknown';
  if (rawId === '[CHECKPOINT]') return 'checkpoint';
  let s = rawId.trim();
  const slashIdx = s.indexOf('/');
  if (slashIdx !== -1) {
    const prefix = s.slice(0, slashIdx).toLowerCase();
    const rest = s.slice(slashIdx + 1);
    if (prefix.includes('kimi') && !rest.toLowerCase().includes('kimi')) {
      s = `kimi-${rest}`;
    } else {
      s = rest;
    }
  }
  // Strip trailing reasoning effort / tiered modifiers so variants roll up cleanly
  s = s
    .replace(/-(?:tiered-)?(?:xhigh|high|medium|low|max|ultra)$/i, '')
    .replace(/-tiered$/i, '')
    .toLowerCase();
  if (s === 'deepseek-flash') s = 'deepseek-v4-flash';
  return s || fallbackLabel;
}

function extractModelVersion(baseName: string): number[] {
  const m = baseName.match(/(\d+(?:[.-]\d+)*)/);
  if (!m) return [0];
  return m[1].split(/[.-]/).map((n) => Number(n) || 0);
}

function compareVersionDesc(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (b[i] || 0) - (a[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function classifyModelVendorAndTier(baseName: string): { vendor: VendorKey; tier: number; version: number[] } {
  const s = baseName.toLowerCase();
  const version = extractModelVersion(s);

  if (s.startsWith('claude')) {
    const tier = s.includes('opus') ? 0 : s.includes('haiku') ? 2 : 1;
    return { vendor: 'claude', tier, version };
  }
  if (s.startsWith('gemini')) {
    let tier = 2;
    if (s.includes('carbon') || s.includes('ultra')) tier = 0;
    else if (s.includes('neon') || s.includes('pro')) tier = 1;
    else if (s.includes('helium')) tier = 2;
    else if (s.includes('hydrogen')) tier = 3;
    else if (s.includes('flash') || s.includes('lite') || s.includes('nano')) tier = 4;
    return { vendor: 'gemini', tier, version };
  }
  if (s.startsWith('gpt') || /^o[134](?:-|$)/.test(s)) {
    let tier = 1;
    if (s.includes('astra') || s.includes('pro')) tier = 0;
    else if (s.includes('sol')) tier = 1;
    else if (s.includes('terra') || s.includes('reserve')) tier = 2;
    else if (s.includes('luna') || s.includes('mini') || s.includes('nano')) tier = 3;
    return { vendor: 'gpt', tier, version };
  }
  if (s.includes('deepseek')) {
    const tier = s.includes('pro') || s.includes('r1') || s.includes('reasoner') ? 0 : s.includes('flash') || s.includes('lite') ? 2 : 1;
    return { vendor: 'deepseek', tier, version };
  }
  if (s.includes('kimi') || /^k\d/.test(s)) {
    const tier =
      s.includes('pro') || s.includes('max') || s.includes('heavy') || s.includes('thinking')
        ? 0
        : s.includes('flash') || s.includes('mini') || s.includes('lite')
          ? 2
          : 1;
    return { vendor: 'kimi', tier, version };
  }
  return { vendor: 'other', tier: 0, version };
}

function buildStableModelColorMap(referenceModels: ModelRow[], currentModels: ModelRow[]): Map<string, string> {
  const seen = new Map<string, { name: string; vendor: VendorKey; tier: number; version: number[] }>();
  for (const m of [...referenceModels, ...currentModels]) {
    const name = normalizeBaseModel(m.id, m.label);
    if (!seen.has(name)) {
      const info = classifyModelVendorAndTier(name);
      seen.set(name, { name, ...info });
    }
  }

  const byVendorTier = new Map<string, { name: string; vendor: VendorKey; tier: number; version: number[] }[]>();
  for (const entry of seen.values()) {
    const k = `${entry.vendor}::${entry.tier}`;
    const arr = byVendorTier.get(k) || [];
    arr.push(entry);
    byVendorTier.set(k, arr);
  }

  const colorMap = new Map<string, string>();
  for (const entries of byVendorTier.values()) {
    entries.sort((a, b) => compareVersionDesc(a.version, b.version) || a.name.localeCompare(b.name));
    const vendor = entries[0].vendor;
    const tier = entries[0].tier;
    const shades = VENDOR_TIER_SHADES[vendor]?.[tier] || [VENDOR_META[vendor].swatch];
    entries.forEach((entry, idx) => {
      colorMap.set(entry.name, shades[idx % shades.length]);
    });
  }
  return colorMap;
}

interface DistModelEntry {
  name: string;
  vendor: VendorKey;
  tier: number;
  version: number[];
  color: string;
  value: number;
  globalPct: number;
  vendorPct: number;
  isUnpriced?: boolean;
}

interface DistVendorGroup {
  key: VendorKey;
  label: string;
  swatch: string;
  value: number;
  pct: number;
  isUnpriced?: boolean;
  ringModels: DistModelEntry[];
  listModels: DistModelEntry[];
}

interface DistCardSpec {
  id: string;
  title: string;
  totalDisplay: string;
  vendors: DistVendorGroup[];
  formatVal: (val: number, isUnpriced?: boolean) => string;
  formatCenter: (val: number, isUnpriced?: boolean) => string;
}

function renderVendorSummaryListHtml(spec: DistCardSpec): string {
  return spec.vendors
    .map(
      (v) => `
      <div class="dist-row is-vendor-row" data-vendor="${v.key}" title="${esc(v.label)} · ${esc(spec.formatVal(v.value, v.isUnpriced))}${v.isUnpriced || v.value <= 0 ? '' : ` (${v.pct.toFixed(1)}%)`} · 含 ${v.listModels.length} 个模型">
        <span class="dist-dot" style="background:${v.swatch}"></span>
        <span class="dist-name">${esc(v.label)}</span>
        <span class="dist-val">${esc(spec.formatVal(v.value, v.isUnpriced))}</span>
        <span class="dist-pct">${v.isUnpriced || v.value <= 0 ? '' : `${v.pct.toFixed(1)}%`}</span>
      </div>`
    )
    .join('');
}

function renderVendorDrillListHtml(spec: DistCardSpec, vendorKey: VendorKey): string {
  const v = spec.vendors.find((item) => item.key === vendorKey);
  if (!v) {
    const meta = VENDOR_META[vendorKey];
    return `
      <div class="dist-drill-head" data-drill-back title="点击返回厂商总览">
        <span class="dist-dot" style="background:${meta.swatch}"></span>
        <span class="dist-drill-vendor">${esc(meta.label)}</span>
        <span class="dist-val">${esc(spec.formatVal(0, true))}</span>
        <span class="dist-pct"></span>
      </div>
      <div class="dist-drill-rows">
        <div class="dist-row is-model-row"><span class="dist-name" style="color:var(--fg-tertiary)">当前范围无记录</span></div>
      </div>`;
  }

  const headHtml = `
    <div class="dist-drill-head" data-drill-back title="${esc(v.label)} 合计 · 点击返回厂商总览">
      <span class="dist-dot" style="background:${v.swatch}"></span>
      <span class="dist-drill-vendor">${esc(v.label)}</span>
      <span class="dist-val">${esc(spec.formatVal(v.value, v.isUnpriced))}</span>
      <span class="dist-pct">${v.isUnpriced || v.value <= 0 ? '' : `${v.pct.toFixed(1)}%`}</span>
    </div>`;

  const rowsHtml = v.listModels
    .map((m) => {
      const pctText = m.isUnpriced || m.value <= 0 ? '' : m.vendorPct > 0 && m.vendorPct < 0.1 ? '<0.1%' : `${m.vendorPct.toFixed(1)}%`;
      const tipDetail =
        m.isUnpriced || m.value <= 0
          ? `${m.name} · ${spec.formatVal(m.value, m.isUnpriced)}`
          : `${m.name} · ${spec.formatVal(m.value, m.isUnpriced)}（占 ${v.label} ${m.vendorPct.toFixed(1)}% / 全平台 ${m.globalPct.toFixed(1)}%）`;
      return `
      <div class="dist-row is-model-row" data-vendor="${v.key}" data-model="${esc(m.name)}" title="${esc(tipDetail)}">
        <span class="dist-dot" style="background:${m.color}"></span>
        <span class="dist-name">${esc(m.name)}</span>
        <span class="dist-val">${esc(spec.formatVal(m.value, m.isUnpriced))}</span>
        <span class="dist-pct">${pctText}</span>
      </div>`;
    })
    .join('');

  return `${headHtml}<div class="dist-drill-rows">${rowsHtml}</div>`;
}

function buildVendorDonutCardHtml(spec: DistCardSpec): string {
  const { id, title, totalDisplay, vendors } = spec;
  if (!vendors.length) {
    return `
      <article id="${id}" class="card dist-card">
        <div class="dist-head"><h3 class="dist-title">${esc(title)}</h3></div>
        <div class="dist-body"><div class="dist-empty">当前筛选范围内暂无数据</div></div>
      </article>`;
  }

  const R = 52;
  const C = 2 * Math.PI * R;
  const positiveVendors = vendors.filter((v) => v.value > 0 && v.ringModels.some((m) => m.value > 0));
  const sumVal = positiveVendors.reduce((acc, v) => acc + v.value, 0);
  const multiVendor = positiveVendors.length > 1;
  let vendorOffset = 0;

  const arcs: string[] = [];
  for (const v of positiveVendors) {
    const posModels = v.ringModels.filter((m) => m.value > 0);
    const vendorArcLen = sumVal > 0 ? (v.value / sumVal) * C : 0;
    const vendorGap = multiVendor ? Math.min(2.8, vendorArcLen * 0.28) : posModels.length > 1 ? 0.9 : 0;
    const usableLen = Math.max(0.8, vendorArcLen - vendorGap);

    // Keep models whose raw share yields a visible arc on the ring; always keep at least the largest model
    let ringVis = posModels.filter((m) => (v.value > 0 ? (m.value / v.value) * usableLen : 0) >= 0.45);
    if (!ringVis.length && posModels.length) {
      ringVis = [[...posModels].sort((a, b) => b.value - a.value)[0]];
    }
    const visSum = ringVis.reduce((acc, m) => acc + m.value, 0);
    const innerGap = ringVis.length > 1 ? Math.min(0.9, (usableLen * 0.16) / (ringVis.length - 1)) : 0;
    const drawBudget = Math.max(0.6, usableLen - innerGap * Math.max(0, ringVis.length - 1));

    let curOffset = vendorOffset;
    ringVis.forEach((m, idx) => {
      const segLen = Math.max(0.5, visSum > 0 ? (m.value / visSum) * drawBudget : drawBudget);
      arcs.push(
        `<circle class="donut-seg" data-seg-vendor="${v.key}" data-seg-model="${esc(m.name)}" cx="64" cy="64" r="${R}" style="stroke:${m.color}" stroke-dasharray="${segLen.toFixed(2)} ${(C - segLen).toFixed(2)}" stroke-dashoffset="${(-curOffset).toFixed(2)}"/>`
      );
      curOffset += segLen + (idx < ringVis.length - 1 ? innerGap : 0);
    });

    vendorOffset += vendorArcLen;
  }

  return `
    <article id="${id}" class="card dist-card">
      <div class="dist-head">
        <h3 class="dist-title">${esc(title)}</h3>
      </div>
      <div class="dist-body">
        <div class="donut-wrap">
          <svg class="donut-svg" viewBox="0 0 128 128" aria-hidden="true">
            <circle class="donut-track" cx="64" cy="64" r="${R}"/>
            ${arcs.join('')}
          </svg>
          <div class="donut-center">
            <span class="donut-big" data-default="${esc(totalDisplay)}">${esc(totalDisplay)}</span>
            <span class="donut-sub" data-default=""></span>
          </div>
        </div>
        <div class="dist-list">${renderVendorSummaryListHtml(spec)}</div>
      </div>
    </article>`;
}

function bindVendorDonutPair(specs: DistCardSpec[]): void {
  interface CardRuntime {
    spec: DistCardSpec;
    cardEl: HTMLElement;
    bodyEl: HTMLElement;
    listEl: HTMLElement;
    bigEl: HTMLElement | null;
    subEl: HTMLElement | null;
    defaultBig: string;
    renderedVendor: VendorKey | null;
  }

  const runtimes: CardRuntime[] = [];
  for (const spec of specs) {
    const cardEl = document.getElementById(spec.id);
    const bodyEl = cardEl?.querySelector<HTMLElement>('.dist-body') || null;
    const listEl = cardEl?.querySelector<HTMLElement>('.dist-list') || null;
    if (!cardEl || !bodyEl || !listEl || !spec.vendors.length) continue;
    const bigEl = cardEl.querySelector<HTMLElement>('.donut-big');
    const subEl = cardEl.querySelector<HTMLElement>('.donut-sub');
    runtimes.push({
      spec,
      cardEl,
      bodyEl,
      listEl,
      bigEl,
      subEl,
      defaultBig: bigEl?.dataset.default || spec.totalDisplay,
      renderedVendor: null,
    });
  }
  if (!runtimes.length) return;

  let activeVendor: VendorKey | null = null;
  let activeModel: string | null = null;
  const drilledIds = new Set<string>();
  let leaveTimer: number | null = null;
  let intentTimer: number | null = null;

  const cancelLeave = () => {
    if (leaveTimer !== null) {
      window.clearTimeout(leaveTimer);
      leaveTimer = null;
    }
  };
  const cancelIntent = () => {
    if (intentTimer !== null) {
      window.clearTimeout(intentTimer);
      intentTimer = null;
    }
  };

  const resetAll = () => {
    cancelLeave();
    cancelIntent();
    activeVendor = null;
    activeModel = null;
    drilledIds.clear();
    syncVisuals();
  };

  const scheduleReset = () => {
    cancelLeave();
    leaveTimer = window.setTimeout(resetAll, 110);
  };

  const wireListEvents = (rt: CardRuntime) => {
    if (rt.renderedVendor === null) {
      rt.listEl.querySelectorAll<HTMLElement>('.is-vendor-row[data-vendor]').forEach((row) => {
        const vKey = row.dataset.vendor as VendorKey | undefined;
        if (!vKey) return;
        row.addEventListener('pointerenter', () => {
          cancelLeave();
          cancelIntent();
          activeVendor = vKey;
          activeModel = null;
          // Immediately drill sibling card(s) so there's zero cursor shift under the hovered card
          for (const other of runtimes) {
            if (other.spec.id !== rt.spec.id) drilledIds.add(other.spec.id);
          }
          syncVisuals();
          // Hover-intent: after resting briefly on a vendor row, drill this card in-place too
          intentTimer = window.setTimeout(() => {
            intentTimer = null;
            if (activeVendor === vKey) {
              drilledIds.add(rt.spec.id);
              syncVisuals();
            }
          }, 260);
        });
        row.addEventListener('pointerleave', () => {
          cancelIntent();
        });
        row.addEventListener('click', () => {
          cancelLeave();
          cancelIntent();
          activeVendor = vKey;
          activeModel = null;
          for (const other of runtimes) drilledIds.add(other.spec.id);
          syncVisuals();
        });
      });
    } else {
      const backHead = rt.listEl.querySelector<HTMLElement>('[data-drill-back]');
      backHead?.addEventListener('pointerenter', () => {
        cancelLeave();
        activeModel = null;
        syncVisuals();
      });
      backHead?.addEventListener('click', () => {
        resetAll();
      });
      rt.listEl.querySelectorAll<HTMLElement>('.is-model-row[data-model]').forEach((row) => {
        const vKey = row.dataset.vendor as VendorKey | undefined;
        const mName = row.dataset.model || null;
        if (!vKey || !mName) return;
        row.addEventListener('pointerenter', () => {
          cancelLeave();
          activeVendor = vKey;
          activeModel = mName;
          syncVisuals();
        });
      });
    }
  };

  const syncVisuals = () => {
    for (const rt of runtimes) {
      const wantDrill = activeVendor !== null && drilledIds.has(rt.spec.id) ? activeVendor : null;
      if (rt.renderedVendor !== wantDrill) {
        rt.renderedVendor = wantDrill;
        rt.listEl.classList.toggle('is-drilling', wantDrill !== null);
        rt.listEl.innerHTML =
          wantDrill !== null
            ? renderVendorDrillListHtml(rt.spec, wantDrill)
            : renderVendorSummaryListHtml(rt.spec);
        wireListEvents(rt);
      }

      const isHighlighting = activeVendor !== null;
      rt.cardEl.classList.toggle('is-highlighting', isHighlighting);
      rt.cardEl.classList.toggle('is-model-highlighting', isHighlighting && activeModel !== null && wantDrill !== null);

      rt.cardEl.querySelectorAll<SVGElement>('.donut-seg').forEach((seg) => {
        const segV = seg.dataset.segVendor as VendorKey | undefined;
        const segM = seg.dataset.segModel || null;
        const matchV = isHighlighting && segV === activeVendor;
        const matchM = matchV && activeModel !== null && segM === activeModel;
        seg.classList.toggle('is-vendor-active', matchV);
        seg.classList.toggle('is-model-active', matchM);
      });

      if (rt.renderedVendor === null) {
        rt.listEl.querySelectorAll<HTMLElement>('.is-vendor-row').forEach((row) => {
          row.classList.toggle('is-active', isHighlighting && row.dataset.vendor === activeVendor);
        });
      } else {
        rt.listEl.querySelectorAll<HTMLElement>('.is-model-row').forEach((row) => {
          row.classList.toggle('is-active', activeModel !== null && row.dataset.model === activeModel);
        });
      }

      if (rt.bigEl && rt.subEl) {
        if (!activeVendor) {
          rt.bigEl.textContent = rt.defaultBig;
          rt.subEl.textContent = '';
        } else {
          const vGroup = rt.spec.vendors.find((v) => v.key === activeVendor);
          const mEntry = activeModel && vGroup ? vGroup.listModels.find((m) => m.name === activeModel) : undefined;
          if (mEntry) {
            rt.bigEl.textContent = rt.spec.formatCenter(mEntry.value, mEntry.isUnpriced);
            rt.subEl.textContent = mEntry.isUnpriced || mEntry.value <= 0 ? '' : `${mEntry.globalPct.toFixed(1)}%`;
          } else if (vGroup) {
            rt.bigEl.textContent = rt.spec.formatCenter(vGroup.value, vGroup.isUnpriced);
            rt.subEl.textContent = vGroup.isUnpriced || vGroup.value <= 0 ? '' : `${vGroup.pct.toFixed(1)}%`;
          } else {
            rt.bigEl.textContent = rt.spec.formatCenter(0, true);
            rt.subEl.textContent = '';
          }
        }
      }
    }
  };

  for (const rt of runtimes) {
    wireListEvents(rt);

    rt.cardEl.querySelectorAll<SVGElement>('.donut-seg').forEach((seg) => {
      const vKey = seg.dataset.segVendor as VendorKey | undefined;
      const mName = seg.dataset.segModel || null;
      if (!vKey) return;
      seg.addEventListener('pointerenter', () => {
        cancelLeave();
        cancelIntent();
        activeVendor = vKey;
        activeModel = mName;
        for (const other of runtimes) drilledIds.add(other.spec.id);
        syncVisuals();
      });
    });

    rt.bodyEl.addEventListener('pointerenter', cancelLeave);
    rt.bodyEl.addEventListener('pointerleave', scheduleReset);
  }
}

function buildVendorGroups(
  allModels: { name: string; total: number; costUsd: number; pricedSteps: number }[],
  colorMap: Map<string, string>,
  metric: 'token' | 'cost'
): { groups: DistVendorGroup[]; grandTotal: number } {
  const vendorBuckets = new Map<
    VendorKey,
    {
      key: VendorKey;
      models: { name: string; tier: number; version: number[]; color: string; value: number; isUnpriced: boolean }[];
      total: number;
      pricedCount: number;
    }
  >();

  for (const m of allModels) {
    const val = metric === 'token' ? m.total : m.costUsd;
    if (metric === 'token' && val <= 0) continue;
    const isUnpriced = metric === 'cost' && m.pricedSteps === 0 && m.costUsd === 0;
    const { vendor, tier, version } = classifyModelVendorAndTier(m.name);
    const color = colorMap.get(m.name) || VENDOR_META[vendor].swatch;
    let bucket = vendorBuckets.get(vendor);
    if (!bucket) {
      bucket = { key: vendor, models: [], total: 0, pricedCount: 0 };
      vendorBuckets.set(vendor, bucket);
    }
    bucket.models.push({ name: m.name, tier, version, color, value: val, isUnpriced });
    bucket.total += val;
    if (!isUnpriced && val > 0) bucket.pricedCount += 1;
  }

  const grandTotal = [...vendorBuckets.values()].reduce((acc, b) => acc + b.total, 0);

  const groups: DistVendorGroup[] = [...vendorBuckets.values()]
    .filter((b) => b.models.length > 0 && (metric === 'token' ? b.total > 0 : b.total > 0 || b.key !== 'other'))
    .map((b) => {
      const meta = VENDOR_META[b.key];
      const isUnpriced = metric === 'cost' && b.total <= 0 && b.pricedCount === 0;
      const toEntry = (m: (typeof b.models)[number]): DistModelEntry => ({
        name: m.name,
        vendor: b.key,
        tier: m.tier,
        version: m.version,
        color: m.color,
        value: m.value,
        globalPct: grandTotal > 0 ? (m.value / grandTotal) * 100 : 0,
        vendorPct: b.total > 0 ? (m.value / b.total) * 100 : 0,
        isUnpriced: m.isUnpriced,
      });

      const entries = b.models.map(toEntry);
      const ringModels = [...entries].sort(
        (x, y) => x.tier - y.tier || compareVersionDesc(x.version, y.version) || y.value - x.value
      );
      const listModels = [...entries].sort(
        (x, y) => y.value - x.value || x.tier - y.tier || compareVersionDesc(x.version, y.version)
      );

      return {
        key: b.key,
        label: meta.label,
        swatch: meta.swatch,
        value: b.total,
        pct: grandTotal > 0 ? (b.total / grandTotal) * 100 : 0,
        isUnpriced,
        ringModels,
        listModels,
      };
    })
    .sort((a, b) => {
      if (a.key === 'other' && b.key !== 'other') return 1;
      if (b.key === 'other' && a.key !== 'other') return -1;
      return b.value - a.value;
    });

  return { groups, grandTotal };
}

function renderDistCards(): void {
  const pairHost = document.getElementById('cli-pair');
  if (!pairHost || !state.data) return;

  const rData = getActiveRangeData();

  // Roll up models by base model family (collapsing effort tiers)
  const grouped = new Map<string, { name: string; total: number; costUsd: number; pricedSteps: number }>();
  for (const m of rData.byModel) {
    const name = normalizeBaseModel(m.id, m.label);
    const cur = grouped.get(name) || { name, total: 0, costUsd: 0, pricedSteps: 0 };
    cur.total += m.total;
    cur.costUsd += m.costUsd || 0;
    cur.pricedSteps += m.pricedSteps || 0;
    grouped.set(name, cur);
  }

  const allModels = [...grouped.values()];
  const colorMap = buildStableModelColorMap(state.data.ranges.all?.byModel || [], rData.byModel);

  const tokenData = buildVendorGroups(allModels, colorMap, 'token');
  const costData = buildVendorGroups(allModels, colorMap, 'cost');

  const tokenSpec: DistCardSpec = {
    id: 'dist-token-card',
    title: 'Token 分布',
    totalDisplay: fmtCompact(tokenData.grandTotal),
    vendors: tokenData.groups,
    formatVal: (val) => fmtCompact(val),
    formatCenter: (val) => fmtCompact(val),
  };

  const costSpec: DistCardSpec = {
    id: 'dist-cost-card',
    title: '费用分布',
    totalDisplay: fmtUsdDonut(costData.grandTotal),
    vendors: costData.groups,
    formatVal: (val, isUnpriced) => (isUnpriced ? '—' : fmtUsd(val)),
    formatCenter: (val, isUnpriced) => (isUnpriced ? '—' : fmtUsdDonut(val)),
  };

  pairHost.innerHTML = buildVendorDonutCardHtml(tokenSpec) + buildVendorDonutCardHtml(costSpec);
  bindVendorDonutPair([tokenSpec, costSpec]);
}

function renderBrandBucketTitle(name: string, brandClass: string, fiveHourRemainingPct: number | null): string {
  // Calibrate clip inset to actual glyph body (cap-height ~12% to baseline ~84%)
  let topInset = 0;
  let tip = `${name}`;
  if (fiveHourRemainingPct !== null && Number.isFinite(fiveHourRemainingPct)) {
    const pct = Math.max(0, Math.min(100, fiveHourRemainingPct));
    if (pct <= 0) topInset = 100;
    else if (pct >= 100) topInset = 0;
    else topInset = 12 + ((100 - pct) / 100) * 72;
    tip = `${name} · 5h 额度剩余 ${pct.toFixed(1)}%`;
  }
  return `
    <h3 class="card-title brand-bucket ${brandClass}" style="--water-top:${topInset.toFixed(2)}%" title="${esc(tip)}">
      <span class="brand-empty">${esc(name)}</span>
      <span class="brand-liquid" aria-hidden="true">${esc(name)}</span>
    </h3>`;
}

function updateCliCardFooters(): void {
  // Quota cards intentionally omit footer rows for maximum vertical density
}

function renderCliCards(): void {
  const quotaHost = document.getElementById('quota-grid');
  if (!quotaHost || !state.data) return;

  const { live } = state.data;

  const quotaOrder = (w: string): number => (w === 'monthly' ? 0 : w === 'weekly' ? 1 : w === '5h' ? 2 : 3);
  const quotaLabel = (w: string): string => (w === '5h' ? '5小时额度' : w === 'monthly' ? '月额度' : '周额度');
  const renderOrderedBuckets = (buckets: QuotaBucket[]): string =>
    [...buckets]
      .sort((a, b) => quotaOrder(a.window) - quotaOrder(b.window))
      .map((b) => renderQuotaRow(quotaLabel(b.window), b))
      .join('');

  // 1. Antigravity live quota card
  const geminiGroup = live.antigravity.groups.find((g) => /gemini/i.test(g.name)) || live.antigravity.groups[0];
  const agyBody =
    live.antigravity.status === 'ok' && geminiGroup
      ? renderOrderedBuckets(geminiGroup.buckets)
      : `<div class="sec-note">${esc(live.antigravity.status === 'loading' ? '正在拉取最新配额…' : live.antigravity.error || '暂无配额数据')}</div>`;

  // 2. ChatGPT (Codex) live quota card
  const codexBody =
    live.codex.status === 'ok' && live.codex.buckets.length
      ? renderOrderedBuckets(live.codex.buckets)
      : `<div class="sec-note">${esc(live.codex.status === 'loading' ? '正在拉取 Codex 配额…' : live.codex.error || '暂无配额数据')}</div>`;

  // 3. Claude live quota card
  const claudeLive = live.claude;
  const claudeBody =
    claudeLive?.status === 'ok' && claudeLive.buckets?.length
      ? renderOrderedBuckets(claudeLive.buckets)
      : `<div class="sec-note">${esc(claudeLive?.status === 'loading' ? '正在拉取 Claude 配额…' : claudeLive?.error || '暂无配额数据')}</div>`;

  // 4. Kimi live quota card (5h + Monthly)
  const kimiBody =
    live.kimi.quotaStatus === 'ok' && live.kimi.buckets?.length
      ? renderOrderedBuckets(live.kimi.buckets)
      : `<div class="sec-note">${esc(live.kimi.quotaStatus === 'loading' ? '正在拉取 Kimi 配额…' : live.kimi.error || '暂未拉取到配额')}</div>`;

  const agy5h =
    live.antigravity.status === 'ok'
      ? (geminiGroup?.buckets.find((b) => b.window === '5h')?.remainingPct ??
        live.antigravity.groups.flatMap((g) => g.buckets).find((b) => b.window === '5h')?.remainingPct ??
        null)
      : null;
  const codex5h =
    live.codex.status === 'ok' ? (live.codex.buckets.find((b) => b.window === '5h')?.remainingPct ?? null) : null;
  const claude5h =
    claudeLive?.status === 'ok' ? (claudeLive.buckets?.find((b) => b.window === '5h')?.remainingPct ?? null) : null;
  const kimi5h =
    live.kimi.quotaStatus === 'ok' ? (live.kimi.buckets?.find((b) => b.window === '5h')?.remainingPct ?? null) : null;

  quotaHost.innerHTML = `
    <article class="card">
      <div class="card-head">
        <div class="card-title-wrap">
          ${renderBrandBucketTitle('Antigravity', 'brand-agy', agy5h)}
          <span class="pill">PRO</span>
        </div>
        <span class="pill ${live.antigravity.refreshing ? '' : live.antigravity.status === 'ok' ? 'is-ok' : 'is-danger'}">
          ${live.antigravity.refreshing ? '更新中…' : live.antigravity.status === 'ok' ? '在线' : '失败'}
        </span>
      </div>
      <div class="quota-list">${agyBody}</div>
    </article>

    <article class="card">
      <div class="card-head">
        <div class="card-title-wrap">
          ${renderBrandBucketTitle('ChatGPT', 'brand-chatgpt', codex5h)}
          ${live.codex.planType ? `<span class="pill">${esc(live.codex.planType.toUpperCase())}</span>` : ''}
        </div>
        ${
          live.codex.refreshing
            ? `<span class="pill">更新中…</span>`
            : live.codex.resetCredits > 0
              ? `<span class="pill is-ok">${live.codex.resetCredits} 次重置券</span>`
              : `<span class="pill ${live.codex.status === 'ok' ? 'is-ok' : 'is-danger'}">${live.codex.status === 'ok' ? '在线' : '离线'}</span>`
        }
      </div>
      <div class="quota-list">${codexBody}</div>
    </article>

    <article class="card">
      <div class="card-head">
        <div class="card-title-wrap">
          ${renderBrandBucketTitle('Claude', 'brand-claude', claude5h)}
          ${claudeLive?.planType ? `<span class="pill">${esc(claudeLive.planType.toUpperCase())}</span>` : ''}
        </div>
        <span class="pill ${claudeLive?.refreshing ? '' : claudeLive?.status === 'ok' ? 'is-ok' : 'is-warn'}">
          ${claudeLive?.refreshing ? '更新中…' : claudeLive?.status === 'ok' ? '在线' : claudeLive?.status === 'expired' ? '需续期' : '离线'}
        </span>
      </div>
      <div class="quota-list">${claudeBody}</div>
    </article>

    <article class="card">
      <div class="card-head">
        <div class="card-title-wrap">
          ${renderBrandBucketTitle('Kimi', 'brand-kimi', kimi5h)}
          <span class="pill">PRO</span>
        </div>
        <span class="pill ${live.kimi.refreshing ? '' : live.kimi.quotaStatus === 'ok' ? 'is-ok' : 'is-warn'}">
          ${live.kimi.refreshing ? '更新中…' : live.kimi.quotaStatus === 'ok' ? '在线' : '仅本地'}
        </span>
      </div>
      <div class="quota-list">${kimiBody}</div>
    </article>
  `;
}

interface ChartItemData {
  key: string; // dateKey or hour string
  date?: string;
  label: string;
  total: number;
  tip: TooltipData;
}

let activeChartItems: ChartItemData[] = [];
let tooltipHideTimer: number | null = null;
let activeHoverEl: HTMLElement | null = null;

function getWeekdayZh(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3) return '';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const names = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return names[d.getDay()] || '';
}

function hideChartTooltip(): void {
  const tt = document.getElementById('chart-tooltip');
  if (tt) {
    tt.classList.remove('is-open');
    tt.setAttribute('aria-hidden', 'true');
  }
  if (activeHoverEl) {
    activeHoverEl.classList.remove('is-hovered');
    activeHoverEl = null;
  }
}

function scheduleHideTooltip(): void {
  if (tooltipHideTimer !== null) window.clearTimeout(tooltipHideTimer);
  tooltipHideTimer = window.setTimeout(hideChartTooltip, 110);
}

function cancelHideTooltip(): void {
  if (tooltipHideTimer !== null) {
    window.clearTimeout(tooltipHideTimer);
    tooltipHideTimer = null;
  }
}

function showRichTooltip(anchorEl: HTMLElement, item: TooltipData): void {
  const tt = document.getElementById('chart-tooltip');
  if (!tt) return;

  cancelHideTooltip();
  if (activeHoverEl && activeHoverEl !== anchorEl) {
    activeHoverEl.classList.remove('is-hovered');
  }
  activeHoverEl = anchorEl;
  anchorEl.classList.add('is-hovered');

  const nonZero = [...item.segs]
    .filter((s) => s.val > 0)
    .sort((a, b) => b.val - a.val);

  const rowsHtml = nonZero.length
    ? nonZero
        .map((s) => {
          const pct = item.total > 0 ? (s.val / item.total) * 100 : 0;
          return `
            <div class="tt-row">
              <span class="tt-name"><span class="swatch" style="background:${s.color}"></span>${esc(s.label)}</span>
              <span class="tt-val">${fmtCompact(s.val)}<span class="tt-pct">${pct.toFixed(1)}%</span></span>
            </div>`;
        })
        .join('')
    : `<div class="tt-row"><span class="tt-name">${esc(item.emptyText)}</span><span class="tt-val">0</span></div>`;

  const footRight =
    item.cacheHitRate !== null
      ? `缓存命中 ${item.cacheHitRate.toFixed(1)}%`
      : `精确 ${fmtExact(item.total)}`;

  tt.innerHTML = `
    <div class="tt-head">
      <span class="tt-date">${esc(item.title)}</span>
      <span class="tt-total">${fmtCompact(item.total)}</span>
    </div>
    <div class="tt-rows">${rowsHtml}</div>
    <div class="tt-foot">
      <span>${fmtExact(item.steps)} 次调用</span>
      <span>${esc(footRight)}</span>
    </div>
  `;

  tt.setAttribute('aria-hidden', 'false');
  tt.classList.add('is-open');

  // Position cleanly above the hovered element (or below if near top) and clamp inside viewport
  const rect = anchorEl.getBoundingClientRect();
  const ttRect = tt.getBoundingClientRect();
  const margin = 10;
  let left = rect.left + rect.width / 2 - ttRect.width / 2;
  left = Math.max(margin, Math.min(window.innerWidth - ttRect.width - margin, left));

  let top = rect.top - ttRect.height - 10;
  if (top < margin) {
    top = rect.bottom + 10;
  }
  if (top + ttRect.height > window.innerHeight - margin) {
    top = Math.max(margin, window.innerHeight - ttRect.height - margin);
  }

  tt.style.left = `${Math.round(left)}px`;
  tt.style.top = `${Math.round(top)}px`;
}

function makeEmptyDayRow(dateKey: string): DayRow {
  return {
    date: dateKey,
    steps: 0,
    total: 0,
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
}

function renderChart(): void {
  const host = document.getElementById('daily-chart');
  const legend = document.getElementById('chart-legend');
  const titleEl = document.getElementById('chart-title');
  const subEl = document.getElementById('chart-sub');
  const modeToggle = document.getElementById('chart-mode-toggle');
  if (!host || !legend || !state.data) return;

  hideChartTooltip();

  const pf = state.platform;
  if (pf === 'all') {
    legend.innerHTML = `
      <span class="legend-item"><span class="swatch" style="background:var(--p-agy)"></span>Antigravity</span>
      <span class="legend-item"><span class="swatch" style="background:var(--p-codex)"></span>Codex</span>
      <span class="legend-item"><span class="swatch" style="background:var(--p-claude)"></span>Claude</span>
      <span class="legend-item"><span class="swatch" style="background:var(--p-kimi)"></span>Kimi</span>
    `;
  } else if (pf === 'codex') {
    legend.innerHTML = `<span class="legend-item"><span class="swatch" style="background:var(--p-codex)"></span>Codex 总 Token</span>`;
  } else {
    legend.innerHTML = `
      <span class="legend-item"><span class="swatch" style="background:var(--seg-cache)"></span>缓存读取</span>
      <span class="legend-item"><span class="swatch" style="background:var(--seg-input)"></span>新增输入</span>
      <span class="legend-item"><span class="swatch" style="background:var(--seg-output)"></span>输出</span>
    `;
  }

  const singleDay = getActiveSingleDay();
  const bounds = getSelectedDateBounds();
  if (modeToggle) {
    modeToggle.hidden = !singleDay;
    if (singleDay) {
      syncSegmented('chartMode', state.chartDayMode);
    }
  }

  const isHourlyMode = Boolean(singleDay && state.chartDayMode === 'hourly');

  if (isHourlyMode && singleDay) {
    const dayDetail = state.data.byDate?.[singleDay];
    const hourMap = new Map<number, HourlyEntry>();
    for (const h of dayDetail?.byHour || []) {
      hourMap.set(h.h, h);
    }

    const series: ChartItemData[] = [];
    let peakHour = -1;
    let peakVal = 0;
    let activeHours = 0;

    for (let hr = 0; hr < 24; hr++) {
      const hStr = String(hr).padStart(2, '0');
      const nextStr = String((hr + 1) % 24).padStart(2, '0');
      const rangeTitle = `${singleDay} ${hStr}:00–${hr === 23 ? '24:00' : `${nextStr}:00`}`;
      const hb = hourMap.get(hr);

      let total = 0;
      let steps = 0;
      let cacheHitRate: number | null = null;
      let segs: { label: string; color: string; val: number }[] = [];

      if (hb) {
        if (pf === 'all') {
          total = hb.t;
          steps = hb.s;
          const inTot = hb.i + hb.r;
          cacheHitRate = inTot > 0 ? Math.round((hb.r / inTot) * 1000) / 10 : null;
          segs = [
            { label: 'Kimi', color: 'var(--p-kimi)', val: hb.p.kimi?.[3] || 0 },
            { label: 'Claude', color: 'var(--p-claude)', val: hb.p.claude?.[3] || 0 },
            { label: 'Codex', color: 'var(--p-codex)', val: hb.p.codex?.[3] || 0 },
            { label: 'Antigravity', color: 'var(--p-agy)', val: hb.p.antigravity?.[3] || 0 },
          ];
        } else {
          const hp = hb.p[pf];
          if (hp) {
            const [inp, cache, out, tot, st] = hp;
            total = tot;
            steps = st;
            if (pf === 'codex') {
              segs = [{ label: 'Codex', color: 'var(--p-codex)', val: tot }];
            } else {
              const inTot = inp + cache;
              cacheHitRate = inTot > 0 ? Math.round((cache / inTot) * 1000) / 10 : null;
              segs = [
                { label: '输出', color: 'var(--seg-output)', val: out },
                { label: '新增输入', color: 'var(--seg-input)', val: inp },
                { label: '缓存读取', color: 'var(--seg-cache)', val: cache },
              ];
            }
          }
        }
      }

      if (total > 0) {
        activeHours += 1;
        if (total > peakVal) {
          peakVal = total;
          peakHour = hr;
        }
      }

      series.push({
        key: `${singleDay}-${hStr}`,
        label: hStr,
        total,
        tip: {
          title: rangeTitle,
          total,
          steps,
          cacheHitRate,
          emptyText: '该时段无消耗记录',
          segs,
        },
      });
    }

    if (titleEl) {
      const dayTag = singleDay === state.data.todayKey ? `今日 (${formatDateShort(singleDay)})` : formatDateShort(singleDay);
      titleEl.textContent = `${dayTag} 24 小时分时段消耗`;
    }
    if (subEl) {
      if (activeHours > 0 && peakHour >= 0) {
        const pH = String(peakHour).padStart(2, '0');
        const pNext = String(peakHour + 1).padStart(2, '0');
        subEl.textContent = `峰值 ${pH}:00–${pNext}:00 (${fmtCompact(peakVal)}) · 活跃 ${activeHours} 个时段`;
      } else {
        subEl.textContent = '当日暂无分时段消耗记录';
      }
    }

    activeChartItems = series;
    const maxTotal = Math.max(...series.map((s) => s.total), 1);

    host.innerHTML = `<div class="chart-bars is-hourly">${series
      .map((item, idx) => {
        const hPct = item.total > 0 ? Math.max((item.total / maxTotal) * 100, 3.5) : 0;
        const segsHtml = item.tip.segs
          .filter((s) => s.val > 0)
          .map((s) => {
            const pct = (s.val / item.total) * 100;
            return `<div style="height:${pct.toFixed(1)}%;background:${s.color}"></div>`;
          })
          .join('');
        const cls = ['c-col', 'is-hourly-col', item.total === 0 ? 'is-empty-hour' : ''].filter(Boolean).join(' ');
        return `
          <button type="button" class="${cls}" data-chart-idx="${idx}" aria-describedby="chart-tooltip">
            <div class="c-val">${item.total > 0 ? fmtCompact1(item.total) : ''}</div>
            <div class="c-track">
              <div class="c-stack" style="height:${hPct.toFixed(1)}%">${segsHtml}</div>
            </div>
            <div class="c-date">${esc(item.label)}</div>
          </button>`;
      })
      .join('')}</div>`;

    host.querySelectorAll<HTMLElement>('[data-chart-idx]').forEach((el) => {
      const idx = Number(el.dataset.chartIdx);
      const item = activeChartItems[idx];
      if (!item) return;
      el.addEventListener('pointerenter', () => showRichTooltip(el, item.tip));
      el.addEventListener('pointerleave', () => scheduleHideTooltip());
      el.addEventListener('focus', () => showRichTooltip(el, item.tip));
      el.addEventListener('blur', () => scheduleHideTooltip());
    });
    return;
  }

  // Multi-day bar chart mode
  const allDays = state.data.byDay;
  const byDayMap = new Map<string, DayRow>();
  for (const d of allDays) byDayMap.set(d.date, d);

  let days: DayRow[] = [];
  if (bounds && !bounds.isSingle) {
    if (bounds.dayCount <= 31) {
      days = enumerateDateKeys(bounds.start, bounds.end, 31).map((dk) => byDayMap.get(dk) || makeEmptyDayRow(dk));
    } else {
      days = allDays.filter((d) => d.date >= bounds.start && d.date <= bounds.end).slice(-31);
    }
  } else if (singleDay) {
    days = allDays.slice(-14);
    if (allDays.length > 14 && !days.some((d) => d.date === singleDay)) {
      const selIdx = allDays.findIndex((d) => d.date === singleDay);
      if (selIdx >= 0) {
        const start = Math.max(0, Math.min(allDays.length - 14, selIdx - 7));
        days = allDays.slice(start, start + 14);
      }
    }
  } else if (state.range === '7d') {
    const start7 = shiftDateKey(state.data.todayKey, -6);
    days = enumerateDateKeys(start7, state.data.todayKey, 7).map((dk) => byDayMap.get(dk) || makeEmptyDayRow(dk));
  } else if (state.range === '30d') {
    const start30 = shiftDateKey(state.data.todayKey, -29);
    days = allDays.filter((d) => d.date >= start30 && d.date <= state.data!.todayKey);
    if (!days.length) days = allDays.slice(-14);
  } else {
    days = allDays.slice(-14);
  }

  if (!days.length) {
    activeChartItems = [];
    if (titleEl) titleEl.textContent = '按日消耗趋势';
    if (subEl) subEl.textContent = '';
    host.innerHTML = '<div class="empty-cell">当前范围内暂无按日消耗数据</div>';
    return;
  }

  const series: ChartItemData[] = days.map((d) => {
    const tip = buildDayTooltipData(d.date, d, pf);
    return {
      key: d.date,
      date: d.date,
      label: d.date.slice(5),
      total: tip.total,
      tip,
    };
  });

  const sumTotal = series.reduce((acc, s) => acc + s.total, 0);
  if (titleEl) {
    if (bounds && !bounds.isSingle) {
      titleEl.textContent = `区间 ${formatDateShort(bounds.start)} ~ ${formatDateShort(bounds.end)} 按日消耗`;
    } else if (singleDay) {
      titleEl.textContent = '近 14 个活跃日趋势';
    } else if (state.range === '7d') {
      titleEl.textContent = '近 7 天按日消耗';
    } else if (state.range === '30d') {
      titleEl.textContent = '近 30 天按日消耗';
    } else {
      titleEl.textContent = '近 14 个活跃日消耗';
    }
  }
  if (subEl) {
    if (bounds && !bounds.isSingle) {
      subEl.textContent = `共 ${bounds.dayCount} 天 · 合计 ${fmtCompact(sumTotal)}`;
    } else {
      subEl.textContent = '';
    }
  }

  activeChartItems = series;
  const maxTotal = Math.max(...series.map((s) => s.total), 1);
  const isDense = series.length > 16;

  host.innerHTML = `<div class="chart-bars${isDense ? ' is-dense' : ''}">${series
    .map((item, idx) => {
      const hPct = item.total > 0 ? Math.max((item.total / maxTotal) * 100, 3) : 0;
      const segsHtml = item.tip.segs
        .filter((s) => s.val > 0)
        .map((s) => {
          const pct = (s.val / item.total) * 100;
          return `<div style="height:${pct.toFixed(1)}%;background:${s.color}"></div>`;
        })
        .join('');
      const isSel = Boolean(
        item.date &&
          (bounds
            ? item.date >= bounds.start && item.date <= bounds.end
            : singleDay === item.date)
      );
      return `
        <button type="button" class="c-col${isSel ? ' is-selected' : ''}" data-chart-idx="${idx}" aria-pressed="${isSel}" aria-describedby="chart-tooltip">
          <div class="c-val">${item.total > 0 ? (isDense ? fmtCompact1(item.total) : fmtCompact(item.total)) : '0'}</div>
          <div class="c-track">
            <div class="c-stack" style="height:${hPct.toFixed(1)}%">${segsHtml}</div>
          </div>
          <div class="c-date">${esc(item.label)}</div>
        </button>`;
    })
    .join('')}</div>`;

  host.querySelectorAll<HTMLElement>('[data-chart-idx]').forEach((el) => {
    const idx = Number(el.dataset.chartIdx);
    const item = activeChartItems[idx];
    if (!item) return;
    el.addEventListener('pointerenter', () => showRichTooltip(el, item.tip));
    el.addEventListener('pointerleave', () => scheduleHideTooltip());
    el.addEventListener('focus', () => showRichTooltip(el, item.tip));
    el.addEventListener('blur', () => scheduleHideTooltip());
    el.addEventListener('click', () => {
      if (item.date) toggleSingleDay(item.date);
    });
  });
}

function renderTables(): void {
  if (!state.data) return;
  const pf = state.platform;
  const rData = getActiveRangeData();
  const bounds = getSelectedDateBounds();
  const dateDesc = bounds
    ? bounds.isSingle
      ? `日期 ${bounds.start}`
      : `区间 ${bounds.start} ~ ${bounds.end}`
    : null;

  const hint = document.getElementById('table-hint');
  if (hint) {
    if (dateDesc) {
      hint.textContent = pf === 'all' ? `${dateDesc} · 全部平台` : `${dateDesc} · 仅筛选 ${PLATFORM_NAMES[pf]}`;
    } else {
      hint.textContent = pf === 'all' ? '' : `仅筛选 ${PLATFORM_NAMES[pf]}`;
    }
  }

  // Models table
  const mBody = document.getElementById('models-tbody');
  if (mBody) {
    const rows = rData.byModel.filter((m) => pf === 'all' || m.platform === pf);
    if (!rows.length) {
      mBody.innerHTML = `<tr><td colspan="7" class="empty-cell">${dateDesc ? `${esc(dateDesc)} 暂无模型消耗记录` : '当前筛选范围内暂无模型记录'}</td></tr>`;
    } else {
      mBody.innerHTML = rows
        .map(
          (m) => `
          <tr>
            <td><span class="tag ${m.platform}">${esc(PLATFORM_NAMES[m.platform])}</span></td>
            <th scope="row">${esc(m.label)}</th>
            <td class="num">${fmtExact(m.steps)}</td>
            <td class="num">${m.hasBreakdown ? fmtCompact(m.input) : '—'}</td>
            <td class="num">${m.hasBreakdown ? fmtCompact(m.cacheRead) : '—'}</td>
            <td class="num">${m.hasBreakdown ? fmtCompact(m.output) : '—'}</td>
            <td class="num strong" title="${fmtExact(m.total)}">${fmtCompact(m.total)}<span class="muted">${m.sharePct.toFixed(1)}%</span></td>
          </tr>`
        )
        .join('');
    }
  }

  // Conversations table
  const cBody = document.getElementById('convs-tbody');
  if (cBody) {
    const rows = state.data.conversations.filter((c) => {
      if (pf !== 'all' && c.platform !== pf) return false;
      if (bounds) {
        if (Array.isArray(c.activeDays)) {
          return c.activeDays.some((dk) => dk >= bounds.start && dk <= bounds.end);
        }
        const dayPrefix = (c.lastActive || '').slice(0, 10);
        return Boolean(dayPrefix && dayPrefix >= bounds.start && dayPrefix <= bounds.end);
      }
      return state.range === 'all' || c.ranges.includes(state.range);
    });
    if (!rows.length) {
      cBody.innerHTML = `<tr><td colspan="5" class="empty-cell">${dateDesc ? `${esc(dateDesc)} 暂无活跃会话记录` : '当前筛选范围内暂无会话记录'}</td></tr>`;
    } else {
      cBody.innerHTML = rows
        .map(
          (c) => `
          <tr>
            <td><span class="tag ${c.platform}">${esc(PLATFORM_NAMES[c.platform])}</span></td>
            <th scope="row">
              <div class="title-cell"><span class="title-text" title="${esc(c.title)}">${esc(c.title)}</span></div>
              <div class="sub-meta">${esc(c.primaryModel)} · ${esc(fmtDateTime(c.lastActive))}</div>
            </th>
            <td class="num">${fmtExact(c.steps)}</td>
            <td class="num">${c.cacheHitRate !== null ? `${c.cacheHitRate.toFixed(1)}%` : '—'}</td>
            <td class="num strong" title="${fmtExact(c.total)}">${fmtCompact(c.total)}</td>
          </tr>`
        )
        .join('');
    }
  }

  // Days table
  const dBody = document.getElementById('days-tbody');
  if (dBody) {
    const rows = [...state.data.byDay].reverse();
    if (!rows.length) {
      dBody.innerHTML = '<tr><td colspan="6" class="empty-cell">暂无按日记录</td></tr>';
    } else {
      dBody.innerHTML = rows
        .map((d) => {
          const isSel = bounds
            ? d.date >= bounds.start && d.date <= bounds.end
            : state.range === 'today' && d.date === state.data!.todayKey;
          return `
          <tr class="day-row${isSel ? ' is-selected' : ''}" data-day-row="${esc(d.date)}" title="点击查看 ${esc(d.date)} 当日 24 小时明细">
            <th scope="row">${esc(d.date)}</th>
            <td class="num">${d.antigravity ? fmtCompact(d.antigravity) : '—'}</td>
            <td class="num">${d.codex ? fmtCompact(d.codex) : '—'}</td>
            <td class="num">${d.claude ? fmtCompact(d.claude) : '—'}</td>
            <td class="num">${d.kimi ? fmtCompact(d.kimi) : '—'}</td>
            <td class="num strong" title="${fmtExact(d.total)}">${fmtCompact(d.total)}</td>
          </tr>`;
        })
        .join('');
      dBody.querySelectorAll<HTMLElement>('[data-day-row]').forEach((tr) => {
        tr.addEventListener('click', () => {
          const dKey = tr.dataset.dayRow || '';
          if (!dKey) return;
          toggleSingleDay(dKey);
        });
      });
    }
  }
}

function renderAll(): void {
  syncDatePickerUi();
  renderStatus();
  renderKpis();
  renderHeatmap();
  renderCliCards();
  renderDistCards();
  renderChart();
  renderTables();
}

function syncSegmented(attr: string, activeVal: string): void {
  const kebab = attr.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  document.querySelectorAll<HTMLButtonElement>(`[data-${kebab}]`).forEach((btn) => {
    const active = btn.dataset[attr] === activeVal;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function selectTab(next: TabKey): void {
  state.tab = next;
  document.querySelectorAll<HTMLButtonElement>('[role="tab"]').forEach((tab) => {
    const isSel = tab.dataset.tab === next;
    tab.setAttribute('aria-selected', String(isSel));
    tab.tabIndex = isSel ? 0 : -1;
  });
  document.querySelectorAll<HTMLElement>('[role="tabpanel"]').forEach((panel) => {
    panel.hidden = panel.dataset.panel !== next;
  });
}

function setupAutoRefresh(): void {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
  if (state.autoMode === '60s') {
    pollTimer = window.setInterval(() => void refreshLive('timer'), 60_000);
  }
}

function bindEvents(): void {
  document.getElementById('refresh-btn')?.addEventListener('click', () => void refreshLive('manual'));

  const bindKpiToggle = (elId: string, kind: 'token' | 'cost') => {
    const el = document.getElementById(elId);
    if (!el) return;
    el.addEventListener('click', () => toggleKpiCardScope(kind));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleKpiCardScope(kind);
      }
    });
  };
  bindKpiToggle('kpi-total-card', 'token');
  bindKpiToggle('kpi-cost-card', 'cost');

  document.querySelector('.heatmap-card')?.addEventListener('click', () => {
    if (state.data) cycleHeatmapMode();
  });

  const autoSel = document.getElementById('auto-refresh') as HTMLSelectElement | null;
  autoSel?.addEventListener('change', () => {
    state.autoMode = autoSel.value as typeof state.autoMode;
    setupAutoRefresh();
  });

  document.getElementById('date-trigger')?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleDatePopover();
  });

  document.getElementById('date-clear')?.addEventListener('click', (e) => {
    e.stopPropagation();
    selectDateRange(null, null);
  });

  document.addEventListener('pointerdown', (e) => {
    if (!calState.open) return;
    const target = e.target as Node | null;
    const wrap = document.getElementById('date-wrap');
    const pop = document.getElementById('date-popover');
    if (target && (wrap?.contains(target) || pop?.contains(target))) return;
    closeDatePopover();
  });

  window.addEventListener('resize', () => {
    if (calState.open) positionDatePopover();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-range]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.dateStart = null;
      state.dateEnd = null;
      state.kpiTokenScope = null;
      state.kpiCostScope = null;
      state.range = (btn.dataset.range as RangeKey) || 'all';
      if (state.range === 'today') {
        state.chartDayMode = 'hourly';
      }
      closeDatePopover();
      syncDatePickerUi();
      if (state.data) {
        renderKpis();
        renderHeatmap();
        updateCliCardFooters();
        renderDistCards();
        renderChart();
        renderTables();
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-chart-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.chartDayMode = (btn.dataset.chartMode as 'hourly' | 'daily') || 'hourly';
      syncSegmented('chartMode', state.chartDayMode);
      if (state.data) {
        renderChart();
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-platform]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.platform = (btn.dataset.platform as PlatformFilter) || 'all';
      syncSegmented('platform', state.platform);
      if (state.data) {
        renderHeatmap();
        renderChart();
        renderTables();
      }
    });
  });

  const tabList = document.querySelector<HTMLElement>('[role="tablist"]');
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => selectTab((tab.dataset.tab as TabKey) || 'models'));
  });
  tabList?.addEventListener('keydown', (e) => {
    const idx = tabs.findIndex((t) => t === document.activeElement);
    if (idx === -1) return;
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    tabs[next].focus();
    selectTab((tabs[next].dataset.tab as TabKey) || 'models');
  });

  // Detect leaving/returning to a kept-alive sidebar plugin view:
  // reset ephemeral KPI card overrides on exit, and auto-refresh on return after >= 3 min
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      resetEphemeralKpiScopes();
    } else if (document.visibilityState === 'visible') {
      maybeAutoRefresh();
    }
  });
  window.addEventListener('pagehide', () => resetEphemeralKpiScopes());
  window.addEventListener('focus', () => maybeAutoRefresh());
  window.addEventListener('pageshow', () => maybeAutoRefresh());
  document.documentElement.addEventListener('pointerenter', () => maybeAutoRefresh());

  const shellEl = document.querySelector<HTMLElement>('.shell');
  if (shellEl && typeof IntersectionObserver !== 'undefined') {
    let wasVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        const isNowVisible = entries.some((e) => e.isIntersecting);
        if (!isNowVisible && wasVisible) {
          resetEphemeralKpiScopes();
        } else if (isNowVisible && !wasVisible) {
          maybeAutoRefresh();
        }
        wasVisible = isNowVisible;
      },
      { threshold: 0.01 }
    );
    io.observe(shellEl);
  }
  if (shellEl && typeof ResizeObserver !== 'undefined') {
    let hadSize = shellEl.getBoundingClientRect().width > 0;
    const ro = new ResizeObserver((entries) => {
      const hasSize = entries.some((e) => e.contentRect.width > 0 && e.contentRect.height > 0);
      if (!hasSize && hadSize) {
        resetEphemeralKpiScopes();
      } else if (hasSize && !hadSize) {
        maybeAutoRefresh();
      }
      hadSize = hasSize;
    });
    ro.observe(shellEl);
  }

  // Tooltip hoverable & dismissible via Escape / scroll (WCAG 1.4.13)
  const chartTooltip = document.getElementById('chart-tooltip');
  chartTooltip?.addEventListener('pointerenter', cancelHideTooltip);
  chartTooltip?.addEventListener('pointerleave', scheduleHideTooltip);
  window.addEventListener(
    'scroll',
    () => {
      hideChartTooltip();
      if (calState.open) positionDatePopover();
    },
    true
  );
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hideChartTooltip();
      closeDatePopover();
    }
  });
}

// Surface any unexpected error immediately instead of freezing silently
window.addEventListener('error', (ev) => {
  setStatus('error', `前端异常：${ev.message}`);
});
window.addEventListener('unhandledrejection', (ev) => {
  setStatus('error', `请求异常：${String(ev.reason)}`);
});

// Register MCP App handlers BEFORE connect()
app.ontoolinput = (input) => {
  state.receivedToolInput = true;
  state.kpiTokenScope = null;
  state.kpiCostScope = null;
  const args = (input as { arguments?: { range?: RangeKey } })?.arguments;
  if (args?.range && ['all', 'today', '7d', '30d'].includes(args.range)) {
    state.range = args.range;
    syncSegmented('range', state.range);
  }
  setLoading(true);
};

app.ontoolresult = (result) => {
  const payload = (result as { structuredContent?: DashboardPayload })?.structuredContent;
  if (payload) {
    state.data = payload;
    if (!state.dateStart) {
      state.range = payload.initialRange || state.range;
    }
    const parsedFetchedAt = Date.parse(payload.fetchedAt || '');
    state.lastFetchAt = !payload.isStale && Number.isFinite(parsedFetchedAt) ? parsedFetchedAt : Date.now();
    state.receivedInitial = true;
    state.error = null;
    setLoading(false);
    renderAll();
    // Stale-While-Revalidate: immediately displayed last snapshot (<10ms), now quietly update in background
    if (payload.isStale || payload.stillPending) {
      void refreshLive('swr');
    }
  }
};

app.ontoolcancelled = () => {
  setLoading(false);
  if (!state.data) {
    setStatus('warn', '首次拉取已中断，请点击右上角刷新');
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function init(): Promise<void> {
  setStatus('loading', '正在连接 Antigravity 宿主…');
  bindEvents();
  setupAutoRefresh();
  try {
    await app.connect();
    const ctx = app.getHostContext();
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    if (!state.receivedInitial) {
      setStatus('loading', '已连接，正在并行拉取各 CLI 最新数据…');
    }
    window.setTimeout(() => {
      if (!state.receivedInitial && !state.receivedToolInput) {
        void refreshLive('init');
      }
    }, 1200);
  } catch (err) {
    setStatus('error', `宿主握手失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

void init();
