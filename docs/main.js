/* Token Maxxing — 6-Slide Interactive Showcase Runtime
 * 100% vector DOM/SVG visualizations with synthetic seeded demo data (no network, no PII).
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var deskSnapMq = window.matchMedia ? window.matchMedia('(min-width: 960px) and (min-height: 700px)') : null;
  function reduceMotion() { return Boolean(reduceMq && reduceMq.matches); }
  function isSnapDesktop() { return Boolean(deskSnapMq && deskSnapMq.matches && !reduceMotion()); }

  /* ------------------------------------------------------------------ */
  /* i18n (EN / 中文)                                                    */
  /* ------------------------------------------------------------------ */
  var I18N = {
    en: {
      'meta.title': 'Token Maxxing — Live AI CLI quotas, tokens & cost in one local dashboard',
      'nav.quotas': 'Quotas',
      'nav.heatmap': 'Heatmap',
      'nav.dist': 'Distribution',
      'nav.platforms': 'Platforms',
      'nav.install': 'Install',
      'nav.theme': 'Toggle color theme',
      'nav.lang': 'Switch language',
      'rail.0': 'Overview',
      'rail.1': 'Quotas',
      'rail.2': 'Heatmap',
      'rail.3': 'Distribution',
      'rail.4': 'Platforms',
      'rail.5': 'Install',

      'hero.eyebrow': 'Antigravity MCP App · Open source',
      'hero.title': 'Every AI CLI quota, token and dollar.<br><span class="hl">One local glance.</span>',
      'hero.pitch': 'Live 5-hour, weekly and monthly quotas for Antigravity, Codex, Claude Code and Kimi, read with zero-token probes — your logs never leave the machine.',
      'hero.ctaInstall': 'Install in 30 seconds',
      'hero.ctaGithub': 'View on GitHub',
      'hero.meta': 'MIT · Node 20+ · No account, no telemetry · Synthetic demo data',
      'hero.scroll': 'Scroll to explore',
      'stage.hint': 'Live overview · sample data',
      'stage.tipKpi': 'Click a KPI card to flip',
      'stage.tipJump': 'Click any panel to explore',
      'ov.heat': 'ACTIVITY · 26 WEEKS',
      'ov.quotas': '5H LIVE QUOTAS',
      'ov.vendors': 'VENDOR SHARE · TOKEN & COST',
      'ov.open': 'Explore ›',

      's1.kicker': '01 · Live quotas',
      's1.title': 'CLI names fill like liquid buckets.',
      's1.sub': 'Each brand wordmark fills bottom-up with its remaining 5-hour quota, paired with weekly or monthly windows and live reset countdowns.',
      's1.scenarioAria': 'Quota usage scenario',
      's1.fresh': 'Fresh cycle',
      's1.mid': 'Mid-session',
      's1.heavy': 'Heavy sprint',
      's1.note': 'Zero-token probes read existing local CLI auth. Click any card to replay its liquid fill, or switch scenarios above.',

      's2.kicker': '02 · Activity',
      's2.title': 'Three zoom levels. Down to the hour.',
      's2.sub': 'Click blank space to cycle Day, Week and Month. Click any active cell to inspect its stacked bar breakdown below.',
      's2.modeAria': 'Heatmap zoom level',
      's2.less': 'Less',
      's2.more': 'More',
      's2.hourly': 'Hourly',
      's2.daily': 'Daily',
      's2.peak': 'Peak',
      's2.activeHours': 'active hours',
      's2.daysLabel': 'days',
      's2.totalLabel': 'total',
      's2.hourlyTitle': '24-hour breakdown',
      's2.dailyTitle': 'Daily trend',
      's2.periodTitle': 'Breakdown',
      's2.todayTag': 'Today',

      's3.kicker': '03 · Distribution',
      's3.title': 'Tokens & cost, clustered by vendor.',
      's3.sub': 'Hover any arc, row or vendor pill to isolate it across both rings and drill into individual models in place. Centers stay strictly numeric.',
      's3.vendorAria': 'Filter vendor highlight',
      's3.all': 'All',
      's3.note': 'Cost figures are API-equivalent estimates computed from public per-model pricing across all tracked local logs.',

      's4.kicker': '04 · Privacy & platforms',
      's4.title': 'Four CLIs. Nothing leaves your machine.',
      's4.p1.t': '0-Token Probes',
      's4.p1.b': 'Quotas come from the same read-only usage endpoints your CLIs already call. Zero inference requests, zero billing impact.',
      's4.p2.t': 'Local Session Logs',
      's4.p2.b': 'History is parsed directly from disk in read-only mode. Credentials stay in place and are never copied or transmitted.',
      's4.p3.t': 'Zero Cloud / Telemetry',
      's4.p3.b': 'Runs strictly over local MCP stdio. No accounts, no analytics, no prompts or session titles ever leave localhost.',

      'plat.col.cli': 'CLI',
      'plat.col.quota': 'Live quota',
      'plat.col.windows': 'Windows',
      'plat.col.usage': 'Token & cost history',
      'plat.agy.src': 'Built-in usage probe',
      'plat.codex.src': 'Read-only quota endpoint',
      'plat.claude.src': 'Read-only OAuth usage endpoint',
      'plat.kimi.src': 'Read-only coding usage endpoint',
      'plat.w5h': '5h',
      'plat.wweek': 'Weekly',
      'plat.wmonth': 'Monthly',
      'plat.local': 'Local session logs',
      'plat.note': 'DeepSeek and other models invoked through these CLIs appear in the vendor donuts automatically.',

      'inst.kicker': '05 · Quick install',
      'inst.title': 'Up and running in 30 seconds.',
      'inst.body': 'Clone into your Antigravity plugins folder, install, build. Then enable Token Maxxing in Settings → Plugins and ask for your dashboard.',
      'inst.s1': 'Clone & build',
      'inst.s2': 'Enable the plugin in Antigravity',
      'inst.s3': 'Ask: “Open Token Maxxing”',
      'inst.copy': 'Copy',
      'inst.copied': 'Copied',
      'inst.req': 'Requires Node.js 20+ (22+ recommended) and at least one supported CLI signed in.',

      'foot.tag': 'Local-first AI CLI usage dashboard.',
      'foot.license': 'MIT License',
      'foot.source': 'Source',
      'foot.security': 'Security',
      'foot.issues': 'Issues',
      'foot.disclaimer': 'Not affiliated with Google, OpenAI, Anthropic, Moonshot AI or DeepSeek. Demo figures on this page are synthetic.',

      's.tokAll': 'All-time tokens',
      's.tokToday': 'Today’s tokens',
      's.costAll': 'All-time cost',
      's.costToday': 'Today’s cost',
      's.avg': 'Avg per call',
      's.flipHintAll': 'Click to see today',
      's.flipHintToday': 'Click to see all-time',
      's.heatDay': 'Day',
      's.heatWeek': 'Week',
      's.heatMonth': 'Month',
      's.heatAria': 'Token heatmap. Click blank space to cycle Day, Week and Month.',
      's.hmRangeDay': 'TOKEN HEATMAP · 35 WEEKS · DAY VIEW',
      's.hmRangeWeek': 'TOKEN HEATMAP · 35 WEEKS · WEEK VIEW',
      's.hmRangeMonth': 'TOKEN HEATMAP · 9 MONTHS · MONTH VIEW',
      's.tokDist': 'Token share',
      's.costDist': 'Cost share',
      's.tokUnit': 'Tokens',
      's.costUnit': 'API-equiv USD',
      's.back': 'Back to vendors',
      's.live': 'Live',
      's.low': 'Low',
      's.left': 'left',
      's.q5h': '5-hour',
      's.qweek': 'Weekly',
      's.qmonth': 'Monthly',
      's.calls': 'calls',
      's.noData': 'No usage',
      's.fill': '5h remaining'
    },
    zh: {
      'meta.title': 'Token Maxxing — 一眼看清所有 AI CLI 的额度、Token 与费用',
      'nav.quotas': '额度',
      'nav.heatmap': '热力图',
      'nav.dist': '分布',
      'nav.platforms': '平台',
      'nav.install': '安装',
      'nav.theme': '切换明暗主题',
      'nav.lang': '切换语言',
      'rail.0': '总览',
      'rail.1': '额度',
      'rail.2': '热力图',
      'rail.3': '分布',
      'rail.4': '平台',
      'rail.5': '安装',

      'hero.eyebrow': 'Antigravity MCP App · 开源',
      'hero.title': '所有 AI CLI 的额度、Token 与费用，<br><span class="hl">本地一屏看清。</span>',
      'hero.pitch': '以 0 Token 探针实时读取 Antigravity、Codex、Claude Code 与 Kimi 的 5 小时、周、月额度——日志与凭据始终留在本机。',
      'hero.ctaInstall': '30 秒安装',
      'hero.ctaGithub': '在 GitHub 查看',
      'hero.meta': 'MIT · Node 20+ · 无需账号，无遥测 · 示例演示数据',
      'hero.scroll': '向下滑动探索',
      'stage.hint': '实时交互总览 · 示例数据',
      'stage.tipKpi': '点击数字卡片翻转',
      'stage.tipJump': '点击任一模块直达详情',
      'ov.heat': '活跃度 · 近 26 周',
      'ov.quotas': '5 小时实时额度',
      'ov.vendors': '厂商分布 · TOKEN 与费用',
      'ov.open': '展开 ›',

      's1.kicker': '01 · 实时额度',
      's1.title': '每个 CLI 名字就是一只液面水桶。',
      's1.sub': '品牌字标按 5 小时剩余额度自下而上液面填充，下方呈现周/月额度与精确刷新倒计时。',
      's1.scenarioAria': '额度场景切换',
      's1.fresh': '刚重置',
      's1.mid': '日常开发',
      's1.heavy': '高强度冲刺',
      's1.note': '0 Token 探针原地读取本地 CLI 登录态。点击任意卡片重播液面填充，或在上方切换场景体验。',

      's2.kicker': '02 · 活跃度',
      's2.title': '三档缩放，精细到每一小时。',
      's2.sub': '点击空白处循环切换日 / 周 / 月；点击任意有数据的格子，下方堆叠柱状图实时联动刷新。',
      's2.modeAria': '热力图缩放级别',
      's2.less': '少',
      's2.more': '多',
      's2.hourly': '分时段',
      's2.daily': '按日趋势',
      's2.peak': '峰值',
      's2.activeHours': '个活跃时段',
      's2.daysLabel': '天',
      's2.totalLabel': '合计',
      's2.hourlyTitle': '24 小时分时段消耗',
      's2.dailyTitle': '近期按日趋势',
      's2.periodTitle': '区间明细',
      's2.todayTag': '今日',

      's3.kicker': '03 · 分布',
      's3.title': '按厂商聚类的 Token 与费用。',
      's3.sub': '悬停任意扇区、厂商行或上方按钮，双环同步高亮并原位展开该厂商模型明细；圆环中心保持纯数字与百分比。',
      's3.vendorAria': '高亮厂商筛选',
      's3.all': '全部',
      's3.note': '费用为基于各模型公开 API 单价计算的等效估算值，统计自本地会话日志。',

      's4.kicker': '04 · 隐私与平台',
      's4.title': '四个 CLI，数据从不离开本机。',
      's4.p1.t': '0 Token 探针',
      's4.p1.b': '额度来自各 CLI 本就在调用的只读用量接口，不发推理请求，不产生额外计费。',
      's4.p2.t': '本地会话日志',
      's4.p2.b': '历史用量以只读方式从磁盘直接解析；凭据原地读取，从不复制或外发。',
      's4.p3.t': '零云端 / 零遥测',
      's4.p3.b': '完全运行在本地 MCP stdio 上。无需账号，无分析上报，无对话标题上传。',

      'plat.col.cli': 'CLI',
      'plat.col.quota': '实时额度',
      'plat.col.windows': '额度窗口',
      'plat.col.usage': 'Token 与费用历史',
      'plat.agy.src': '内置用量探针',
      'plat.codex.src': '只读额度接口',
      'plat.claude.src': '只读 OAuth 用量接口',
      'plat.kimi.src': '只读 Coding 用量接口',
      'plat.w5h': '5 小时',
      'plat.wweek': '周',
      'plat.wmonth': '月',
      'plat.local': '本地会话日志',
      'plat.note': '通过这些 CLI 调用的 DeepSeek 等模型，会自动出现在厂商环形图中。',

      'inst.kicker': '05 · 快速安装',
      'inst.title': '30 秒即可跑起来。',
      'inst.body': '克隆到 Antigravity 插件目录，安装依赖并构建；随后在 设置 → 插件 中启用 Token Maxxing，直接让它打开画板。',
      'inst.s1': '克隆并构建',
      'inst.s2': '在 Antigravity 中启用插件',
      'inst.s3': '对它说：“打开 Token Maxxing”',
      'inst.copy': '复制',
      'inst.copied': '已复制',
      'inst.req': '需要 Node.js 20+（推荐 22+），并至少登录一个受支持的 CLI。',

      'foot.tag': '本地优先的 AI CLI 用量画板。',
      'foot.license': 'MIT 许可',
      'foot.source': '源码',
      'foot.security': '安全',
      'foot.issues': '反馈',
      'foot.disclaimer': '与 Google、OpenAI、Anthropic、月之暗面、DeepSeek 均无隶属关系。本页演示数据均为虚构。',

      's.tokAll': '全平台累计 Token',
      's.tokToday': '今日全平台 Token',
      's.costAll': '累计费用',
      's.costToday': '今日费用',
      's.avg': '单次均价',
      's.flipHintAll': '点击查看今日',
      's.flipHintToday': '点击查看累计',
      's.heatDay': '日',
      's.heatWeek': '周',
      's.heatMonth': '月',
      's.heatAria': 'Token 热力图。点击空白处切换日、周、月视图。',
      's.hmRangeDay': 'TOKEN 热力图 · 近 35 周 · 日视图',
      's.hmRangeWeek': 'TOKEN 热力图 · 近 35 周 · 周视图',
      's.hmRangeMonth': 'TOKEN 热力图 · 近 9 个月 · 月视图',
      's.tokDist': 'Token 分布',
      's.costDist': '费用分布',
      's.tokUnit': 'Token',
      's.costUnit': 'API 等效美元',
      's.back': '返回厂商总览',
      's.live': '在线',
      's.low': '偏低',
      's.left': '剩余',
      's.q5h': '5小时额度',
      's.qweek': '周额度',
      's.qmonth': '月额度',
      's.calls': '次调用',
      's.noData': '无消耗记录',
      's.fill': '5h 额度剩余'
    }
  };

  var lang = root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en';
  function t(k) {
    var d = I18N[lang];
    return d && d[k] != null ? d[k] : (I18N.en[k] != null ? I18N.en[k] : k);
  }
  function applyI18n() {
    root.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
    root.setAttribute('data-lang', lang);
    document.title = t('meta.title');
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var p = pair.split(':');
        if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });
    var lb = document.getElementById('lang-toggle');
    if (lb) lb.setAttribute('aria-pressed', String(lang === 'zh'));
  }

  /* ------------------------------------------------------------------ */
  /* Theme                                                               */
  /* ------------------------------------------------------------------ */
  function currentTheme() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function setTheme(next, persist) {
    root.setAttribute('data-theme', next);
    if (persist) { try { localStorage.setItem('tm-theme', next); } catch (e) {} }
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.setAttribute('aria-pressed', String(next === 'dark'));
  }
  if (window.matchMedia) {
    var smq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSch = function (e) {
      var st = null;
      try { st = localStorage.getItem('tm-theme'); } catch (err) {}
      if (!st) setTheme(e.matches ? 'dark' : 'light', false);
    };
    if (smq.addEventListener) smq.addEventListener('change', onSch);
    else if (smq.addListener) smq.addListener(onSch);
  }

  /* ------------------------------------------------------------------ */
  /* Formatters                                                          */
  /* ------------------------------------------------------------------ */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fmtExact(n) { return Math.round(n).toLocaleString('en-US'); }
  function fmtCompact(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
    return fmtExact(n);
  }
  function fmtCompact1(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
    return fmtExact(n);
  }
  function fmtUsd(a) {
    if (!(a > 0)) return '$0.00';
    if (a >= 1000) return '$' + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (a >= 0.01) return '$' + a.toFixed(2);
    return '$' + a.toFixed(4);
  }
  function fmtUsdDonut(a) {
    if (!(a > 0)) return '$0.00';
    if (a >= 10000) return '$' + (a / 1000).toFixed(1) + 'K';
    if (a >= 1000) return '$' + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return '$' + a.toFixed(2);
  }
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WD_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function monthLabel(m) { return lang === 'zh' ? (m + 1) + '月' : MONTHS_EN[m]; }
  function fmtDayTitle(d) {
    return lang === 'zh' ? (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WD_ZH[d.getDay()] : WD_EN[d.getDay()] + ', ' + MONTHS_EN[d.getMonth()] + ' ' + d.getDate();
  }
  function fmtShort(d) { return lang === 'zh' ? (d.getMonth() + 1) + '/' + d.getDate() : MONTHS_EN[d.getMonth()] + ' ' + d.getDate(); }
  function fmtClock(d) { return (d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fmtCountdown(ms) {
    var mins = Math.max(1, Math.floor(ms / 60000));
    var days = Math.floor(mins / 1440), hours = Math.floor((mins % 1440) / 60), rem = mins % 60;
    if (lang === 'zh') return days > 0 ? days + '天 ' + hours + '小时后刷新' : hours > 0 ? hours + '小时 ' + rem + '分后刷新' : rem + '分钟后刷新';
    return 'Resets in ' + (days > 0 ? days + 'd ' + hours + 'h' : hours > 0 ? hours + 'h ' + rem + 'm' : rem + 'm');
  }

  /* ------------------------------------------------------------------ */
  /* Seeded Synthetic Demo Dataset                                       */
  /* ------------------------------------------------------------------ */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  var NOW = new Date();
  var TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
  var HISTORY_DAYS = 290;
  var PLATFORM_KEYS = ['antigravity', 'codex', 'claude', 'kimi'];
  var PLATFORM_LABEL = { antigravity: 'Antigravity', codex: 'Codex', claude: 'Claude', kimi: 'Kimi' };
  var PLATFORM_COLOR = { antigravity: 'var(--p-agy)', codex: 'var(--p-codex)', claude: 'var(--p-claude)', kimi: 'var(--p-kimi)' };
  var HR_WEIGHTS = [0.05, 0.02, 0.01, 0, 0, 0, 0.15, 0.55, 1.15, 1.85, 2.3, 1.75, 0.65, 1.25, 2.45, 2.7, 2.15, 1.5, 0.85, 1.1, 1.6, 0.9, 0.35, 0.12];

  var DATA = (function () {
    var rand = mulberry32(20261224);
    var byDay = new Map();
    var rowsAsc = [];
    var all = { total: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } };
    for (var i = HISTORY_DAYS; i >= 0; i--) {
      var d = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - i);
      var dow = d.getDay(), wknd = dow === 0 || dow === 6, prog = 1 - i / HISTORY_DAYS;
      var total = 0;
      if (i === 0) total = 38204117;
      else if (rand() > (wknd ? 0.3 : 0.06) + (1 - prog) * 0.12) {
        total = Math.round((4.2e6 + prog * prog * 24e6) * Math.exp((rand() - 0.5) * 1.45) * (wknd ? 0.45 : 1));
      }
      var mix = { antigravity: 0.31 + rand() * 0.2, codex: 0.21 + rand() * 0.13, claude: 0.15 + rand() * 0.12, kimi: 0.06 + rand() * 0.08 };
      var ms = mix.antigravity + mix.codex + mix.claude + mix.kimi;
      var plat = {};
      PLATFORM_KEYS.forEach(function (k) { plat[k] = Math.round((total * mix[k]) / ms); });
      var steps = total > 0 ? Math.round(total / (54000 + rand() * 28000)) : 0;

      // Generate deterministic 24h hourly split for every active day
      var hours = [];
      if (total > 0) {
        var maxHr = i === 0 ? Math.max(11, Math.min(23, NOW.getHours())) : 23;
        var ws = [], wSum = 0;
        for (var h = 0; h <= maxHr; h++) {
          var w = HR_WEIGHTS[h] * (0.45 + rand() * 1.15);
          if (w < 0.08 && i !== 0) w = 0;
          ws.push(w); wSum += w;
        }
        if (wSum <= 0) { ws[10] = 1; wSum = 1; }
        for (var h2 = 0; h2 < 24; h2++) {
          var hv = h2 <= maxHr ? Math.round((total * ws[h2]) / wSum) : 0;
          var hp = {};
          var hMix = {
            antigravity: plat.antigravity * (0.65 + rand() * 0.7),
            codex: plat.codex * (0.65 + rand() * 0.7),
            claude: plat.claude * (0.65 + rand() * 0.7),
            kimi: plat.kimi * (0.65 + rand() * 0.7)
          };
          var hmSum = hMix.antigravity + hMix.codex + hMix.claude + hMix.kimi || 1;
          PLATFORM_KEYS.forEach(function (k) { hp[k] = Math.round((hv * hMix[k]) / hmSum); });
          hours.push({ h: h2, total: hv, steps: hv > 0 ? Math.max(1, Math.round(hv / 62000)) : 0, plat: hp });
        }
      }
      var row = { date: d, key: dateKey(d), total: total, steps: steps, plat: plat, hours: hours };
      byDay.set(row.key, row);
      rowsAsc.push(row);
      all.total += total; all.steps += steps;
      PLATFORM_KEYS.forEach(function (k) { all.plat[k] += plat[k]; });
    }
    var todayRow = byDay.get(dateKey(TODAY));
    return { byDay: byDay, rowsAsc: rowsAsc, all: all, today: todayRow };
  })();

  var MODELS = [
    { name: 'claude-opus-5', vendor: 'claude', tier: 0, share: 0.168, rate: 4.1 },
    { name: 'claude-sonnet-5', vendor: 'claude', tier: 1, share: 0.118, rate: 2.05 },
    { name: 'claude-haiku-4.5', vendor: 'claude', tier: 2, share: 0.024, rate: 0.62 },
    { name: 'gpt-5.5-codex', vendor: 'gpt', tier: 0, share: 0.142, rate: 1.55 },
    { name: 'gpt-5.5', vendor: 'gpt', tier: 1, share: 0.088, rate: 1.8 },
    { name: 'gpt-5-mini', vendor: 'gpt', tier: 2, share: 0.031, rate: 0.31 },
    { name: 'gemini-3-pro', vendor: 'gemini', tier: 0, share: 0.162, rate: 1.48 },
    { name: 'gemini-3-flash', vendor: 'gemini', tier: 1, share: 0.071, rate: 0.26 },
    { name: 'gemini-2.5-flash-lite', vendor: 'gemini', tier: 2, share: 0.012, rate: 0.08 },
    { name: 'kimi-k3', vendor: 'kimi', tier: 0, share: 0.081, rate: 0.72 },
    { name: 'kimi-k2.5', vendor: 'kimi', tier: 1, share: 0.027, rate: 0.46 },
    { name: 'deepseek-v4', vendor: 'deepseek', tier: 0, share: 0.049, rate: 0.36 },
    { name: 'deepseek-v4-flash', vendor: 'deepseek', tier: 1, share: 0.027, rate: 0.12 }
  ];
  var VENDOR_META = {
    claude: { label: 'Claude', swatch: 'var(--vc-claude-1)', shades: ['var(--vc-claude-0)', 'var(--vc-claude-1)', 'var(--vc-claude-2)'] },
    gpt: { label: 'GPT', swatch: 'var(--vc-gpt-1)', shades: ['var(--vc-gpt-0)', 'var(--vc-gpt-1)', 'var(--vc-gpt-2)'] },
    gemini: { label: 'Gemini', swatch: 'var(--vc-gemini-1)', shades: ['var(--vc-gemini-0)', 'var(--vc-gemini-1)', 'var(--vc-gemini-2)'] },
    kimi: { label: 'Kimi', swatch: 'var(--vc-kimi-0)', shades: ['var(--vc-kimi-0)', 'var(--vc-kimi-2)'] },
    deepseek: { label: 'DeepSeek', swatch: 'var(--vc-deepseek-0)', shades: ['var(--vc-deepseek-0)', 'var(--vc-deepseek-1)'] }
  };

  var COST_ALL = 0;
  var MODEL_ROWS = MODELS.map(function (m) {
    var tokens = Math.round(DATA.all.total * m.share);
    var cost = (tokens / 1e6) * m.rate;
    COST_ALL += cost;
    return { name: m.name, vendor: m.vendor, tier: m.tier, tokens: tokens, cost: cost, color: VENDOR_META[m.vendor].shades[m.tier] };
  });
  var COST_TODAY = (DATA.today.total / 1e6) * (COST_ALL / (DATA.all.total / 1e6)) * 1.08;

  var MIN = 60000, HOUR = 3600000, DAY = 86400000;
  var SCENARIOS = {
    fresh: [
      { name: 'Antigravity', brand: 'brand-agy', plan: 'PRO', buckets: [{ w: 'weekly', pct: 96.4, reset: 6 * DAY + 18 * HOUR }, { w: '5h', pct: 94.0, reset: 4 * HOUR + 42 * MIN }] },
      { name: 'ChatGPT', brand: 'brand-chatgpt', plan: 'PLUS', buckets: [{ w: 'weekly', pct: 91.2, reset: 6 * DAY + 11 * HOUR }, { w: '5h', pct: 88.5, reset: 4 * HOUR + 25 * MIN }] },
      { name: 'Claude', brand: 'brand-claude', plan: 'PRO', buckets: [{ w: 'weekly', pct: 93.0, reset: 6 * DAY + 21 * HOUR }, { w: '5h', pct: 97.0, reset: 4 * HOUR + 51 * MIN }] },
      { name: 'Kimi', brand: 'brand-kimi', plan: 'PRO', buckets: [{ w: 'monthly', pct: 95.8, reset: 28 * DAY + 4 * HOUR }, { w: '5h', pct: 92.0, reset: 4 * HOUR + 33 * MIN }] }
    ],
    mid: [
      { name: 'Antigravity', brand: 'brand-agy', plan: 'PRO', buckets: [{ w: 'weekly', pct: 63.4, reset: 3 * DAY + 7 * HOUR + 12 * MIN }, { w: '5h', pct: 72.0, reset: 2 * HOUR + 14 * MIN }] },
      { name: 'ChatGPT', brand: 'brand-chatgpt', plan: 'PLUS', buckets: [{ w: 'weekly', pct: 58.0, reset: 4 * DAY + 19 * HOUR }, { w: '5h', pct: 41.0, reset: 3 * HOUR + 41 * MIN }] },
      { name: 'Claude', brand: 'brand-claude', plan: 'PRO', buckets: [{ w: 'weekly', pct: 46.5, reset: 2 * DAY + 5 * HOUR + 30 * MIN }, { w: '5h', pct: 18.0, reset: 52 * MIN }] },
      { name: 'Kimi', brand: 'brand-kimi', plan: 'PRO', buckets: [{ w: 'monthly', pct: 64.2, reset: 11 * DAY + 3 * HOUR }, { w: '5h', pct: 88.0, reset: 4 * HOUR + 6 * MIN }] }
    ],
    heavy: [
      { name: 'Antigravity', brand: 'brand-agy', plan: 'PRO', buckets: [{ w: 'weekly', pct: 24.5, reset: 1 * DAY + 4 * HOUR }, { w: '5h', pct: 16.0, reset: 28 * MIN }] },
      { name: 'ChatGPT', brand: 'brand-chatgpt', plan: 'PLUS', buckets: [{ w: 'weekly', pct: 19.2, reset: 21 * HOUR + 15 * MIN }, { w: '5h', pct: 9.5, reset: 17 * MIN }] },
      { name: 'Claude', brand: 'brand-claude', plan: 'PRO', buckets: [{ w: 'weekly', pct: 12.0, reset: 14 * HOUR + 40 * MIN }, { w: '5h', pct: 4.0, reset: 11 * MIN }] },
      { name: 'Kimi', brand: 'brand-kimi', plan: 'PRO', buckets: [{ w: 'monthly', pct: 31.4, reset: 3 * DAY + 9 * HOUR }, { w: '5h', pct: 38.0, reset: 1 * HOUR + 22 * MIN }] }
    ]
  };
  var activeScenario = 'mid';

  /* ------------------------------------------------------------------ */
  /* Split-Flap Board (Slide 0)                                          */
  /* ------------------------------------------------------------------ */
  function shuffle(arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; } return arr; }
  function randDigitEx() {
    var ex = Array.prototype.slice.call(arguments);
    var pool = '0123456789'.split('').filter(function (d) { return ex.indexOf(d) === -1; });
    return pool[Math.floor(Math.random() * pool.length)] || '0';
  }
  function SplitFlap(el) { this.el = el; this.text = ''; this.timers = []; }
  SplitFlap.prototype.clear = function () { this.timers.forEach(clearTimeout); this.timers = []; };
  SplitFlap.prototype.tile = function (ch) {
    var s = document.createElement('span');
    s.className = 'flap-tile'; s.setAttribute('aria-hidden', 'true'); s.dataset.digit = ch;
    s.innerHTML = '<span class="flap-rest">' + ch + '</span><span class="flap-half flap-top"><span>' + ch + '</span></span><span class="flap-half flap-bottom"><span>' + ch + '</span></span><span class="flap-half flap-leaf-top"><span>' + ch + '</span></span><span class="flap-half flap-leaf-bottom"><span>' + ch + '</span></span>';
    return s;
  };
  SplitFlap.prototype.setStatic = function (tile, ch) {
    tile.dataset.digit = ch; tile.classList.remove('is-flipping');
    tile.querySelector('.flap-rest').textContent = ch;
    tile.querySelectorAll('.flap-half > span').forEach(function (sp) { sp.textContent = ch; });
  };
  SplitFlap.prototype.flipOnce = function (tile, from, to, half, done) {
    var rest = tile.querySelector('.flap-rest'), top = tile.querySelector('.flap-top > span'), bottom = tile.querySelector('.flap-bottom > span'), leafT = tile.querySelector('.flap-leaf-top > span'), leafB = tile.querySelector('.flap-leaf-bottom > span');
    tile.style.setProperty('--flip-half', half + 'ms');
    top.textContent = to; bottom.textContent = from; leafT.textContent = from; leafB.textContent = to;
    tile.classList.remove('is-flipping'); void tile.offsetWidth; tile.classList.add('is-flipping');
    this.timers.push(setTimeout(function () { rest.textContent = to; bottom.textContent = to; leafT.textContent = to; tile.dataset.digit = to; tile.classList.remove('is-flipping'); done(); }, half * 2 + 12));
  };
  SplitFlap.prototype.update = function (value, instant) {
    var next = fmtExact(value), prev = this.text;
    this.el.setAttribute('aria-label', next);
    if (prev === next) return;
    this.clear();
    var first = prev === '', prevD = prev.replace(/\D/g, ''), nextD = next.replace(/\D/g, '');
    var tiles = Array.prototype.slice.call(this.el.querySelectorAll('.flap-tile'));
    if (!(prev.length === next.length && tiles.length === nextD.length)) {
      this.el.innerHTML = ''; tiles = [];
      var di = 0;
      for (var c = 0; c < next.length; c++) {
        var ch = next[c];
        if (ch >= '0' && ch <= '9') {
          var pp = prevD.length - 1 - (nextD.length - 1 - di);
          var t0 = this.tile(!first && pp >= 0 ? prevD[pp] : ch);
          this.el.appendChild(t0); tiles.push(t0); di++;
        } else {
          var sep = document.createElement('span'); sep.className = 'flap-sep'; sep.setAttribute('aria-hidden', 'true'); sep.textContent = ch;
          this.el.appendChild(sep);
        }
      }
    }
    this.text = next;
    var self = this;
    if (reduceMotion() || instant) { tiles.forEach(function (tl, i) { self.setStatic(tl, nextD[i]); }); return; }
    var jobs = [];
    if (first) {
      shuffle(tiles.map(function (_, i) { return i; })).slice(0, Math.max(3, Math.ceil(tiles.length * 0.55))).forEach(function (i) {
        var start = randDigitEx(nextD[i]); self.setStatic(tiles[i], start);
        jobs.push({ i: i, from: start, to: nextD[i], hops: Math.random() < 0.45 ? 2 : 1 });
      });
    } else {
      tiles.forEach(function (tl, i) {
        var cur = tl.dataset.digit || '0';
        if (cur !== nextD[i]) jobs.push({ i: i, from: cur, to: nextD[i], hops: Math.random() < 0.5 ? 1 : 2 });
      });
    }
    shuffle(jobs).forEach(function (j, order) {
      var steps = [j.from], last = j.from;
      for (var h = 1; h < j.hops; h++) { var mid = randDigitEx(last, j.to); steps.push(mid); last = mid; }
      steps.push(j.to);
      var half = 185 + Math.floor(Math.random() * 55);
      self.timers.push(setTimeout(function () {
        var idx = 0;
        var nextStep = function () {
          if (idx >= steps.length - 1) return;
          var f = steps[idx], to = steps[idx + 1]; idx++;
          self.flipOnce(tiles[j.i], f, to, half, function () { if (idx < steps.length - 1) self.timers.push(setTimeout(nextStep, 55)); });
        };
        nextStep();
      }, order * 60 + Math.floor(Math.random() * 50)));
    });
  };

  /* ------------------------------------------------------------------ */
  /* Tooltip helper                                                      */
  /* ------------------------------------------------------------------ */
  var tipEl = null, tipTimer = null, tipAnchor = null;
  function showTip(anchor, title, total, steps, segs) {
    if (!tipEl) tipEl = document.getElementById('stage-tooltip');
    if (!tipEl) return;
    clearTimeout(tipTimer);
    if (tipAnchor && tipAnchor !== anchor) tipAnchor.classList.remove('is-hovered');
    tipAnchor = anchor; anchor.classList.add('is-hovered');
    var rows = segs.filter(function (s) { return s.val > 0; }).sort(function (a, b) { return b.val - a.val; });
    var rowsHtml = rows.length ? rows.map(function (s) {
      return '<div class="tt-row"><span class="tt-name"><span class="swatch" style="background:' + s.color + '"></span>' + esc(s.label) + '</span>' +
        '<span class="tt-val">' + fmtCompact(s.val) + '<span class="tt-pct">' + (total > 0 ? ((s.val / total) * 100).toFixed(1) : '0.0') + '%</span></span></div>';
    }).join('') : '<div class="tt-row"><span class="tt-name">' + esc(t('s.noData')) + '</span><span class="tt-val">0</span></div>';
    tipEl.innerHTML = '<div class="tt-head"><span class="tt-date">' + esc(title) + '</span><span class="tt-total">' + fmtCompact(total) + '</span></div>' +
      '<div class="tt-rows">' + rowsHtml + '</div>' +
      '<div class="tt-foot"><span>' + fmtExact(steps) + ' ' + esc(t('s.calls')) + '</span><span>' + fmtExact(total) + '</span></div>';
    tipEl.classList.add('is-open'); tipEl.setAttribute('aria-hidden', 'false');
    var r = anchor.getBoundingClientRect(), tr = tipEl.getBoundingClientRect(), m = 10;
    var left = Math.max(m, Math.min(window.innerWidth - tr.width - m, r.left + r.width / 2 - tr.width / 2));
    var top = r.top - tr.height - 10;
    if (top < m) top = r.bottom + 10;
    tipEl.style.left = Math.round(left) + 'px';
    tipEl.style.top = Math.round(top) + 'px';
  }
  function hideTip() {
    if (tipEl) { tipEl.classList.remove('is-open'); tipEl.setAttribute('aria-hidden', 'true'); }
    if (tipAnchor) { tipAnchor.classList.remove('is-hovered'); tipAnchor = null; }
  }
  function schedHideTip() { clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 95); }

  /* ------------------------------------------------------------------ */
  /* Shared Data Aggregators                                             */
  /* ------------------------------------------------------------------ */
  function quantileLevelFn(values) {
    var nz = values.filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; });
    if (!nz.length) return function () { return 0; };
    var q = function (r) { return nz[Math.min(nz.length - 1, Math.floor((nz.length - 1) * r))]; };
    var t1 = q(0.25), t2 = q(0.5), t3 = q(0.75);
    return function (v) { return v <= 0 ? 0 : v <= t1 ? 1 : v <= t2 ? 2 : v <= t3 ? 3 : 4; };
  }
  function sumRows(rows) {
    var acc = { total: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } };
    rows.forEach(function (r) {
      acc.total += r.total; acc.steps += r.steps;
      PLATFORM_KEYS.forEach(function (k) { acc.plat[k] += r.plat[k]; });
    });
    return acc;
  }
  function platSegs(plat) { return PLATFORM_KEYS.map(function (k) { return { label: PLATFORM_LABEL[k], color: PLATFORM_COLOR[k], val: plat[k] }; }); }

  function buildVendorGroups(metric) {
    var map = {}, grand = 0;
    MODEL_ROWS.forEach(function (m) {
      var v = metric === 'token' ? m.tokens : m.cost;
      if (!map[m.vendor]) map[m.vendor] = { key: m.vendor, models: [], value: 0 };
      map[m.vendor].models.push({ name: m.name, tier: m.tier, color: m.color, value: v });
      map[m.vendor].value += v; grand += v;
    });
    var groups = Object.keys(map).map(function (k) {
      var g = map[k];
      g.label = VENDOR_META[k].label; g.swatch = VENDOR_META[k].swatch;
      g.pct = grand > 0 ? (g.value / grand) * 100 : 0;
      g.models.forEach(function (m) {
        m.globalPct = grand > 0 ? (m.value / grand) * 100 : 0;
        m.vendorPct = g.value > 0 ? (m.value / g.value) * 100 : 0;
      });
      g.ring = g.models.slice().sort(function (a, b) { return a.tier - b.tier; });
      g.list = g.models.slice().sort(function (a, b) { return b.value - a.value; });
      return g;
    }).sort(function (a, b) { return b.value - a.value; });
    return { groups: groups, grand: grand };
  }

  /* ------------------------------------------------------------------ */
  /* Slide 0 — Compact Overview (KPIs + mini heat + quotas + share bars) */
  /* ------------------------------------------------------------------ */
  var kpi = { token: 'all', cost: 'all' };
  var flap = null;

  function sparkSvg(vals, gradId, stroke) {
    var run = 0, cum = vals.map(function (v) { run += v; return run; });
    if (cum.length < 2) cum.unshift(0);
    var W = 200, H = 20, max = Math.max.apply(null, cum.concat([0]));
    var pts = cum.map(function (v, i) { return [(i / (cum.length - 1)) * W, max > 0 ? 2 + (1 - v / max) * 16 : 18]; });
    var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var area = 'M 0 ' + H + ' ' + pts.map(function (p) { return 'L ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ') + ' L ' + W + ' ' + H + ' Z';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + stroke + '" stop-opacity="0.25"/><stop offset="100%" stop-color="' + stroke + '" stop-opacity="0"/></linearGradient></defs><path d="' + area + '" fill="url(#' + gradId + ')"/><polyline points="' + line + '" fill="none" stroke="' + stroke + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  }

  function renderKpis(instant) {
    var tokCard = document.getElementById('kpi-token'), costCard = document.getElementById('kpi-cost');
    if (!tokCard || !costCard) return;
    var tt = kpi.token === 'today', ct = kpi.cost === 'today';
    document.getElementById('kpi-token-label').textContent = t(tt ? 's.tokToday' : 's.tokAll');
    var plat = tt ? DATA.today.plat : DATA.all.plat;
    document.getElementById('kpi-token-sub').innerHTML =
      '<span>AGY <strong>' + fmtCompact1(plat.antigravity) + '</strong></span>' +
      '<span>Codex <strong>' + fmtCompact1(plat.codex) + '</strong></span>' +
      '<span>Claude <strong>' + fmtCompact1(plat.claude) + '</strong></span>' +
      '<span>Kimi <strong>' + fmtCompact1(plat.kimi) + '</strong></span>';
    if (!flap) flap = new SplitFlap(document.getElementById('kpi-token-flap'));
    flap.update(tt ? DATA.today.total : DATA.all.total, instant);
    var hrSeries = DATA.today.hours.map(function (h) { return h.total; }).filter(function (_, idx) { return idx <= Math.max(11, NOW.getHours()); });
    var daySeries = DATA.rowsAsc.map(function (r) { return r.total; });
    document.getElementById('kpi-token-spark').innerHTML = sparkSvg(tt ? hrSeries : daySeries, 'g-tok', 'var(--accent)');
    tokCard.setAttribute('aria-pressed', String(tt));
    tokCard.title = t(tt ? 's.flipHintToday' : 's.flipHintAll');

    var cost = ct ? COST_TODAY : COST_ALL, steps = ct ? DATA.today.steps : DATA.all.steps;
    document.getElementById('kpi-cost-label').textContent = t(ct ? 's.costToday' : 's.costAll');
    var valEl = document.getElementById('kpi-cost-val'), txt = fmtUsd(cost);
    if (valEl.textContent !== txt) {
      valEl.textContent = txt;
      if (!instant && !reduceMotion()) { valEl.classList.remove('is-swap'); void valEl.offsetWidth; valEl.classList.add('is-swap'); }
    }
    document.getElementById('kpi-cost-meta').innerHTML = '<span>' + esc(t('s.avg')) + ' <strong>' + fmtUsd(cost / Math.max(1, steps)) + '</strong></span><span>' + fmtExact(steps) + ' ' + esc(t('s.calls')) + '</span>';
    document.getElementById('kpi-cost-spark').innerHTML = sparkSvg(ct ? hrSeries : daySeries, 'g-cost', 'var(--ok)');
    costCard.setAttribute('aria-pressed', String(ct));
    costCard.title = t(ct ? 's.flipHintToday' : 's.flipHintAll');
  }

  function renderOverviewMinis() {
    // 26-week mini heatmap
    var hg = document.getElementById('ov-heat-grid');
    if (hg) {
      var W = 26, dow = (TODAY.getDay() + 6) % 7, todayKey = dateKey(TODAY);
      var start = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - dow - (W - 1) * 7);
      var cells = [], vals = [];
      for (var w = 0; w < W; w++) for (var r = 0; r < 7; r++) {
        var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + r);
        var k = dateKey(d), fut = k > todayKey, row = DATA.byDay.get(k);
        var v = !fut && row ? row.total : 0;
        cells.push({ fut: fut, v: v }); if (!fut) vals.push(v);
      }
      var lv = quantileLevelFn(vals);
      hg.innerHTML = cells.map(function (c) { return c.fut ? '<i class="is-future"></i>' : '<i data-level="' + lv(c.v) + '"></i>'; }).join('');
    }
    // 4-CLI compact 5h strip (synced to scenario)
    var qs = document.getElementById('ov-quota-strip');
    if (qs) {
      qs.innerHTML = SCENARIOS[activeScenario].map(function (q) {
        var five = q.buckets.filter(function (b) { return b.w === '5h'; })[0];
        var cls = five.pct <= 20 ? 'is-danger' : five.pct <= 50 ? 'is-warn' : 'is-ok';
        return '<div class="ov-q-item"><div class="ov-q-top"><span class="ov-q-name">' + esc(q.name.replace('Antigravity', 'AGY')) + '</span><span class="ov-q-pct ' + cls + '">' + Math.round(five.pct) + '%</span></div><div class="ov-bar-track"><div class="ov-bar-fill ' + cls + '" style="width:' + five.pct + '%"></div></div></div>';
      }).join('');
    }
    // Dual stacked vendor share bars
    var vs = document.getElementById('ov-vendor-strip');
    if (vs) {
      var tok = buildVendorGroups('token'), cost = buildVendorGroups('cost');
      var rowHtml = function (lbl, g, totalTxt) {
        return '<div class="ov-stack-row"><span class="ov-stack-lbl">' + esc(lbl) + '</span><div class="ov-stack-bar">' +
          g.groups.map(function (v) { return '<i style="width:' + v.pct.toFixed(2) + '%;background:' + v.swatch + '"></i>'; }).join('') +
          '</div><span class="ov-stack-val">' + esc(totalTxt) + '</span></div>';
      };
      vs.innerHTML = rowHtml('TOK', tok, fmtCompact1(tok.grand)) + rowHtml('USD', cost, fmtUsdDonut(cost.grand));
    }
  }

  /* ------------------------------------------------------------------ */
  /* Slide 1 — HUGE Liquid-Bucket Quotas + Scenario Switcher             */
  /* ------------------------------------------------------------------ */
  var quotaEntered = false;
  function waterTop(pct) { return pct <= 0 ? 100 : pct >= 100 ? 0 : 12 + ((100 - pct) / 100) * 72; }
  function renderQuotas(animateFromEmpty) {
    var host = document.getElementById('quota-grid');
    if (!host) return;
    var order = { monthly: 0, weekly: 1, '5h': 2 };
    var lbl = { '5h': t('s.q5h'), weekly: t('s.qweek'), monthly: t('s.qmonth') };
    var list = SCENARIOS[activeScenario];
    var showFilled = quotaEntered && !animateFromEmpty;

    host.innerHTML = list.map(function (q, qi) {
      var five = q.buckets.filter(function (b) { return b.w === '5h'; })[0];
      var pillCls = five.pct <= 20 ? 'is-danger' : five.pct <= 50 ? 'is-warn' : 'is-ok';
      var statusTxt = five.pct <= 20 ? t('s.low') : t('s.live');
      var rows = q.buckets.slice().sort(function (a, b) { return order[a.w] - order[b.w]; }).map(function (b) {
        var cls = b.pct <= 20 ? 'is-danger' : b.pct <= 50 ? 'is-warn' : 'is-ok';
        return '<div class="q-row"><div class="q-row-head"><span class="q-name">' + esc(lbl[b.w]) + '</span>' +
          '<span class="q-pct ' + cls + '"><strong>' + b.pct.toFixed(1) + '%</strong> ' + esc(t('s.left')) + '</span></div>' +
          '<div class="bar-track-lg" role="progressbar" aria-label="' + esc(q.name + ' ' + lbl[b.w]) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + b.pct + '">' +
          '<div class="bar-fill ' + cls + '" style="width:' + (showFilled ? b.pct : 0) + '%" data-w="' + b.pct + '"></div></div>' +
          '<div class="q-meta"><span>' + esc(fmtCountdown(b.reset)) + '</span><span>' + fmtClock(new Date(NOW.getTime() + b.reset)) + '</span></div></div>';
      }).join('');
      return '<article class="card quota-card-lg" data-q="' + qi + '" tabindex="0" title="' + esc(q.name + ' · ' + t('s.fill') + ' ' + five.pct.toFixed(1) + '%') + '">' +
        '<div class="card-head"><div class="card-title-wrap">' +
        '<h3 class="card-title-lg brand-bucket ' + q.brand + '" style="--water-top:' + (showFilled ? waterTop(five.pct) : 100).toFixed(2) + '%" data-fill="' + waterTop(five.pct).toFixed(2) + '">' +
        '<span class="brand-empty">' + esc(q.name) + '</span><span class="brand-liquid" aria-hidden="true">' + esc(q.name) + '</span></h3>' +
        '<span class="pill">' + q.plan + '</span></div>' +
        '<span class="pill ' + pillCls + '">' + esc(statusTxt) + '</span></div>' +
        '<div class="quota-list-lg">' + rows + '</div></article>';
    }).join('');

    host.querySelectorAll('.quota-card-lg').forEach(function (card) {
      var refill = function () {
        if (reduceMotion()) return;
        var title = card.querySelector('.brand-bucket'), bars = card.querySelectorAll('.bar-fill');
        title.classList.add('no-anim'); title.style.setProperty('--water-top', '100%');
        bars.forEach(function (b) { b.style.transition = 'none'; b.style.width = '0%'; });
        void title.offsetWidth;
        title.classList.remove('no-anim');
        bars.forEach(function (b) { b.style.transition = ''; });
        requestAnimationFrame(function () {
          title.style.setProperty('--water-top', title.getAttribute('data-fill') + '%');
          bars.forEach(function (b) { b.style.width = b.getAttribute('data-w') + '%'; });
        });
      };
      card.addEventListener('click', refill);
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); refill(); } });
    });

    if (animateFromEmpty && quotaEntered) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { animateQuotaFill(); });
      });
    }
  }
  function animateQuotaFill() {
    var host = document.getElementById('quota-grid');
    if (!host) return;
    host.querySelectorAll('.brand-bucket').forEach(function (el, i) {
      var go = function () { el.style.setProperty('--water-top', el.getAttribute('data-fill') + '%'); };
      if (reduceMotion()) go(); else setTimeout(go, i * 85);
    });
    host.querySelectorAll('.bar-fill').forEach(function (b) { b.style.width = b.getAttribute('data-w') + '%'; });
  }

  /* ------------------------------------------------------------------ */
  /* Slide 2 — HUGE 3-Mode Heatmap + Synced Stacked Bar Chart            */
  /* ------------------------------------------------------------------ */
  var heat = { mode: 'day', selectedKey: dateKey(TODAY), selectedRange: null, barMode: 'hourly', items: [] };
  var HEAT_MODES = ['day', 'week', 'month'];

  function renderHeatmapAndBars(animateHm) {
    var hmHost = document.getElementById('hm-host');
    if (!hmHost) return;
    hideTip();
    var weeks = 35, todayKey = dateKey(TODAY);
    var rangeLbl = document.getElementById('hm-range-label');
    if (rangeLbl) rangeLbl.textContent = t(heat.mode === 'day' ? 's.hmRangeDay' : heat.mode === 'week' ? 's.hmRangeWeek' : 's.hmRangeMonth');

    heat.items = [];
    var html = '';
    if (heat.mode === 'month') {
      var M = 9, buckets = [];
      for (var i = M - 1; i >= 0; i--) {
        var first = new Date(TODAY.getFullYear(), TODAY.getMonth() - i, 1);
        var rows = DATA.rowsAsc.filter(function (r) { return r.date.getFullYear() === first.getFullYear() && r.date.getMonth() === first.getMonth() && r.key <= todayKey; });
        buckets.push({ key: 'm-' + first.getFullYear() + '-' + first.getMonth(), d: first, rows: rows, agg: sumRows(rows) });
      }
      var lvM = quantileLevelFn(buckets.map(function (b) { return b.agg.total; }));
      html += '<div class="hm-months-month" style="grid-template-columns:repeat(' + M + ',1fr)">' + buckets.map(function (b) { return '<span class="hm-month-lbl">' + monthLabel(b.d.getMonth()) + '</span>'; }).join('') + '</div>';
      html += '<div class="hm-grid-month" style="grid-template-columns:repeat(' + M + ',1fr)">' + buckets.map(function (b) {
        var title = lang === 'zh' ? b.d.getFullYear() + '年' + (b.d.getMonth() + 1) + '月' : MONTHS_EN[b.d.getMonth()] + ' ' + b.d.getFullYear();
        var idx = heat.items.push({ kind: 'month', key: b.key, title: title, rows: b.rows, agg: b.agg, hasData: b.agg.total > 0 }) - 1;
        return '<button type="button" class="hm-cell hm-month-block' + (heat.selectedKey === b.key ? ' is-selected' : '') + '" data-level="' + lvM(b.agg.total) + '" data-hm="' + idx + '" aria-label="' + esc(title) + '"></button>';
      }).join('') + '</div>';
    } else {
      var dow = (TODAY.getDay() + 6) % 7;
      var start = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - dow - (weeks - 1) * 7);
      var labels = [], lastCol = -4, lastM = -1, cols = [];
      for (var w = 0; w < weeks; w++) {
        var days = [], fom = null;
        for (var r = 0; r < 7; r++) {
          var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + r);
          var k = dateKey(d), fut = k > todayKey, row = DATA.byDay.get(k);
          days.push({ d: d, k: k, fut: fut, row: row, total: !fut && row ? row.total : 0 });
          if (!fut && d.getDate() === 1) fom = d.getMonth();
        }
        cols.push(days);
        if (w === 0) {
          var ck = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 14);
          if (ck.getMonth() === start.getMonth()) { labels.push({ col: 1, m: start.getMonth() }); lastCol = 1; lastM = start.getMonth(); }
        } else if (fom !== null && fom !== lastM && w + 1 - lastCol >= 3) {
          labels.push({ col: w + 1, m: fom }); lastCol = w + 1; lastM = fom;
        }
      }
      html += '<div class="hm-months" style="grid-template-columns:repeat(' + weeks + ',minmax(0,1fr))">' + labels.map(function (l) { return '<span class="hm-month-lbl" style="grid-column:' + l.col + '">' + monthLabel(l.m) + '</span>'; }).join('') + '</div>';

      if (heat.mode === 'week') {
        var wks = cols.map(function (days) {
          var real = days.filter(function (x) { return !x.fut && x.row; }).map(function (x) { return x.row; });
          var vis = days.filter(function (x) { return !x.fut; });
          return { key: 'w-' + days[0].k, s: days[0].d, e: (vis[vis.length - 1] || days[0]).d, rows: real, agg: sumRows(real) };
        });
        var lvW = quantileLevelFn(wks.map(function (b) { return b.agg.total; }));
        html += '<div class="hm-grid-week" style="grid-template-columns:repeat(' + weeks + ',minmax(0,1fr))">' + wks.map(function (b) {
          var title = fmtShort(b.s) + ' – ' + fmtShort(b.e);
          var idx = heat.items.push({ kind: 'week', key: b.key, title: title, rows: b.rows, agg: b.agg, hasData: b.agg.total > 0 }) - 1;
          return '<button type="button" class="hm-cell hm-week-col' + (heat.selectedKey === b.key ? ' is-selected' : '') + '" data-level="' + lvW(b.agg.total) + '" data-hm="' + idx + '" aria-label="' + esc(title) + '"></button>';
        }).join('') + '</div>';
      } else {
        var flat = []; cols.forEach(function (days) { days.forEach(function (x) { flat.push(x); }); });
        var lvD = quantileLevelFn(flat.filter(function (x) { return !x.fut; }).map(function (x) { return x.total; }));
        html += '<div class="hm-grid" style="grid-template-columns:repeat(' + weeks + ',minmax(0,1fr))">' + flat.map(function (x) {
          if (x.fut) return '<span class="hm-cell is-future" aria-hidden="true"></span>';
          var agg = x.row ? { total: x.row.total, steps: x.row.steps, plat: x.row.plat } : { total: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } };
          var title = fmtDayTitle(x.d);
          var idx = heat.items.push({ kind: 'day', key: x.k, d: x.d, row: x.row, title: title, agg: agg, hasData: x.total > 0 }) - 1;
          return '<button type="button" class="hm-cell' + (heat.selectedKey === x.k ? ' is-selected' : '') + '" data-level="' + lvD(x.total) + '" data-hm="' + idx + '" aria-label="' + esc(title) + '"></button>';
        }).join('') + '</div>';
      }
    }

    hmHost.innerHTML = '<div class="hm-board' + (animateHm && !reduceMotion() ? ' is-morphing' : '') + '">' + html + '</div>';
    hmHost.querySelectorAll('[data-hm]').forEach(function (el) {
      var item = heat.items[Number(el.getAttribute('data-hm'))];
      if (!item) return;
      el.addEventListener('pointerenter', function () { showTip(el, item.title, item.agg.total, item.agg.steps, platSegs(item.agg.plat)); });
      el.addEventListener('pointerleave', schedHideTip);
      el.addEventListener('focus', function () { showTip(el, item.title, item.agg.total, item.agg.steps, platSegs(item.agg.plat)); });
      el.addEventListener('blur', schedHideTip);
      el.addEventListener('click', function (e) {
        if (!item.hasData) return; // empty cells bubble up to cycle Day → Week → Month
        e.stopPropagation();
        heat.selectedKey = item.key;
        heat.selectedRange = item;
        if (item.kind === 'day') heat.barMode = 'hourly';
        hmHost.querySelectorAll('.hm-cell.is-selected').forEach(function (c) { c.classList.remove('is-selected'); });
        el.classList.add('is-selected');
        renderStackedBars(true);
      });
    });

    // Keep mode pills synced
    var modeGroup = document.getElementById('hm-mode');
    if (modeGroup) modeGroup.querySelectorAll('[data-mode]').forEach(function (b) {
      var on = b.getAttribute('data-mode') === heat.mode;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
    });
    var card = document.getElementById('heatmap-card');
    if (card) card.setAttribute('data-mode', heat.mode);

    // Ensure selectedRange matches current mode cleanly
    var matched = heat.items.filter(function (x) { return x.key === heat.selectedKey; })[0];
    if (!matched) {
      for (var j = heat.items.length - 1; j >= 0; j--) {
        if (heat.items[j].hasData) { matched = heat.items[j]; break; }
      }
      if (matched) heat.selectedKey = matched.key;
    }
    heat.selectedRange = matched || null;
    renderStackedBars(animateHm);
  }

  function renderStackedBars(animateGrow) {
    var host = document.getElementById('bar-host'), titleEl = document.getElementById('bar-title'), subEl = document.getElementById('bar-sub'), tog = document.getElementById('bar-mode-toggle');
    if (!host || !titleEl || !subEl) return;
    var sel = heat.selectedRange;
    var isDay = sel && sel.kind === 'day';
    if (tog) {
      tog.hidden = !isDay;
      if (isDay) tog.querySelectorAll('[data-bar-mode]').forEach(function (b) {
        var on = b.getAttribute('data-bar-mode') === heat.barMode;
        b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
      });
    }

    var bars = [], cls = 'chart-bars';
    if (isDay && heat.barMode === 'hourly' && sel.row) {
      cls += ' is-hourly';
      var peak = 0, peakH = -1, activeH = 0;
      sel.row.hours.forEach(function (h) {
        if (h.total > 0) { activeH++; if (h.total > peak) { peak = h.total; peakH = h.h; } }
        var hh = pad2(h.h), nh = h.h === 23 ? '24' : pad2(h.h + 1);
        bars.push({ label: hh, total: h.total, steps: h.steps, plat: h.plat, tipTitle: sel.row.key + ' ' + hh + ':00–' + nh + ':00' });
      });
      var dayTag = sel.row.key === dateKey(TODAY) ? t('s2.todayTag') + ' (' + sel.row.key.slice(5) + ')' : sel.row.key.slice(5);
      titleEl.textContent = dayTag + ' · ' + t('s2.hourlyTitle');
      subEl.textContent = activeH > 0 ? t('s2.peak') + ' ' + pad2(peakH) + ':00–' + pad2(peakH + 1) + ':00 (' + fmtCompact(peak) + ') · ' + activeH + ' ' + t('s2.activeHours') : t('s.noData');
    } else if (sel && sel.rows && sel.rows.length) {
      if (sel.rows.length > 18) cls += ' is-dense';
      sel.rows.forEach(function (r) {
        bars.push({ label: r.key.slice(5), total: r.total, steps: r.steps, plat: r.plat, tipTitle: fmtDayTitle(r.date) });
      });
      titleEl.textContent = sel.title + ' · ' + t('s2.periodTitle');
      subEl.textContent = sel.rows.length + ' ' + t('s2.daysLabel') + ' · ' + t('s2.totalLabel') + ' ' + fmtCompact(sel.agg.total);
    } else {
      var recent = DATA.rowsAsc.slice(-14);
      recent.forEach(function (r) { bars.push({ label: r.key.slice(5), total: r.total, steps: r.steps, plat: r.plat, tipTitle: fmtDayTitle(r.date) }); });
      var sum = recent.reduce(function (a, r) { return a + r.total; }, 0);
      titleEl.textContent = t('s2.dailyTitle');
      subEl.textContent = '14 ' + t('s2.daysLabel') + ' · ' + t('s2.totalLabel') + ' ' + fmtCompact(sum);
    }

    var maxV = Math.max.apply(null, bars.map(function (b) { return b.total; }).concat([1]));
    host.innerHTML = '<div class="' + cls + '">' + bars.map(function (b, idx) {
      var pct = b.total > 0 ? Math.max((b.total / maxV) * 100, 3.5) : 0;
      var segs = ['kimi', 'claude', 'codex', 'antigravity'].map(function (k) {
        var v = b.plat[k] || 0;
        return v > 0 ? '<div style="height:' + ((v / b.total) * 100).toFixed(1) + '%;background:' + PLATFORM_COLOR[k] + '"></div>' : '';
      }).join('');
      return '<button type="button" class="c-col' + (b.total === 0 ? ' is-empty' : '') + '" data-bar="' + idx + '">' +
        '<span class="c-val">' + (b.total > 0 ? fmtCompact1(b.total) : '') + '</span>' +
        '<span class="c-track"><span class="c-stack" style="height:' + (animateGrow && !reduceMotion() ? 0 : pct).toFixed(1) + '%" data-h="' + pct.toFixed(1) + '%">' + segs + '</span></span>' +
        '<span class="c-date">' + esc(b.label) + '</span></button>';
    }).join('') + '</div>';

    if (animateGrow && !reduceMotion()) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          host.querySelectorAll('.c-stack').forEach(function (st) { st.style.height = st.getAttribute('data-h'); });
        });
      });
    }
    host.querySelectorAll('[data-bar]').forEach(function (el) {
      var b = bars[Number(el.getAttribute('data-bar'))];
      el.addEventListener('pointerenter', function () { showTip(el, b.tipTitle, b.total, b.steps, platSegs(b.plat)); });
      el.addEventListener('pointerleave', schedHideTip);
      el.addEventListener('focus', function () { showTip(el, b.tipTitle, b.total, b.steps, platSegs(b.plat)); });
      el.addEventListener('blur', schedHideTip);
    });
  }

  function cycleHeatMode() {
    heat.mode = HEAT_MODES[(HEAT_MODES.indexOf(heat.mode) + 1) % HEAT_MODES.length];
    heat.selectedKey = null;
    renderHeatmapAndBars(true);
  }

  /* ------------------------------------------------------------------ */
  /* Slide 3 — HUGE Vendor-Clustered SVG Donuts (188px diameter)         */
  /* ------------------------------------------------------------------ */
  var donutCleanup = null;
  var donutsEntered = false;
  var R_LG = 80, C_LG = 2 * Math.PI * R_LG;

  function donutArcs(groups, grand, animateFromZero) {
    var offset = 0, out = [];
    groups.forEach(function (v) {
      var arcLen = grand > 0 ? (v.value / grand) * C_LG : 0;
      var gap = Math.min(3.5, arcLen * 0.25), usable = Math.max(1, arcLen - gap);
      var visSum = v.ring.reduce(function (a, m) { return a + m.value; }, 0);
      var inner = v.ring.length > 1 ? Math.min(1.3, (usable * 0.14) / (v.ring.length - 1)) : 0;
      var budget = Math.max(1, usable - inner * Math.max(0, v.ring.length - 1));
      var cur = offset;
      v.ring.forEach(function (m, i) {
        var seg = Math.max(0.8, (m.value / visSum) * budget);
        var da = animateFromZero ? ('0 ' + C_LG.toFixed(2)) : (seg.toFixed(2) + ' ' + (C_LG - seg).toFixed(2));
        out.push('<circle class="donut-seg" data-seg-vendor="' + v.key + '" data-seg-model="' + esc(m.name) + '" data-da="' + seg.toFixed(2) + ' ' + (C_LG - seg).toFixed(2) + '" cx="100" cy="100" r="' + R_LG + '" style="stroke:' + m.color + '" stroke-dasharray="' + da + '" stroke-dashoffset="' + (-cur).toFixed(2) + '"/>');
        cur += seg + (i < v.ring.length - 1 ? inner : 0);
      });
      offset += arcLen;
    });
    return out.join('');
  }
  function vendorListHtml(spec) {
    return spec.groups.map(function (v) {
      return '<div class="dist-row is-vendor-row" data-vendor="' + v.key + '" tabindex="0">' +
        '<span class="dist-dot" style="background:' + v.swatch + '"></span>' +
        '<span class="dist-name">' + esc(v.label) + '</span>' +
        '<span class="dist-val">' + esc(spec.fmt(v.value)) + '</span>' +
        '<span class="dist-pct">' + v.pct.toFixed(1) + '%</span></div>';
    }).join('');
  }
  function drillListHtml(spec, vk) {
    var v = spec.groups.filter(function (g) { return g.key === vk; })[0];
    if (!v) return '';
    return '<div class="dist-drill-head" data-drill-back tabindex="0" title="' + esc(t('s.back')) + '">' +
      '<span class="dist-back" aria-hidden="true">‹</span><span class="dist-dot" style="background:' + v.swatch + '"></span>' +
      '<span class="dist-drill-vendor">' + esc(v.label) + '</span><span class="dist-val">' + esc(spec.fmt(v.value)) + '</span><span class="dist-pct">' + v.pct.toFixed(1) + '%</span></div>' +
      '<div class="dist-drill-rows">' + v.list.map(function (m) {
        return '<div class="dist-row is-model-row" data-vendor="' + v.key + '" data-model="' + esc(m.name) + '" title="' + esc(m.name) + '">' +
          '<span class="dist-dot" style="background:' + m.color + '"></span><span class="dist-name">' + esc(m.name) + '</span>' +
          '<span class="dist-val">' + esc(spec.fmt(m.value)) + '</span><span class="dist-pct">' + m.vendorPct.toFixed(1) + '%</span></div>';
      }).join('') + '</div>';
  }

  function renderDonuts(animateArcs) {
    var host = document.getElementById('dist-pair');
    if (!host) return;
    if (donutCleanup) donutCleanup();
    var tok = buildVendorGroups('token'), cost = buildVendorGroups('cost');
    var specs = [
      { id: 'dist-token', title: t('s.tokDist'), unit: t('s.tokUnit'), groups: tok.groups, grand: tok.grand, total: fmtCompact(tok.grand), fmt: fmtCompact, center: fmtCompact },
      { id: 'dist-cost', title: t('s.costDist'), unit: t('s.costUnit'), groups: cost.groups, grand: cost.grand, total: fmtUsdDonut(cost.grand), fmt: fmtUsd, center: fmtUsdDonut }
    ];
    host.innerHTML = specs.map(function (s) {
      return '<article id="' + s.id + '" class="card dist-card-lg"><div class="dist-head"><h3 class="dist-title">' + esc(s.title) + '</h3><span class="dist-unit">' + esc(s.unit) + '</span></div>' +
        '<div class="dist-body-lg"><div class="donut-wrap-lg"><svg class="donut-svg-lg" viewBox="0 0 200 200" aria-hidden="true">' +
        '<circle class="donut-track" cx="100" cy="100" r="' + R_LG + '"/>' + donutArcs(s.groups, s.grand, Boolean(animateArcs && !reduceMotion())) + '</svg>' +
        '<div class="donut-center"><span class="donut-big-lg">' + esc(s.total) + '</span><span class="donut-sub-lg"></span></div></div>' +
        '<div class="dist-list-lg">' + vendorListHtml(s) + '</div></div></article>';
    }).join('');

    var rts = specs.map(function (s) {
      var c = document.getElementById(s.id);
      return { spec: s, card: c, body: c.querySelector('.dist-body-lg'), list: c.querySelector('.dist-list-lg'), big: c.querySelector('.donut-big-lg'), sub: c.querySelector('.donut-sub-lg'), rendered: null };
    });
    var activeV = null, activeM = null, pinnedV = null, drilled = {}, leaveT = null, intentT = null;
    var cancelLeave = function () { clearTimeout(leaveT); leaveT = null; };
    var cancelIntent = function () { clearTimeout(intentT); intentT = null; };

    function syncPills() {
      var pg = document.getElementById('vendor-pills');
      if (!pg) return;
      var cur = activeV || 'all';
      pg.querySelectorAll('[data-vpill]').forEach(function (b) {
        var on = b.getAttribute('data-vpill') === cur;
        b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
      });
    }
    function resetAll(clearPin) {
      cancelLeave(); cancelIntent();
      if (clearPin) pinnedV = null;
      activeV = pinnedV; activeM = null; drilled = {};
      if (pinnedV) rts.forEach(function (o) { drilled[o.spec.id] = true; });
      sync();
    }
    function wire(rt) {
      if (rt.rendered === null) {
        rt.list.querySelectorAll('.is-vendor-row').forEach(function (row) {
          var vk = row.getAttribute('data-vendor');
          var enter = function () {
            cancelLeave(); cancelIntent();
            activeV = vk; activeM = null;
            rts.forEach(function (o) { if (o !== rt) drilled[o.spec.id] = true; });
            sync();
            intentT = setTimeout(function () { if (activeV === vk) { drilled[rt.spec.id] = true; sync(); } }, 240);
          };
          row.addEventListener('pointerenter', enter);
          row.addEventListener('focus', enter);
          row.addEventListener('pointerleave', cancelIntent);
          row.addEventListener('click', function () {
            cancelLeave(); cancelIntent();
            pinnedV = vk; activeV = vk; activeM = null;
            rts.forEach(function (o) { drilled[o.spec.id] = true; });
            sync();
          });
        });
      } else {
        var back = rt.list.querySelector('[data-drill-back]');
        if (back) {
          back.addEventListener('pointerenter', function () { cancelLeave(); activeM = null; sync(); });
          back.addEventListener('click', function (e) { e.stopPropagation(); resetAll(true); });
        }
        rt.list.querySelectorAll('.is-model-row').forEach(function (row) {
          row.addEventListener('pointerenter', function () {
            cancelLeave(); activeV = row.getAttribute('data-vendor'); activeM = row.getAttribute('data-model'); sync();
          });
        });
      }
    }
    function sync() {
      syncPills();
      rts.forEach(function (rt) {
        var want = activeV !== null && drilled[rt.spec.id] ? activeV : null;
        if (rt.rendered !== want) {
          rt.rendered = want;
          rt.list.classList.toggle('is-drilling', want !== null);
          rt.list.innerHTML = want !== null ? drillListHtml(rt.spec, want) : vendorListHtml(rt.spec);
          wire(rt);
        }
        var hl = activeV !== null;
        rt.card.classList.toggle('is-highlighting', hl);
        rt.card.classList.toggle('is-model-highlighting', hl && activeM !== null && want !== null);
        rt.card.querySelectorAll('.donut-seg').forEach(function (seg) {
          var mv = hl && seg.getAttribute('data-seg-vendor') === activeV;
          seg.classList.toggle('is-vendor-active', mv);
          seg.classList.toggle('is-model-active', mv && activeM !== null && seg.getAttribute('data-seg-model') === activeM);
        });
        if (rt.rendered === null) {
          rt.list.querySelectorAll('.is-vendor-row').forEach(function (r) { r.classList.toggle('is-active', hl && r.getAttribute('data-vendor') === activeV); });
        } else {
          rt.list.querySelectorAll('.is-model-row').forEach(function (r) { r.classList.toggle('is-active', activeM !== null && r.getAttribute('data-model') === activeM); });
        }
        // Strictly numeric + % center
        if (!hl) { rt.big.textContent = rt.spec.total; rt.sub.textContent = ''; }
        else {
          var g = rt.spec.groups.filter(function (x) { return x.key === activeV; })[0];
          var m = activeM && g ? g.list.filter(function (x) { return x.name === activeM; })[0] : null;
          if (m) { rt.big.textContent = rt.spec.center(m.value); rt.sub.textContent = m.globalPct.toFixed(1) + '%'; }
          else if (g) { rt.big.textContent = rt.spec.center(g.value); rt.sub.textContent = g.pct.toFixed(1) + '%'; }
        }
      });
    }

    rts.forEach(function (rt) {
      wire(rt);
      rt.card.querySelectorAll('.donut-seg').forEach(function (seg) {
        seg.addEventListener('pointerenter', function () {
          cancelLeave(); cancelIntent();
          activeV = seg.getAttribute('data-seg-vendor'); activeM = seg.getAttribute('data-seg-model');
          rts.forEach(function (o) { drilled[o.spec.id] = true; }); sync();
        });
        seg.addEventListener('click', function () {
          pinnedV = seg.getAttribute('data-seg-vendor'); activeV = pinnedV; activeM = null;
          rts.forEach(function (o) { drilled[o.spec.id] = true; }); sync();
        });
      });
      rt.body.addEventListener('pointerenter', cancelLeave);
      rt.body.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        cancelLeave(); leaveT = setTimeout(function () { resetAll(false); }, 110);
      });
    });

    // Vendor pills (touch/desktop instant switch)
    var pg = document.getElementById('vendor-pills');
    var onPill = function (e) {
      var btn = e.target.closest && e.target.closest('[data-vpill]');
      if (!btn) return;
      var v = btn.getAttribute('data-vpill');
      if (v === 'all') resetAll(true);
      else {
        cancelLeave(); cancelIntent();
        pinnedV = v; activeV = v; activeM = null;
        rts.forEach(function (o) { drilled[o.spec.id] = true; });
        sync();
      }
    };
    var onEsc = function (e) { if (e.key === 'Escape' && (activeV || pinnedV)) resetAll(true); };
    if (pg) pg.addEventListener('click', onPill);
    document.addEventListener('keydown', onEsc);
    donutCleanup = function () {
      if (pg) pg.removeEventListener('click', onPill);
      document.removeEventListener('keydown', onEsc);
      cancelLeave(); cancelIntent();
    };
  }
  function animateDonutArcs() {
    document.querySelectorAll('#dist-pair .donut-seg').forEach(function (seg) {
      seg.setAttribute('stroke-dasharray', seg.getAttribute('data-da'));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Magnetic Slide-by-Slide Navigation                                  */
  /* ------------------------------------------------------------------ */
  var slides = [];
  var activeSlide = 0;
  var wheelLockUntil = 0;

  function setActiveSlideUi(idx) {
    activeSlide = idx;
    document.querySelectorAll('.rail-tick').forEach(function (tick) {
      var on = Number(tick.getAttribute('data-slide-jump')) === idx;
      tick.classList.toggle('is-active', on);
      if (on) tick.setAttribute('aria-current', 'true'); else tick.removeAttribute('aria-current');
    });
    document.querySelectorAll('.nav-links a[data-slide-jump]').forEach(function (a) {
      a.classList.toggle('is-active', Number(a.getAttribute('data-slide-jump')) === idx);
    });
  }

  function triggerSlideEntry(idx) {
    var sec = slides[idx];
    if (!sec) return;
    sec.classList.add('is-entered');
    if (idx === 1 && !quotaEntered) {
      quotaEntered = true;
      requestAnimationFrame(function () { setTimeout(animateQuotaFill, 80); });
    }
    if (idx === 3 && !donutsEntered) {
      donutsEntered = true;
      requestAnimationFrame(function () { setTimeout(animateDonutArcs, 80); });
    }
  }

  function goToSlide(idx, instant) {
    idx = Math.max(0, Math.min(slides.length - 1, idx));
    hideTip();
    setActiveSlideUi(idx);
    triggerSlideEntry(idx);
    var target = slides[idx];
    if (!target) return;
    var top = isSnapDesktop() ? target.offsetTop : Math.max(0, target.offsetTop - 56);
    window.scrollTo({ top: top, behavior: (instant || reduceMotion()) ? 'auto' : 'smooth' });
  }

  function bindSlides() {
    slides = Array.prototype.slice.call(document.querySelectorAll('.slide[data-slide]'));
    document.querySelectorAll('[data-slide-jump]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        var idx = Number(el.getAttribute('data-slide-jump'));
        wheelLockUntil = Date.now() + 620;
        goToSlide(idx, false);
      });
    });

    // Intersection observer for slide entry + active rail sync
    if (typeof IntersectionObserver !== 'undefined') {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var idx = Number(en.target.getAttribute('data-slide'));
          if (en.isIntersecting) {
            triggerSlideEntry(idx);
            if (en.intersectionRatio >= 0.45) setActiveSlideUi(idx);
          }
        });
      }, { threshold: [0.18, 0.45, 0.65] });
      slides.forEach(function (s) { io.observe(s); });
    } else {
      slides.forEach(function (_, i) { triggerSlideEntry(i); });
    }

    // Gentle debounced wheel snap assist on desktop only
    window.addEventListener('wheel', function (e) {
      if (!isSnapDesktop()) return;
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaY) < 18) return;
      // Respect scrollable inner containers if they actually scroll vertically
      var sc = e.target && e.target.closest && e.target.closest('.dist-drill-rows');
      if (sc && sc.scrollHeight > sc.clientHeight) {
        if ((e.deltaY > 0 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 1) || (e.deltaY < 0 && sc.scrollTop > 0)) return;
      }
      e.preventDefault();
      var now = Date.now();
      if (now < wheelLockUntil) return;
      var next = activeSlide + (e.deltaY > 0 ? 1 : -1);
      if (next >= 0 && next < slides.length) {
        wheelLockUntil = now + 620;
        goToSlide(next, false);
      }
    }, { passive: false });

    // Keyboard slide navigation on desktop
    window.addEventListener('keydown', function (e) {
      if (!isSnapDesktop()) return;
      var tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A')) {
        e.preventDefault(); wheelLockUntil = Date.now() + 500; goToSlide(activeSlide + 1, false);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault(); wheelLockUntil = Date.now() + 500; goToSlide(activeSlide - 1, false);
      } else if (e.key === 'Home') {
        e.preventDefault(); goToSlide(0, false);
      } else if (e.key === 'End') {
        e.preventDefault(); goToSlide(slides.length - 1, false);
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Copy & OS Tabs                                                      */
  /* ------------------------------------------------------------------ */
  function bindInstall() {
    document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-copy-target'));
        if (!target) return;
        var clone = target.cloneNode(true);
        clone.querySelectorAll('.prompt').forEach(function (p) { p.remove(); });
        var text = (clone.textContent || '').replace(/\u00a0/g, ' ').trim();
        var done = function () {
          btn.classList.add('is-copied');
          var lbl = btn.querySelector('[data-copy-label]');
          if (lbl) lbl.textContent = t('inst.copied');
          clearTimeout(btn._t);
          btn._t = setTimeout(function () { btn.classList.remove('is-copied'); if (lbl) lbl.textContent = t('inst.copy'); }, 1800);
        };
        var fb = function () {
          var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.left = '-9999px';
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); } catch (err) {}
          document.body.removeChild(ta); done();
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fb);
        else fb();
      });
    });
    document.querySelectorAll('[data-os-tab]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var os = tab.getAttribute('data-os-tab');
        document.querySelectorAll('[data-os-tab]').forEach(function (x) {
          var on = x === tab; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
        });
        document.querySelectorAll('[data-os-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-os-panel') !== os; });
        var cb = document.getElementById('copy-install-btn');
        if (cb) cb.setAttribute('data-copy-target', 'cmd-' + os);
      });
    });
    if (/Win/i.test(navigator.platform || '') || /Windows/i.test(navigator.userAgent || '')) {
      var wt = document.querySelector('[data-os-tab="win"]'); if (wt) wt.click();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  function renderAllInteractive(instant) {
    renderKpis(instant);
    renderOverviewMinis();
    renderQuotas(false);
    renderHeatmapAndBars(false);
    renderDonuts(!donutsEntered);
  }

  function boot() {
    applyI18n();
    setTheme(currentTheme(), false);
    renderAllInteractive(false);
    bindSlides();
    bindInstall();

    // KPI toggles
    [['kpi-token', 'token'], ['kpi-cost', 'cost']].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (!el) return;
      var tog = function () { kpi[pair[1]] = kpi[pair[1]] === 'all' ? 'today' : 'all'; renderKpis(false); };
      el.addEventListener('click', tog);
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
    });

    // Scenario switcher (Slide 1)
    var sw = document.getElementById('scenario-switcher');
    if (sw) sw.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-scenario]');
      if (!btn) return;
      activeScenario = btn.getAttribute('data-scenario');
      sw.querySelectorAll('[data-scenario]').forEach(function (b) {
        var on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
      });
      renderQuotas(true);
      renderOverviewMinis();
    });

    // Heatmap cycling (Slide 2)
    var hmCard = document.getElementById('heatmap-card');
    if (hmCard) {
      hmCard.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('#hm-mode button')) return;
        cycleHeatMode();
      });
      hmCard.addEventListener('keydown', function (e) {
        if (e.target !== hmCard) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleHeatMode(); }
      });
    }
    var hmMode = document.getElementById('hm-mode');
    if (hmMode) hmMode.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-mode]');
      if (!b) return;
      e.stopPropagation();
      heat.mode = b.getAttribute('data-mode'); heat.selectedKey = null;
      renderHeatmapAndBars(true);
    });
    var barTog = document.getElementById('bar-mode-toggle');
    if (barTog) barTog.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-bar-mode]');
      if (!b) return;
      heat.barMode = b.getAttribute('data-bar-mode');
      renderStackedBars(true);
    });

    // Theme & Language toggles
    var tb = document.getElementById('theme-toggle');
    if (tb) tb.addEventListener('click', function () { setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true); });
    var lb = document.getElementById('lang-toggle');
    if (lb) lb.addEventListener('click', function () {
      lang = lang === 'zh' ? 'en' : 'zh';
      try { localStorage.setItem('tm-lang', lang); } catch (e) {}
      applyI18n();
      renderKpis(true);
      renderOverviewMinis();
      renderQuotas(false);
      renderHeatmapAndBars(false);
      renderDonuts(false);
      document.querySelectorAll('[data-copy-label]').forEach(function (l) { l.textContent = t('inst.copy'); });
    });

    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });

    root.classList.remove('i18n-pending');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
