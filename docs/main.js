/* Token Maxxing — landing page runtime
 * Interactive product stage with 100% synthetic demo data (no network, no personal data).
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotionMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduceMotion() { return Boolean(reduceMotionMq && reduceMotionMq.matches); }

  /* ------------------------------------------------------------------ */
  /* i18n                                                                */
  /* ------------------------------------------------------------------ */
  var I18N = {
    en: {
      'meta.title': 'Token Maxxing — Live AI CLI quotas, tokens & cost in one local dashboard',
      'nav.features': 'Features',
      'nav.platforms': 'Platforms',
      'nav.install': 'Install',
      'nav.theme': 'Toggle color theme',
      'nav.lang': 'Switch language',
      'hero.eyebrow': 'Antigravity MCP App · Open source',
      'hero.title': 'Every AI CLI quota,<br>token and dollar.<br><span class="hl">One local glance.</span>',
      'hero.pitch': 'Live 5-hour, weekly and monthly quotas for Antigravity, Codex, Claude Code and Kimi, read with zero-token probes. Your logs never leave the machine.',
      'hero.ctaInstall': 'Install in 30 seconds',
      'hero.ctaGithub': 'View on GitHub',
      'hero.meta': 'MIT · Node 20+ · No account, no telemetry',
      'stage.hint': 'Live demo with sample data — try it',
      'stage.tipKpi': 'Click a number card',
      'stage.tipHeat': 'Click blank heatmap space',
      'stage.tipDonut': 'Hover a vendor',
      'feat.kicker': 'What you get',
      'feat.title': 'Four views. Everything that matters.',
      'feat.q.title': 'Live quotas, liquid-filled',
      'feat.q.body': 'Each CLI name fills like a bucket with its remaining 5-hour quota. Weekly and monthly windows sit underneath with exact reset countdowns.',
      'feat.h.title': 'A heatmap with three zoom levels',
      'feat.h.body': 'Click empty space to move from days to weeks to months. Hover any cell for a per-platform breakdown; click it to focus the whole dashboard on that range.',
      'feat.d.title': 'Token & cost, grouped by vendor',
      'feat.d.body': 'Kimi, GPT, Gemini, Claude and DeepSeek each get their own color family. Hover one to grey out the rest and drill into its models in place.',
      'feat.p.title': 'Local-first. Zero tokens spent.',
      'feat.p.body': 'Quotas come from the same read-only endpoints your CLIs already call. Usage is parsed from session logs on disk. Nothing is uploaded, nothing is billed.',
      'feat.p.l1': 'Credentials are read in place and never copied or sent elsewhere',
      'feat.p.l2': 'Usage comes from local CLI session logs',
      'feat.p.l3': 'Cost is an API-equivalent estimate from public prices',
      'feat.shotAlt.quota': 'Token Maxxing quota cards with liquid-filled CLI names',
      'feat.shotAlt.heat': 'Token Maxxing heatmap in day, week and month modes',
      'feat.shotAlt.donut': 'Token Maxxing vendor donut with Claude highlighted and its models listed',
      'plat.kicker': 'Supported CLIs',
      'plat.title': 'Four CLIs, one panel.',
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
      'plat.note': 'DeepSeek and other models used through these CLIs show up in the vendor donuts automatically.',
      'inst.kicker': 'Quick install',
      'inst.title': 'Up and running in 30 seconds.',
      'inst.body': 'Clone into your Antigravity plugins folder, install, build. Then enable Token Maxxing in Settings → Plugins and ask for your dashboard.',
      'inst.s1': 'Clone & build',
      'inst.s2': 'Enable the plugin in Antigravity',
      'inst.s3': 'Ask: “Open Token Maxxing”',
      'inst.copy': 'Copy',
      'inst.copied': 'Copied',
      'inst.req': 'Requires Node.js 20+ and at least one supported CLI signed in.',
      'foot.tag': 'Local-first AI CLI usage dashboard.',
      'foot.license': 'MIT License',
      'foot.source': 'Source',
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
      's.heatAria': 'Token heatmap. Click blank space to change zoom level.',
      's.tokDist': 'Token share',
      's.costDist': 'Cost share',
      's.back': 'Back to vendors',
      's.live': 'Live',
      's.left': 'left',
      's.q5h': '5-hour',
      's.qweek': 'Weekly',
      's.qmonth': 'Monthly',
      's.calls': 'calls',
      's.noData': 'No usage',
      's.fill': '5h remaining',
      'r.d': 'd', 'r.h': 'h', 'r.m': 'm', 'r.in': 'Resets in ',
      'stage.window': 'Token Maxxing'
    },
    zh: {
      'meta.title': 'Token Maxxing — 一眼看清所有 AI CLI 的额度、Token 与费用',
      'nav.features': '功能',
      'nav.platforms': '平台',
      'nav.install': '安装',
      'nav.theme': '切换明暗主题',
      'nav.lang': '切换语言',
      'hero.eyebrow': 'Antigravity MCP App · 开源',
      'hero.title': '所有 AI CLI 的额度、<br>Token 与费用，<br><span class="hl">本地一屏看清。</span>',
      'hero.pitch': '以 0 Token 探针实时读取 Antigravity、Codex、Claude Code 与 Kimi 的 5 小时、周、月额度。日志与凭据始终留在本机。',
      'hero.ctaInstall': '30 秒安装',
      'hero.ctaGithub': '在 GitHub 查看',
      'hero.meta': 'MIT · Node 20+ · 无需账号，无遥测',
      'stage.hint': '示例数据实时演示，可直接上手',
      'stage.tipKpi': '点击数字卡片',
      'stage.tipHeat': '点击热力图空白处',
      'stage.tipDonut': '悬停任一厂商',
      'feat.kicker': '核心功能',
      'feat.title': '四个视图，只放真正重要的。',
      'feat.q.title': '实时额度，液面填充',
      'feat.q.body': '每个 CLI 的名字就是一只水桶，按 5 小时剩余额度自下而上填充；周额度、月额度紧随其下，附精确的刷新倒计时。',
      'feat.h.title': '三档缩放的热力图',
      'feat.h.body': '点击空白处，在日、周、月之间切换。悬停任一格查看各平台拆分，点击即可让整个画板聚焦到该时段。',
      'feat.d.title': '按厂商聚类的 Token 与费用',
      'feat.d.body': 'Kimi、GPT、Gemini、Claude、DeepSeek 各有一组色系。悬停某个厂商，其余变灰，并在原位展开它的模型明细。',
      'feat.p.title': '本地优先，0 Token 消耗',
      'feat.p.body': '额度来自各 CLI 本就在调用的只读接口，用量解析自本机会话日志。不上传任何内容，也不产生任何计费。',
      'feat.p.l1': '凭据原地读取，从不复制或外发',
      'feat.p.l2': '用量来自本地 CLI 会话日志',
      'feat.p.l3': '费用按公开 API 单价估算',
      'feat.shotAlt.quota': 'Token Maxxing 额度卡片，CLI 名称按剩余额度液面填充',
      'feat.shotAlt.heat': 'Token Maxxing 热力图的日、周、月三种模式',
      'feat.shotAlt.donut': 'Token Maxxing 厂商环形图，Claude 高亮并展开模型明细',
      'plat.kicker': '支持的 CLI',
      'plat.title': '四个 CLI，一块面板。',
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
      'inst.kicker': '快速安装',
      'inst.title': '30 秒即可跑起来。',
      'inst.body': '克隆到 Antigravity 插件目录，安装依赖并构建；随后在 设置 → 插件 中启用 Token Maxxing，直接让它打开画板。',
      'inst.s1': '克隆并构建',
      'inst.s2': '在 Antigravity 中启用插件',
      'inst.s3': '对它说：“打开 Token Maxxing”',
      'inst.copy': '复制',
      'inst.copied': '已复制',
      'inst.req': '需要 Node.js 20+，并至少登录一个受支持的 CLI。',
      'foot.tag': '本地优先的 AI CLI 用量画板。',
      'foot.license': 'MIT 许可',
      'foot.source': '源码',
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
      's.heatAria': 'Token 热力图。点击空白处切换缩放级别。',
      's.tokDist': 'Token 分布',
      's.costDist': '费用分布',
      's.back': '返回厂商总览',
      's.live': '在线',
      's.left': '剩余',
      's.q5h': '5小时额度',
      's.qweek': '周额度',
      's.qmonth': '月额度',
      's.calls': '次调用',
      's.noData': '无消耗记录',
      's.fill': '5h 额度剩余',
      'r.d': '天 ', 'r.h': '小时 ', 'r.m': '分', 'r.in': '',
      'stage.window': 'Token Maxxing'
    }
  };

  var lang = root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en';
  function t(key) {
    var d = I18N[lang];
    return d && d[key] != null ? d[key] : (I18N.en[key] != null ? I18N.en[key] : key);
  }

  function applyI18n() {
    root.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
    root.setAttribute('data-lang', lang);
    document.title = t('meta.title');
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var p = pair.split(':');
        if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });
    var langBtn = document.getElementById('lang-toggle');
    if (langBtn) langBtn.setAttribute('aria-pressed', String(lang === 'zh'));
  }

  /* ------------------------------------------------------------------ */
  /* Theme                                                               */
  /* ------------------------------------------------------------------ */
  function currentTheme() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function setTheme(next, persist) {
    root.setAttribute('data-theme', next);
    if (persist) { try { localStorage.setItem('tm-theme', next); } catch (e) { /* ignore */ } }
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.setAttribute('aria-pressed', String(next === 'dark'));
  }
  if (window.matchMedia) {
    var schemeMq = window.matchMedia('(prefers-color-scheme: dark)');
    var onScheme = function (e) {
      var stored = null;
      try { stored = localStorage.getItem('tm-theme'); } catch (err) { /* ignore */ }
      if (!stored) setTheme(e.matches ? 'dark' : 'light', false);
    };
    if (schemeMq.addEventListener) schemeMq.addEventListener('change', onScheme);
    else if (schemeMq.addListener) schemeMq.addListener(onScheme);
  }

  /* ------------------------------------------------------------------ */
  /* Formatting helpers                                                  */
  /* ------------------------------------------------------------------ */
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
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WD_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function monthLabel(m) { return lang === 'zh' ? (m + 1) + '月' : MONTHS_EN[m]; }
  function fmtDayTitle(d) {
    return lang === 'zh'
      ? (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WD_ZH[d.getDay()]
      : WD_EN[d.getDay()] + ', ' + MONTHS_EN[d.getMonth()] + ' ' + d.getDate();
  }
  function fmtShort(d) {
    return lang === 'zh' ? (d.getMonth() + 1) + '/' + d.getDate() : MONTHS_EN[d.getMonth()] + ' ' + d.getDate();
  }
  function fmtCountdown(ms) {
    var mins = Math.max(1, Math.floor(ms / 60000));
    var days = Math.floor(mins / 1440);
    var hours = Math.floor((mins % 1440) / 60);
    var rem = mins % 60;
    var s;
    if (lang === 'zh') {
      s = days > 0 ? days + '天 ' + hours + '小时后刷新' : hours > 0 ? hours + '小时 ' + rem + '分后刷新' : rem + '分钟后刷新';
    } else {
      s = 'Resets in ' + (days > 0 ? days + 'd ' + hours + 'h' : hours > 0 ? hours + 'h ' + rem + 'm' : rem + 'm');
    }
    return s;
  }
  function fmtClock(d) {
    return (d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /* ------------------------------------------------------------------ */
  /* Synthetic demo dataset (seeded, deterministic per calendar day)    */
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

  var DATA = (function buildData() {
    var rand = mulberry32(20261224);
    var byDay = new Map();
    var all = { total: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } };
    for (var i = HISTORY_DAYS; i >= 0; i--) {
      var d = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - i);
      var dow = d.getDay();
      var weekend = dow === 0 || dow === 6;
      var progress = 1 - i / HISTORY_DAYS; // usage ramps up over time
      var zeroChance = (weekend ? 0.32 : 0.07) + (1 - progress) * 0.12;
      var r = rand();
      var total = 0;
      if (i === 0) {
        total = 38204117;
      } else if (r > zeroChance) {
        var base = 4.2e6 + progress * progress * 24e6;
        var noise = Math.exp((rand() - 0.5) * 1.5);
        total = Math.round(base * noise * (weekend ? 0.42 : 1));
      }
      var mix = {
        antigravity: 0.30 + rand() * 0.2,
        codex: 0.20 + rand() * 0.14,
        claude: 0.14 + rand() * 0.12,
        kimi: 0.05 + rand() * 0.08
      };
      var mixSum = mix.antigravity + mix.codex + mix.claude + mix.kimi;
      var plat = {};
      PLATFORM_KEYS.forEach(function (k) { plat[k] = Math.round((total * mix[k]) / mixSum); });
      var steps = total > 0 ? Math.round(total / (52000 + rand() * 30000)) : 0;
      byDay.set(dateKey(d), { date: d, total: total, steps: steps, plat: plat });
      all.total += total;
      all.steps += steps;
      PLATFORM_KEYS.forEach(function (k) { all.plat[k] += plat[k]; });
    }
    var todayRow = byDay.get(dateKey(TODAY));

    // Hourly profile for today's sparkline
    var hourly = [];
    var hrW = [0, 0, 0, 0, 0, 0, 0, 0.3, 0.9, 1.6, 2.1, 1.8, 0.6, 1.1, 2.3, 2.6, 2.2, 1.4, 0.7, 1.2, 1.7, 1.0, 0.4, 0.1];
    var lastHour = Math.max(9, NOW.getHours());
    var wSum = 0;
    for (var h = 0; h <= lastHour; h++) wSum += hrW[h];
    for (var h2 = 0; h2 <= lastHour; h2++) hourly.push(Math.round((todayRow.total * hrW[h2]) / wSum));

    return { byDay: byDay, all: all, today: todayRow, hourly: hourly };
  })();

  // Model catalogue (generic public model families; share of all-time tokens + blended $/M tokens)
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
    claude: { label: 'Claude', swatch: 'var(--vc-claude-1)', shades: ['var(--vc-claude-0)', 'var(--vc-claude-2)', 'var(--vc-claude-4)'] },
    gpt: { label: 'GPT', swatch: 'var(--vc-gpt-2)', shades: ['var(--vc-gpt-0)', 'var(--vc-gpt-3)', 'var(--vc-gpt-5)'] },
    gemini: { label: 'Gemini', swatch: 'var(--vc-gemini-1)', shades: ['var(--vc-gemini-0)', 'var(--vc-gemini-2)', 'var(--vc-gemini-4)'] },
    deepseek: { label: 'DeepSeek', swatch: 'var(--vc-deepseek-0)', shades: ['var(--vc-deepseek-0)', 'var(--vc-deepseek-2)'] },
    kimi: { label: 'Kimi', swatch: 'var(--vc-kimi-0)', shades: ['var(--vc-kimi-0)', 'var(--vc-kimi-2)'] }
  };

  var COST_ALL = 0;
  var MODEL_ROWS = MODELS.map(function (m) {
    var tokens = Math.round(DATA.all.total * m.share);
    var cost = (tokens / 1e6) * m.rate;
    COST_ALL += cost;
    return { name: m.name, vendor: m.vendor, tier: m.tier, tokens: tokens, cost: cost, color: VENDOR_META[m.vendor].shades[m.tier] };
  });
  var BLENDED_RATE = COST_ALL / (DATA.all.total / 1e6);
  var COST_TODAY = (DATA.today.total / 1e6) * BLENDED_RATE * 1.07;

  // Quotas — reset times relative to page load
  var MIN = 60000, HOUR = 3600000, DAY = 86400000;
  var QUOTAS = [
    { name: 'Antigravity', brand: 'brand-agy', plan: 'PRO', buckets: [
      { w: 'weekly', pct: 63.4, reset: 3 * DAY + 7 * HOUR + 12 * MIN },
      { w: '5h', pct: 72.0, reset: 2 * HOUR + 14 * MIN }
    ] },
    { name: 'ChatGPT', brand: 'brand-chatgpt', plan: 'PLUS', buckets: [
      { w: 'weekly', pct: 58.0, reset: 4 * DAY + 19 * HOUR },
      { w: '5h', pct: 41.0, reset: 3 * HOUR + 41 * MIN }
    ] },
    { name: 'Claude', brand: 'brand-claude', plan: 'PRO', buckets: [
      { w: 'weekly', pct: 46.5, reset: 2 * DAY + 5 * HOUR + 30 * MIN },
      { w: '5h', pct: 18.0, reset: 52 * MIN }
    ] },
    { name: 'Kimi', brand: 'brand-kimi', plan: 'PRO', buckets: [
      { w: 'monthly', pct: 64.2, reset: 11 * DAY + 3 * HOUR },
      { w: '5h', pct: 88.0, reset: 4 * HOUR + 6 * MIN }
    ] }
  ];

  /* ------------------------------------------------------------------ */
  /* Split-flap board (ported from the plugin's KPI card)               */
  /* ------------------------------------------------------------------ */
  function randomDigitExcluding() {
    var ex = Array.prototype.slice.call(arguments);
    var pool = '0123456789'.split('').filter(function (d) { return ex.indexOf(d) === -1; });
    return pool[Math.floor(Math.random() * pool.length)] || '0';
  }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function SplitFlap(el) { this.el = el; this.text = ''; this.timers = []; }
  SplitFlap.prototype.clear = function () { this.timers.forEach(clearTimeout); this.timers = []; };
  SplitFlap.prototype.tile = function (ch) {
    var s = document.createElement('span');
    s.className = 'flap-tile';
    s.setAttribute('aria-hidden', 'true');
    s.dataset.digit = ch;
    s.innerHTML = '<span class="flap-rest">' + ch + '</span>' +
      '<span class="flap-half flap-top"><span>' + ch + '</span></span>' +
      '<span class="flap-half flap-bottom"><span>' + ch + '</span></span>' +
      '<span class="flap-half flap-leaf-top"><span>' + ch + '</span></span>' +
      '<span class="flap-half flap-leaf-bottom"><span>' + ch + '</span></span>';
    return s;
  };
  SplitFlap.prototype.setStatic = function (tile, ch) {
    tile.dataset.digit = ch;
    tile.classList.remove('is-flipping');
    tile.querySelector('.flap-rest').textContent = ch;
    tile.querySelectorAll('.flap-half > span').forEach(function (sp) { sp.textContent = ch; });
  };
  SplitFlap.prototype.flipOnce = function (tile, from, to, half, done) {
    var self = this;
    var rest = tile.querySelector('.flap-rest');
    var top = tile.querySelector('.flap-top > span');
    var bottom = tile.querySelector('.flap-bottom > span');
    var leafT = tile.querySelector('.flap-leaf-top > span');
    var leafB = tile.querySelector('.flap-leaf-bottom > span');
    tile.style.setProperty('--flip-half', half + 'ms');
    top.textContent = to; bottom.textContent = from; leafT.textContent = from; leafB.textContent = to;
    tile.classList.remove('is-flipping');
    void tile.offsetWidth;
    tile.classList.add('is-flipping');
    this.timers.push(setTimeout(function () {
      rest.textContent = to; bottom.textContent = to; leafT.textContent = to;
      tile.dataset.digit = to;
      tile.classList.remove('is-flipping');
      done();
    }, half * 2 + 12));
    void self;
  };
  SplitFlap.prototype.sequence = function (tile, steps, delay) {
    var self = this;
    var half = 200 + Math.floor(Math.random() * 60);
    this.timers.push(setTimeout(function () {
      var idx = 0;
      var next = function () {
        if (idx >= steps.length - 1) return;
        var from = steps[idx], to = steps[idx + 1];
        idx += 1;
        self.flipOnce(tile, from, to, half, function () {
          if (idx < steps.length - 1) self.timers.push(setTimeout(next, 60));
        });
      };
      next();
    }, delay));
  };
  SplitFlap.prototype.update = function (value, opts) {
    opts = opts || {};
    var next = fmtExact(value);
    var prev = this.text;
    this.el.setAttribute('aria-label', next);
    if (prev === next) return;
    this.clear();
    var first = prev === '';
    var prevD = prev.replace(/\D/g, '');
    var nextD = next.replace(/\D/g, '');
    var tiles = Array.prototype.slice.call(this.el.querySelectorAll('.flap-tile'));
    if (!(prev.length === next.length && tiles.length === nextD.length)) {
      this.el.innerHTML = '';
      tiles = [];
      var di = 0;
      for (var c = 0; c < next.length; c++) {
        var ch = next[c];
        if (ch >= '0' && ch <= '9') {
          var fromRight = nextD.length - 1 - di;
          var pp = prevD.length - 1 - fromRight;
          var t0 = this.tile(!first && pp >= 0 ? prevD[pp] : ch);
          this.el.appendChild(t0);
          tiles.push(t0);
          di++;
        } else {
          var sep = document.createElement('span');
          sep.className = 'flap-sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = ch;
          this.el.appendChild(sep);
        }
      }
    }
    this.text = next;
    var self = this;
    if (reduceMotion() || opts.instant) {
      tiles.forEach(function (tl, i) { self.setStatic(tl, nextD[i]); });
      return;
    }
    var jobs = [];
    if (first) {
      var idxs = shuffle(tiles.map(function (_, i) { return i; }));
      idxs.slice(0, Math.max(3, Math.ceil(idxs.length * 0.55))).forEach(function (i) {
        var start = randomDigitExcluding(nextD[i]);
        self.setStatic(tiles[i], start);
        jobs.push({ i: i, from: start, to: nextD[i], hops: Math.random() < 0.45 ? 2 : 1 });
      });
    } else {
      tiles.forEach(function (tl, i) {
        var cur = tl.dataset.digit || '0';
        if (cur !== nextD[i]) {
          var r = Math.random();
          jobs.push({ i: i, from: cur, to: nextD[i], hops: r < 0.4 ? 1 : r < 0.85 ? 2 : 3 });
        }
      });
    }
    shuffle(jobs).forEach(function (j, order) {
      var steps = [j.from], last = j.from;
      for (var h = 1; h < j.hops; h++) { var mid = randomDigitExcluding(last, j.to); steps.push(mid); last = mid; }
      steps.push(j.to);
      self.sequence(tiles[j.i], steps, order * 70 + Math.floor(Math.random() * 60));
    });
  };

  /* ------------------------------------------------------------------ */
  /* KPI cards                                                           */
  /* ------------------------------------------------------------------ */
  var kpi = { token: 'all', cost: 'all' };
  var flap = null;

  function sparkSvg(vals, gradId, stroke) {
    var run = 0;
    var cum = vals.map(function (v) { run += v; return run; });
    if (cum.length < 2) cum.unshift(0);
    var W = 200, H = 24, pt = 2.5, pb = 2;
    var max = Math.max.apply(null, cum.concat([0]));
    var pts = cum.map(function (v, i) {
      return [(i / (cum.length - 1)) * W, max > 0 ? pt + (1 - v / max) * (H - pt - pb) : H - pb];
    });
    var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var area = 'M ' + pts[0][0].toFixed(1) + ' ' + H + ' ' +
      pts.map(function (p) { return 'L ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ') +
      ' L ' + pts[pts.length - 1][0].toFixed(1) + ' ' + H + ' Z';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + stroke + '" stop-opacity="0.24"/>' +
      '<stop offset="100%" stop-color="' + stroke + '" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#' + gradId + ')"/>' +
      '<polyline points="' + line + '" fill="none" stroke="' + stroke + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  }

  function dailySeries() {
    var out = [];
    DATA.byDay.forEach(function (row) { out.push(row.total); });
    return out;
  }

  function renderKpis(instant) {
    var tokCard = document.getElementById('kpi-token');
    var costCard = document.getElementById('kpi-cost');
    if (!tokCard || !costCard) return;
    var isTodayTok = kpi.token === 'today';
    var isTodayCost = kpi.cost === 'today';

    document.getElementById('kpi-token-label').textContent = t(isTodayTok ? 's.tokToday' : 's.tokAll');
    var plat = isTodayTok ? DATA.today.plat : DATA.all.plat;
    document.getElementById('kpi-token-sub').innerHTML =
      '<span>AGY <strong>' + fmtCompact1(plat.antigravity) + '</strong></span>' +
      '<span>Codex <strong>' + fmtCompact1(plat.codex) + '</strong></span>' +
      '<span>Claude <strong>' + fmtCompact1(plat.claude) + '</strong></span>' +
      '<span>Kimi <strong>' + fmtCompact1(plat.kimi) + '</strong></span>';
    if (!flap) flap = new SplitFlap(document.getElementById('kpi-token-flap'));
    flap.update(isTodayTok ? DATA.today.total : DATA.all.total, { instant: instant });
    document.getElementById('kpi-token-spark').innerHTML =
      sparkSvg(isTodayTok ? DATA.hourly : dailySeries(), 'g-tok', 'var(--accent)');
    tokCard.setAttribute('aria-pressed', String(isTodayTok));
    tokCard.setAttribute('title', t(isTodayTok ? 's.flipHintToday' : 's.flipHintAll'));

    var cost = isTodayCost ? COST_TODAY : COST_ALL;
    var steps = isTodayCost ? DATA.today.steps : DATA.all.steps;
    document.getElementById('kpi-cost-label').textContent = t(isTodayCost ? 's.costToday' : 's.costAll');
    var valEl = document.getElementById('kpi-cost-val');
    var newText = fmtUsd(cost);
    if (valEl.textContent !== newText) {
      valEl.textContent = newText;
      if (!instant && !reduceMotion()) {
        valEl.classList.remove('is-swap');
        void valEl.offsetWidth;
        valEl.classList.add('is-swap');
      }
    }
    document.getElementById('kpi-cost-meta').innerHTML =
      '<span>' + esc(t('s.avg')) + ' <strong>' + fmtUsd(cost / Math.max(1, steps)) + '</strong></span>' +
      '<span>' + fmtExact(steps) + ' ' + esc(t('s.calls')) + '</span>';
    document.getElementById('kpi-cost-spark').innerHTML =
      sparkSvg(isTodayCost ? DATA.hourly : dailySeries(), 'g-cost', 'var(--ok)');
    costCard.setAttribute('aria-pressed', String(isTodayCost));
    costCard.setAttribute('title', t(isTodayCost ? 's.flipHintToday' : 's.flipHintAll'));
  }

  function bindKpis() {
    [['kpi-token', 'token'], ['kpi-cost', 'cost']].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (!el) return;
      var toggle = function () {
        kpi[pair[1]] = kpi[pair[1]] === 'all' ? 'today' : 'all';
        renderKpis(false);
      };
      el.addEventListener('click', toggle);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Tooltip                                                             */
  /* ------------------------------------------------------------------ */
  var tipEl = null;
  var tipHideTimer = null;
  var tipAnchor = null;
  function showTip(anchor, title, total, steps, segs) {
    if (!tipEl) tipEl = document.getElementById('stage-tooltip');
    if (!tipEl) return;
    clearTimeout(tipHideTimer);
    if (tipAnchor && tipAnchor !== anchor) tipAnchor.classList.remove('is-hovered');
    tipAnchor = anchor;
    anchor.classList.add('is-hovered');
    var rows = segs.filter(function (s) { return s.val > 0; }).sort(function (a, b) { return b.val - a.val; });
    var rowsHtml = rows.length ? rows.map(function (s) {
      var pct = total > 0 ? (s.val / total) * 100 : 0;
      return '<div class="tt-row"><span class="tt-name"><span class="swatch" style="background:' + s.color + '"></span>' + esc(s.label) +
        '</span><span class="tt-val">' + fmtCompact(s.val) + '<span class="tt-pct">' + pct.toFixed(1) + '%</span></span></div>';
    }).join('') : '<div class="tt-row"><span class="tt-name">' + esc(t('s.noData')) + '</span><span class="tt-val">0</span></div>';
    tipEl.innerHTML = '<div class="tt-head"><span class="tt-date">' + esc(title) + '</span><span class="tt-total">' + fmtCompact(total) + '</span></div>' +
      '<div class="tt-rows">' + rowsHtml + '</div>' +
      '<div class="tt-foot"><span>' + fmtExact(steps) + ' ' + esc(t('s.calls')) + '</span><span>' + fmtExact(total) + '</span></div>';
    tipEl.classList.add('is-open');
    tipEl.setAttribute('aria-hidden', 'false');
    var r = anchor.getBoundingClientRect();
    var tr = tipEl.getBoundingClientRect();
    var m = 10;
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
  function scheduleHideTip() { clearTimeout(tipHideTimer); tipHideTimer = setTimeout(hideTip, 100); }

  /* ------------------------------------------------------------------ */
  /* Heatmap (Day → Week → Month)                                        */
  /* ------------------------------------------------------------------ */
  var heat = { mode: 'day', selected: null, weeks: 35 };
  var HEAT_MODES = ['day', 'week', 'month'];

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
  function platSegs(plat) {
    return PLATFORM_KEYS.map(function (k) { return { label: PLATFORM_LABEL[k], color: PLATFORM_COLOR[k], val: plat[k] }; });
  }

  function computeWeeks(host) {
    var w = host.clientWidth || 490;
    return Math.max(14, Math.min(35, Math.floor((w + 3) / 14)));
  }

  var heatItems = [];

  function renderHeatmap(animate) {
    var host = document.getElementById('hm-host');
    if (!host) return;
    hideTip();
    var weeks = heat.weeks = computeWeeks(host);
    var html = '';
    heatItems = [];
    var todayKey = dateKey(TODAY);

    if (heat.mode === 'month') {
      var months = weeks >= 28 ? 9 : 6;
      var buckets = [];
      for (var i = months - 1; i >= 0; i--) {
        var first = new Date(TODAY.getFullYear(), TODAY.getMonth() - i, 1);
        var rows = [];
        DATA.byDay.forEach(function (row, k) {
          if (row.date.getFullYear() === first.getFullYear() && row.date.getMonth() === first.getMonth() && k <= todayKey) rows.push(row);
        });
        var agg = sumRows(rows);
        buckets.push({ key: 'm' + first.getFullYear() + '-' + first.getMonth(), d: first, agg: agg });
      }
      var lvlM = quantileLevelFn(buckets.map(function (b) { return b.agg.total; }));
      html += '<div class="hm-months-month" style="grid-template-columns:repeat(' + months + ',1fr)">' +
        buckets.map(function (b) { return '<span class="hm-month-lbl">' + monthLabel(b.d.getMonth()) + '</span>'; }).join('') + '</div>';
      html += '<div class="hm-grid-month" style="grid-template-columns:repeat(' + months + ',1fr)">' + buckets.map(function (b) {
        var idx = heatItems.push({
          key: b.key, hasData: b.agg.total > 0,
          title: lang === 'zh' ? b.d.getFullYear() + '年' + (b.d.getMonth() + 1) + '月' : MONTHS_EN[b.d.getMonth()] + ' ' + b.d.getFullYear(),
          agg: b.agg
        }) - 1;
        return '<button type="button" class="hm-cell hm-month-block' + (heat.selected === b.key ? ' is-selected' : '') + '" data-level="' + lvlM(b.agg.total) + '" data-hm="' + idx + '" aria-label="' + esc(heatItems[idx].title) + '"></button>';
      }).join('') + '</div>';
    } else {
      var dow = (TODAY.getDay() + 6) % 7;
      var start = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - dow - (weeks - 1) * 7);
      var labels = [];
      var lastCol = -4, lastM = -1;
      var cols = [];
      for (var w = 0; w < weeks; w++) {
        var days = [];
        var firstOfMonth = null;
        for (var r = 0; r < 7; r++) {
          var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + r);
          var k = dateKey(d);
          var future = k > todayKey;
          var row = DATA.byDay.get(k);
          days.push({ d: d, k: k, future: future, row: row, total: !future && row ? row.total : 0 });
          if (!future && d.getDate() === 1) firstOfMonth = d.getMonth();
        }
        cols.push(days);
        if (w === 0) {
          var check = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 14);
          if (check.getMonth() === start.getMonth()) { labels.push({ col: 1, m: start.getMonth() }); lastCol = 1; lastM = start.getMonth(); }
        } else if (firstOfMonth !== null && firstOfMonth !== lastM && w + 1 - lastCol >= 3) {
          labels.push({ col: w + 1, m: firstOfMonth }); lastCol = w + 1; lastM = firstOfMonth;
        }
      }
      html += '<div class="hm-months" style="grid-template-columns:repeat(' + weeks + ',11px)">' +
        labels.map(function (l) { return '<span class="hm-month-lbl" style="grid-column:' + l.col + '">' + monthLabel(l.m) + '</span>'; }).join('') + '</div>';

      if (heat.mode === 'week') {
        var wk = cols.map(function (days) {
          var real = days.filter(function (x) { return !x.future && x.row; }).map(function (x) { return x.row; });
          var last = days.filter(function (x) { return !x.future; });
          return { days: days, agg: sumRows(real), s: days[0].d, e: (last[last.length - 1] || days[0]).d };
        });
        var lvlW = quantileLevelFn(wk.map(function (b) { return b.agg.total; }));
        html += '<div class="hm-grid-week">' + wk.map(function (b) {
          var key = 'w' + dateKey(b.s);
          var idx = heatItems.push({ key: key, hasData: b.agg.total > 0, title: fmtShort(b.s) + ' – ' + fmtShort(b.e), agg: b.agg }) - 1;
          return '<button type="button" class="hm-cell hm-week-col' + (heat.selected === key ? ' is-selected' : '') + '" data-level="' + lvlW(b.agg.total) + '" data-hm="' + idx + '" aria-label="' + esc(heatItems[idx].title) + '"></button>';
        }).join('') + '</div>';
      } else {
        var flat = [];
        cols.forEach(function (days) { days.forEach(function (x) { flat.push(x); }); });
        var lvlD = quantileLevelFn(flat.filter(function (x) { return !x.future; }).map(function (x) { return x.total; }));
        html += '<div class="hm-grid">' + flat.map(function (x) {
          if (x.future) return '<span class="hm-cell is-future" aria-hidden="true"></span>';
          var agg = x.row ? { total: x.row.total, steps: x.row.steps, plat: x.row.plat } : { total: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } };
          var idx = heatItems.push({ key: x.k, hasData: x.total > 0, title: fmtDayTitle(x.d), agg: agg }) - 1;
          return '<button type="button" class="hm-cell' + (heat.selected === x.k ? ' is-selected' : '') + '" data-level="' + lvlD(x.total) + '" data-hm="' + idx + '" aria-label="' + esc(heatItems[idx].title) + '"></button>';
        }).join('') + '</div>';
      }
    }

    host.innerHTML = '<div class="hm-board' + (animate && !reduceMotion() ? ' is-morphing' : '') + '">' + html + '</div>';
    host.setAttribute('data-mode', heat.mode);

    host.querySelectorAll('[data-hm]').forEach(function (el) {
      var item = heatItems[Number(el.getAttribute('data-hm'))];
      if (!item) return;
      el.addEventListener('pointerenter', function () { showTip(el, item.title, item.agg.total, item.agg.steps, platSegs(item.agg.plat)); });
      el.addEventListener('pointerleave', scheduleHideTip);
      el.addEventListener('focus', function () { showTip(el, item.title, item.agg.total, item.agg.steps, platSegs(item.agg.plat)); });
      el.addEventListener('blur', scheduleHideTip);
      el.addEventListener('click', function (e) {
        if (!item.hasData) return; // blank cells bubble up → cycle mode
        e.stopPropagation();
        heat.selected = heat.selected === item.key ? null : item.key;
        host.querySelectorAll('.hm-cell.is-selected').forEach(function (c) { c.classList.remove('is-selected'); });
        if (heat.selected) el.classList.add('is-selected');
      });
    });

    var modeEl = document.getElementById('hm-mode');
    if (modeEl) {
      modeEl.querySelectorAll('[data-mode]').forEach(function (b) {
        var on = b.getAttribute('data-mode') === heat.mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    var card = document.getElementById('heatmap-card');
    if (card) card.setAttribute('data-mode', heat.mode);
  }

  function cycleHeatmap() {
    heat.mode = HEAT_MODES[(HEAT_MODES.indexOf(heat.mode) + 1) % HEAT_MODES.length];
    heat.selected = null;
    renderHeatmap(true);
  }

  function bindHeatmap() {
    var card = document.getElementById('heatmap-card');
    if (!card) return;
    card.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#hm-mode button')) return;
      cycleHeatmap();
    });
    card.addEventListener('keydown', function (e) {
      if (e.target !== card) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleHeatmap(); }
    });
    var modeEl = document.getElementById('hm-mode');
    if (modeEl) {
      modeEl.querySelectorAll('[data-mode]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          heat.mode = b.getAttribute('data-mode');
          heat.selected = null;
          renderHeatmap(true);
        });
      });
    }
    var lastW = 0;
    var onResize = function () {
      var host = document.getElementById('hm-host');
      if (!host) return;
      var w = computeWeeks(host);
      if (w !== lastW) { lastW = w; renderHeatmap(false); }
    };
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(onResize).observe(card);
    } else {
      window.addEventListener('resize', onResize);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Quota cards with liquid-bucket brand titles                         */
  /* ------------------------------------------------------------------ */
  var quotaFilled = false;
  function waterTop(pct) {
    if (pct <= 0) return 100;
    if (pct >= 100) return 0;
    return 12 + ((100 - pct) / 100) * 72;
  }
  function renderQuotas() {
    var host = document.getElementById('quota-grid');
    if (!host) return;
    var order = { monthly: 0, weekly: 1, '5h': 2 };
    var label = { '5h': t('s.q5h'), weekly: t('s.qweek'), monthly: t('s.qmonth') };
    host.innerHTML = QUOTAS.map(function (q, qi) {
      var five = q.buckets.filter(function (b) { return b.w === '5h'; })[0];
      var top = quotaFilled ? waterTop(five.pct) : 100;
      var rows = q.buckets.slice().sort(function (a, b) { return order[a.w] - order[b.w]; }).map(function (b) {
        var cls = b.pct <= 20 ? 'is-danger' : b.pct <= 50 ? 'is-warn' : 'is-ok';
        var resetAt = new Date(NOW.getTime() + b.reset);
        return '<div class="q-row"><div class="q-row-head"><span class="q-name">' + esc(label[b.w]) + '</span>' +
          '<span class="q-pct ' + cls + '"><strong>' + b.pct.toFixed(1) + '%</strong> ' + esc(t('s.left')) + '</span></div>' +
          '<div class="bar-track" role="progressbar" aria-label="' + esc(q.name + ' ' + label[b.w]) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + b.pct + '">' +
          '<div class="bar-fill ' + cls + '" style="width:' + (quotaFilled ? b.pct : 0) + '%" data-w="' + b.pct + '"></div></div>' +
          '<div class="q-meta"><span>' + esc(fmtCountdown(b.reset)) + '</span><span>' + fmtClock(resetAt) + '</span></div></div>';
      }).join('');
      return '<article class="card quota-card" data-q="' + qi + '" tabindex="0" title="' + esc(q.name + ' · ' + t('s.fill') + ' ' + five.pct.toFixed(1) + '%') + '">' +
        '<div class="card-head"><div class="card-title-wrap">' +
        '<h3 class="card-title brand-bucket ' + q.brand + '" style="--water-top:' + top.toFixed(2) + '%" data-fill="' + waterTop(five.pct).toFixed(2) + '">' +
        '<span class="brand-empty">' + esc(q.name) + '</span><span class="brand-liquid" aria-hidden="true">' + esc(q.name) + '</span></h3>' +
        '<span class="pill">' + q.plan + '</span></div>' +
        '<span class="pill is-ok">' + esc(t('s.live')) + '</span></div>' +
        '<div class="quota-list">' + rows + '</div></article>';
    }).join('');
    host.querySelectorAll('.quota-card').forEach(function (card) {
      var refill = function () {
        if (reduceMotion()) return;
        var title = card.querySelector('.brand-bucket');
        var bars = card.querySelectorAll('.bar-fill');
        title.classList.add('no-anim');
        title.style.setProperty('--water-top', '100%');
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
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); refill(); }
      });
    });
  }
  function fillQuotas() {
    if (quotaFilled) return;
    quotaFilled = true;
    var host = document.getElementById('quota-grid');
    if (!host) return;
    requestAnimationFrame(function () {
      host.querySelectorAll('.brand-bucket').forEach(function (title, i) {
        var go = function () { title.style.setProperty('--water-top', title.getAttribute('data-fill') + '%'); };
        if (reduceMotion()) go(); else setTimeout(go, i * 90);
      });
      host.querySelectorAll('.bar-fill').forEach(function (b) { b.style.width = b.getAttribute('data-w') + '%'; });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Vendor-clustered donuts with hover highlight + in-place drilldown  */
  /* ------------------------------------------------------------------ */
  function buildVendorGroups(metric) {
    var map = {};
    var grand = 0;
    MODEL_ROWS.forEach(function (m) {
      var v = metric === 'token' ? m.tokens : m.cost;
      if (!map[m.vendor]) map[m.vendor] = { key: m.vendor, models: [], value: 0 };
      map[m.vendor].models.push({ name: m.name, tier: m.tier, color: m.color, value: v });
      map[m.vendor].value += v;
      grand += v;
    });
    var groups = Object.keys(map).map(function (k) {
      var g = map[k];
      g.label = VENDOR_META[k].label;
      g.swatch = VENDOR_META[k].swatch;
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

  function donutArcs(groups, grand) {
    var R = 52, C = 2 * Math.PI * R;
    var offset = 0;
    var multi = groups.length > 1;
    var out = [];
    groups.forEach(function (v) {
      var arcLen = grand > 0 ? (v.value / grand) * C : 0;
      var gap = multi ? Math.min(2.8, arcLen * 0.28) : 0;
      var usable = Math.max(0.8, arcLen - gap);
      var vis = v.ring.filter(function (m) { return (m.value / v.value) * usable >= 0.45; });
      if (!vis.length) vis = [v.list[0]];
      var visSum = vis.reduce(function (a, m) { return a + m.value; }, 0);
      var inner = vis.length > 1 ? Math.min(0.9, (usable * 0.16) / (vis.length - 1)) : 0;
      var budget = Math.max(0.6, usable - inner * Math.max(0, vis.length - 1));
      var cur = offset;
      vis.forEach(function (m, i) {
        var seg = Math.max(0.5, (m.value / visSum) * budget);
        out.push('<circle class="donut-seg" data-seg-vendor="' + v.key + '" data-seg-model="' + esc(m.name) + '" cx="64" cy="64" r="' + R +
          '" style="stroke:' + m.color + '" stroke-dasharray="' + seg.toFixed(2) + ' ' + (C - seg).toFixed(2) + '" stroke-dashoffset="' + (-cur).toFixed(2) + '"/>');
        cur += seg + (i < vis.length - 1 ? inner : 0);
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
  function drillListHtml(spec, vendorKey) {
    var v = spec.groups.filter(function (g) { return g.key === vendorKey; })[0];
    if (!v) return '';
    return '<div class="dist-drill-head" data-drill-back tabindex="0" title="' + esc(t('s.back')) + '">' +
      '<span class="dist-back" aria-hidden="true">‹</span>' +
      '<span class="dist-dot" style="background:' + v.swatch + '"></span>' +
      '<span class="dist-drill-vendor">' + esc(v.label) + '</span>' +
      '<span class="dist-val">' + esc(spec.fmt(v.value)) + '</span>' +
      '<span class="dist-pct">' + v.pct.toFixed(1) + '%</span></div>' +
      '<div class="dist-drill-rows">' + v.list.map(function (m) {
        var pct = m.vendorPct < 0.1 ? '<0.1%' : m.vendorPct.toFixed(1) + '%';
        return '<div class="dist-row is-model-row" data-vendor="' + v.key + '" data-model="' + esc(m.name) + '" title="' + esc(m.name) + '">' +
          '<span class="dist-dot" style="background:' + m.color + '"></span>' +
          '<span class="dist-name">' + esc(m.name) + '</span>' +
          '<span class="dist-val">' + esc(spec.fmt(m.value)) + '</span>' +
          '<span class="dist-pct">' + pct + '</span></div>';
      }).join('') + '</div>';
  }

  var donutCleanup = null;
  function renderDonuts() {
    var host = document.getElementById('dist-pair');
    if (!host) return;
    if (donutCleanup) donutCleanup();
    var tok = buildVendorGroups('token');
    var cost = buildVendorGroups('cost');
    var specs = [
      { id: 'dist-token', title: t('s.tokDist'), groups: tok.groups, grand: tok.grand, total: fmtCompact(tok.grand), fmt: fmtCompact, center: fmtCompact },
      { id: 'dist-cost', title: t('s.costDist'), groups: cost.groups, grand: cost.grand, total: fmtUsdDonut(cost.grand), fmt: fmtUsd, center: fmtUsdDonut }
    ];
    host.innerHTML = specs.map(function (s) {
      return '<article id="' + s.id + '" class="card dist-card"><div class="dist-head"><h3 class="dist-title">' + esc(s.title) + '</h3></div>' +
        '<div class="dist-body"><div class="donut-wrap"><svg class="donut-svg" viewBox="0 0 128 128" aria-hidden="true">' +
        '<circle class="donut-track" cx="64" cy="64" r="52"/>' + donutArcs(s.groups, s.grand) + '</svg>' +
        '<div class="donut-center"><span class="donut-big">' + esc(s.total) + '</span><span class="donut-sub"></span></div></div>' +
        '<div class="dist-list">' + vendorListHtml(s) + '</div></div></article>';
    }).join('');

    var rts = specs.map(function (s) {
      var card = document.getElementById(s.id);
      return {
        spec: s, card: card,
        body: card.querySelector('.dist-body'),
        list: card.querySelector('.dist-list'),
        big: card.querySelector('.donut-big'),
        sub: card.querySelector('.donut-sub'),
        rendered: null
      };
    });
    var activeVendor = null, activeModel = null;
    var drilled = {};
    var leaveT = null, intentT = null;
    var cancelLeave = function () { clearTimeout(leaveT); leaveT = null; };
    var cancelIntent = function () { clearTimeout(intentT); intentT = null; };
    var resetAll = function () { cancelLeave(); cancelIntent(); activeVendor = null; activeModel = null; drilled = {}; sync(); };
    var scheduleReset = function () { cancelLeave(); leaveT = setTimeout(resetAll, 110); };

    function wire(rt) {
      if (rt.rendered === null) {
        rt.list.querySelectorAll('.is-vendor-row').forEach(function (row) {
          var vk = row.getAttribute('data-vendor');
          var enter = function () {
            cancelLeave(); cancelIntent();
            activeVendor = vk; activeModel = null;
            rts.forEach(function (o) { if (o !== rt) drilled[o.spec.id] = true; });
            sync();
            intentT = setTimeout(function () {
              intentT = null;
              if (activeVendor === vk) { drilled[rt.spec.id] = true; sync(); }
            }, 260);
          };
          row.addEventListener('pointerenter', enter);
          row.addEventListener('focus', enter);
          row.addEventListener('pointerleave', cancelIntent);
          row.addEventListener('click', function () {
            cancelLeave(); cancelIntent();
            activeVendor = vk; activeModel = null;
            rts.forEach(function (o) { drilled[o.spec.id] = true; });
            sync();
          });
          row.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              activeVendor = vk; activeModel = null;
              rts.forEach(function (o) { drilled[o.spec.id] = true; });
              sync();
              var head = rt.list.querySelector('[data-drill-back]');
              if (head) head.focus();
            }
          });
        });
      } else {
        var back = rt.list.querySelector('[data-drill-back]');
        if (back) {
          back.addEventListener('pointerenter', function () { cancelLeave(); activeModel = null; sync(); });
          back.addEventListener('click', function (e) { e.stopPropagation(); resetAll(); });
          back.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
              e.preventDefault(); resetAll();
              var first = rt.list.querySelector('.is-vendor-row');
              if (first) first.focus({ preventScroll: true });
            }
          });
        }
        rt.list.querySelectorAll('.is-model-row').forEach(function (row) {
          row.addEventListener('pointerenter', function () {
            cancelLeave();
            activeVendor = row.getAttribute('data-vendor');
            activeModel = row.getAttribute('data-model');
            sync();
          });
        });
      }
    }

    function sync() {
      rts.forEach(function (rt) {
        var want = activeVendor !== null && drilled[rt.spec.id] ? activeVendor : null;
        if (rt.rendered !== want) {
          rt.rendered = want;
          rt.list.classList.toggle('is-drilling', want !== null);
          rt.list.innerHTML = want !== null ? drillListHtml(rt.spec, want) : vendorListHtml(rt.spec);
          wire(rt);
        }
        var hl = activeVendor !== null;
        rt.card.classList.toggle('is-highlighting', hl);
        rt.card.classList.toggle('is-model-highlighting', hl && activeModel !== null && want !== null);
        rt.card.querySelectorAll('.donut-seg').forEach(function (seg) {
          var mv = hl && seg.getAttribute('data-seg-vendor') === activeVendor;
          seg.classList.toggle('is-vendor-active', mv);
          seg.classList.toggle('is-model-active', mv && activeModel !== null && seg.getAttribute('data-seg-model') === activeModel);
        });
        if (rt.rendered === null) {
          rt.list.querySelectorAll('.is-vendor-row').forEach(function (row) {
            row.classList.toggle('is-active', hl && row.getAttribute('data-vendor') === activeVendor);
          });
        } else {
          rt.list.querySelectorAll('.is-model-row').forEach(function (row) {
            row.classList.toggle('is-active', activeModel !== null && row.getAttribute('data-model') === activeModel);
          });
        }
        // Donut center stays strictly numeric: value + share %
        if (!hl) {
          rt.big.textContent = rt.spec.total;
          rt.sub.textContent = '';
        } else {
          var g = rt.spec.groups.filter(function (x) { return x.key === activeVendor; })[0];
          var m = activeModel && g ? g.list.filter(function (x) { return x.name === activeModel; })[0] : null;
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
          activeVendor = seg.getAttribute('data-seg-vendor');
          activeModel = seg.getAttribute('data-seg-model');
          rts.forEach(function (o) { drilled[o.spec.id] = true; });
          sync();
        });
      });
      rt.body.addEventListener('pointerenter', cancelLeave);
      rt.body.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleReset();
      });
    });

    var outside = function (e) {
      if (activeVendor === null) return;
      if (rts.some(function (rt) { return rt.body.contains(e.target); })) return;
      resetAll();
    };
    var onKey = function (e) { if (e.key === 'Escape' && activeVendor !== null) resetAll(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', onKey);
    donutCleanup = function () {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', onKey);
      cancelLeave(); cancelIntent();
    };
  }

  /* ------------------------------------------------------------------ */
  /* Copy-to-clipboard                                                   */
  /* ------------------------------------------------------------------ */
  function bindCopy() {
    document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-copy-target'));
        if (!target) return;
        var clone = target.cloneNode(true);
        clone.querySelectorAll('.prompt').forEach(function (p) { p.remove(); });
        var text = (clone.textContent || '').replace(/\u00a0/g, ' ').trim();
        var done = function () {
          btn.classList.add('is-copied');
          var label = btn.querySelector('[data-copy-label]');
          if (label) label.textContent = t('inst.copied');
          clearTimeout(btn._t);
          btn._t = setTimeout(function () {
            btn.classList.remove('is-copied');
            if (label) label.textContent = t('inst.copy');
          }, 1800);
        };
        var fallback = function () {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (e) { /* ignore */ }
          document.body.removeChild(ta);
          done();
        };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else {
          fallback();
        }
      });
    });
    document.querySelectorAll('[data-os-tab]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var os = tab.getAttribute('data-os-tab');
        document.querySelectorAll('[data-os-tab]').forEach(function (x) {
          var on = x === tab;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-selected', String(on));
          x.tabIndex = on ? 0 : -1;
        });
        document.querySelectorAll('[data-os-panel]').forEach(function (p) {
          p.hidden = p.getAttribute('data-os-panel') !== os;
        });
        var copyBtn = document.getElementById('copy-install-btn');
        if (copyBtn) copyBtn.setAttribute('data-copy-target', 'cmd-' + os);
      });
    });
    var isWin = /Win/i.test(navigator.platform || '') || /Windows/i.test(navigator.userAgent || '');
    if (isWin) {
      var winTab = document.querySelector('[data-os-tab="win"]');
      if (winTab) winTab.click();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Reveal-on-scroll + quota fill trigger                              */
  /* ------------------------------------------------------------------ */
  function bindReveal() {
    var targets = document.querySelectorAll('.reveal');
    var stage = document.getElementById('quota-grid');
    if (typeof IntersectionObserver === 'undefined' || reduceMotion()) {
      targets.forEach(function (el) { el.classList.add('is-in'); });
      fillQuotas();
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
    if (stage) {
      var qio = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { fillQuotas(); qio.disconnect(); }
      }, { threshold: 0.08 });
      qio.observe(stage);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Render + boot                                                       */
  /* ------------------------------------------------------------------ */
  function renderStage(instant) {
    renderKpis(instant);
    renderHeatmap(false);
    renderQuotas();
    renderDonuts();
  }

  function boot() {
    applyI18n();
    setTheme(currentTheme(), false);
    renderStage(false);
    bindKpis();
    bindHeatmap();
    bindCopy();
    bindReveal();

    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', function () {
      setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
    });
    var langBtn = document.getElementById('lang-toggle');
    if (langBtn) langBtn.addEventListener('click', function () {
      lang = lang === 'zh' ? 'en' : 'zh';
      try { localStorage.setItem('tm-lang', lang); } catch (e) { /* ignore */ }
      applyI18n();
      renderKpis(true);
      renderHeatmap(false);
      renderQuotas();
      renderDonuts();
      var copied = document.querySelectorAll('[data-copy-label]');
      copied.forEach(function (l) { l.textContent = t('inst.copy'); });
    });

    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });

    var nav = document.querySelector('.nav');
    if (nav) {
      var onScroll = function () { nav.classList.toggle('is-scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    root.classList.remove('i18n-pending');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
