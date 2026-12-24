/* Token Maxxing + Optional External CLI Dispatch — 7-Slide Self-Contained Demo
 * Zero fetch(), zero external deps, zero PII. Works identically via file:/// or HTTP.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var deskSnapMq = window.matchMedia ? window.matchMedia('(min-width: 960px) and (min-height: 700px)') : null;
  function reduceMotion() { return Boolean(reduceMq && reduceMq.matches); }
  function isSnapDesktop() { return Boolean(deskSnapMq && deskSnapMq.matches && !reduceMotion()); }

  var I18N = {
    en: {
      'meta.title': 'Token Maxxing — Quota-aware AI CLI observability & dispatch',
      'nav.quotas': 'Quotas', 'nav.dispatch': 'Dispatch', 'nav.heatmap': 'Heatmap', 'nav.dist': 'Distribution', 'nav.platforms': 'Platforms', 'nav.install': 'Install',
      'nav.theme': 'Toggle color theme', 'nav.lang': 'Switch language',
      'rail.0': 'Overview', 'rail.1': 'Quotas', 'rail.2': 'Dispatch', 'rail.3': 'Heatmap', 'rail.4': 'Distribution', 'rail.5': 'Platforms', 'rail.6': 'Install',
      'hero.eyebrow': 'Antigravity MCP App + Optional Dispatch Skill',
      'hero.title': 'See every AI CLI quota.<br><span class="hl">Route work where quota is fresh.</span>',
      'hero.pitch': 'Token Maxxing tracks live 0-token quotas, heatmaps and costs locally. Pair it with the optional Dispatch skill to route tasks safely with model locks and sandboxes.',
      'hero.ctaInstall': 'Install in 30 seconds', 'hero.ctaDispatch': 'Try quota-aware routing',
      'hero.meta': 'MIT · Node 20+ · Local-first, zero telemetry',
      'hero.scroll': 'Scroll to explore',
      'stage.hint': 'Author’s Track Record',
      'stage.tipKpi': 'Auto-cycles All / 1D · Click to flip', 'stage.tipJump': 'Click any panel to explore',
      'ov.heat': 'ACTIVITY · AUG 10 – DEC 24', 'ov.quotas': '5H LIVE QUOTAS', 'ov.vendors': 'VENDOR SHARE · TOKEN & COST', 'ov.open': 'Explore ›',

      's1.kicker': '01 · Observe quotas', 's1.title': 'CLI names fill like liquid buckets.',
      's1.sub': 'Each wordmark fills bottom-up with remaining 5-hour quota, paired with weekly or monthly windows. Scenarios sync live into the Dispatch router next.',
      's1.scenarioAria': 'Quota usage scenario', 's1.fresh': 'Fresh cycle', 's1.mid': 'Mid-session', 's1.heavy': 'Heavy sprint',
      's1.note': 'Zero-token probes read existing local CLI auth. Try “Heavy sprint” then scroll down to watch Dispatch catch low Claude quota.',

      's2d.kicker': '02 · Optional skill · External CLI Dispatch', 's2d.title': 'Route tasks where quota is fresh.',
      's2d.sub': 'Antigravity reads live quota first, locks model tiers and sandbox flags, then returns verified diffs without leaving your chat.',
      's2d.taskAria': 'Dispatch task scenario', 's2d.tReview': 'Code Review', 's2d.tArch': 'Deep Architecture', 's2d.tRefactor': '1M Context Refactor',
      's2d.step1': '01 · Request & quota check', 's2d.step2': '02 · Guarded wrapper', 's2d.step3': '03 · Verified return',
      's2d.g1.t': 'Model Burn Lock', 's2d.g1.b': 'Pins approved cost-safe tiers and blocks high-multiplier fast-burn models by default.',
      's2d.g2.t': 'Least-Privilege Sandbox', 's2d.g2.b': 'Reviews run read-only; architecture stays in plan mode; edits require scoped workspace-write.',
      's2d.g3.t': 'Session Resume & Anti-Recursion', 's2d.g3.b': 'Resumes shared CLI/desktop sessions cleanly and sets EXTERNAL_CLI_DISPATCH_ACTIVE=1 against loops.',
      's2d.resumeLbl': 'Resume session', 's2d.lowWarn': 'Low 5h quota detected on Claude Code ({pct}% left). Fallback recommended before dispatching:',
      's2d.fbKimi': 'Route to Kimi Code', 's2d.fbSonnet': 'Use lighter Sonnet', 's2d.fbReset': 'Reset to primary',
      's2d.routedVia': 'Fallback active', 's2d.scenarioLbl': 'Scenario',

      's2.kicker': '03 · Activity', 's2.title': 'Three zoom levels. Down to the hour.',
      's2.sub': 'Click blank space to cycle Day, Week and Month. Click any active cell to inspect its stacked bar breakdown below.',
      's2.modeAria': 'Heatmap zoom level', 's2.less': 'Less', 's2.more': 'More', 's2.hourly': 'Hourly', 's2.daily': 'Daily',
      's2.peak': 'Peak', 's2.activeHours': 'active hours', 's2.daysLabel': 'days', 's2.totalLabel': 'total',
      's2.hourlyTitle': '24-hour breakdown', 's2.dailyTitle': 'Daily trend', 's2.periodTitle': 'Breakdown', 's2.todayTag': 'Today',

      's3.kicker': '04 · Distribution', 's3.title': 'Tokens & cost, clustered by vendor.',
      's3.sub': 'Hover any arc, row or vendor pill to isolate it across both rings and drill into individual models in place. Centers stay strictly numeric.',
      's3.vendorAria': 'Filter vendor highlight', 's3.all': 'All',
      's3.note': 'Cost figures are API-equivalent estimates computed from public per-model pricing across all tracked local logs.',

      's4.kicker': '05 · Privacy & platforms', 's4.title': 'Four CLIs. Nothing leaves your machine.',
      's4.p1.t': '0-Token Probes', 's4.p1.b': 'Quotas come from the same read-only usage endpoints your CLIs already call. Zero inference requests, zero billing impact.',
      's4.p2.t': 'Local Session Logs', 's4.p2.b': 'History is parsed directly from disk in read-only mode. Credentials stay in place and are never copied or transmitted.',
      's4.p3.t': 'Zero Cloud / Telemetry', 's4.p3.b': 'Runs strictly over local MCP stdio. No accounts, no analytics, no prompts or session titles ever leave localhost.',

      'plat.col.cli': 'CLI', 'plat.col.quota': 'Live quota', 'plat.col.windows': 'Windows', 'plat.col.usage': 'Token history', 'plat.col.guard': 'Dispatch guardrails',
      'plat.agy.src': 'Built-in usage probe', 'plat.codex.src': 'Read-only quota endpoint', 'plat.claude.src': 'Read-only OAuth usage API', 'plat.kimi.src': 'Read-only coding usage API',
      'plat.agy.g': 'Host orchestrator · quota check', 'plat.codex.g': 'Locked standard · read-only', 'plat.claude.g': 'Opus/Sonnet lock · plan mode', 'plat.kimi.g': 'No 2× highspeed · resume ready',
      'plat.w5h': '5h', 'plat.wweek': 'Weekly', 'plat.wmonth': 'Monthly', 'plat.local': 'Local session logs',
      'plat.note': 'DeepSeek and Cursor work cleanly as extensible dispatch adapters, and models invoked through these CLIs appear in the vendor donuts automatically.',

      'inst.kicker': '06 · Quick install', 'inst.title': 'Start with the dashboard. Add dispatch anytime.',
      'inst.body': 'Token Maxxing runs standalone as an Antigravity MCP App. Add the optional External CLI Dispatch skill whenever you want quota-aware task routing.',
      'inst.scopeAria': 'Install scope', 'inst.scopeDash': 'Dashboard only', 'inst.scopeBoth': 'Dashboard + Dispatch skill',
      'inst.s1': 'Clone & build plugin', 'inst.s2': 'Enable Token Maxxing in Antigravity', 'inst.s3': 'Ask: “Open Token Maxxing”',
      'inst.s3Both': 'Ask: “Check quotas & dispatch review to Codex”',
      'inst.copy': 'Copy', 'inst.copied': 'Copied',
      'inst.req': 'Requires Node.js 20+ (22+ recommended) and at least one supported CLI signed in.',

      'foot.tag': 'Local-first AI CLI observability & optional dispatch.', 'foot.license': 'MIT License', 'foot.source': 'Source', 'foot.security': 'Security', 'foot.issues': 'Issues',
      'foot.disclaimer': 'Not affiliated with Google, OpenAI, Anthropic, Moonshot AI or DeepSeek.',

      's.tokAll': 'All-time tokens', 's.tokToday': 'Today’s tokens', 's.costAll': 'All-time cost', 's.costToday': 'Today’s cost', 's.avg': 'Avg per call',
      's.cacheHit': 'cache hit', 's.sessions': 'sessions',
      's.flipHintAll': 'Click to see today', 's.flipHintToday': 'Click to see all-time',
      's.heatDay': 'Day', 's.heatWeek': 'Week', 's.heatMonth': 'Month', 's.heatAria': 'Token heatmap. Click blank space to cycle Day, Week and Month.',
      's.hmRangeDay': 'TOKEN HEATMAP · {w} WEEKS · DAY VIEW', 's.hmRangeWeek': 'TOKEN HEATMAP · {w} WEEKS · WEEK VIEW', 's.hmRangeMonth': 'TOKEN HEATMAP · {m} MONTHS · MONTH VIEW',
      's.tokDist': 'Token share', 's.costDist': 'Cost share', 's.tokUnit': 'Tokens', 's.costUnit': 'API-equiv USD',
      's.back': 'Back to vendors', 's.live': 'Live', 's.low': 'Low', 's.left': 'left',
      's.q5h': '5-hour', 's.qweek': 'Weekly', 's.qmonth': 'Monthly', 's.calls': 'calls', 's.noData': 'No usage', 's.fill': '5h remaining'
    },
    zh: {
      'meta.title': 'Token Maxxing — 本地看清 AI CLI 额度，按余量安全调度',
      'nav.quotas': '额度', 'nav.dispatch': '调度', 'nav.heatmap': '热力图', 'nav.dist': '分布', 'nav.platforms': '平台', 'nav.install': '安装',
      'nav.theme': '切换明暗主题', 'nav.lang': '切换语言',
      'rail.0': '总览', 'rail.1': '额度', 'rail.2': '调度', 'rail.3': '热力图', 'rail.4': '分布', 'rail.5': '平台', 'rail.6': '安装',
      'hero.eyebrow': 'Antigravity MCP App + 可选调度 Skill',
      'hero.title': '本地看清所有 AI CLI 额度，<br><span class="hl">按余量把任务派给最合适的 CLI。</span>',
      'hero.pitch': 'Token Maxxing 本地实时追踪 0 Token 额度、热力图与费用；搭配可选的 External CLI Dispatch Skill，在锁模型与沙箱护栏下安全委派任务。',
      'hero.ctaInstall': '30 秒安装', 'hero.ctaDispatch': '体验额度感知路由',
      'hero.meta': 'MIT · Node 20+ · 本地优先，零遥测',
      'hero.scroll': '向下滑动探索',
      'stage.hint': '作者实测战绩',
      'stage.tipKpi': '自动轮播累计 / 今日 · 点击手动切换', 'stage.tipJump': '点击任一模块直达详情',
      'ov.heat': '活跃记录 · 8月10日至今', 'ov.quotas': '5 小时实时额度', 'ov.vendors': '厂商分布 · TOKEN 与费用', 'ov.open': '展开 ›',

      's1.kicker': '01 · 观察额度', 's1.title': '每个 CLI 名字就是一只液面水桶。',
      's1.sub': '品牌字标按 5 小时剩余额度自下而上填充，并联动到下一页的 Dispatch 路由决策。',
      's1.scenarioAria': '额度场景切换', 's1.fresh': '刚重置', 's1.mid': '日常开发', 's1.heavy': '高强度冲刺',
      's1.note': '0 Token 探针原地读取本地 CLI 登录态。试试切换到「高强度冲刺」，再去下一页看 Claude 低额度告警。',

      's2d.kicker': '02 · 可选 Skill · External CLI Dispatch', 's2d.title': '把任务派给额度最充裕的 CLI。',
      's2d.sub': 'Antigravity 先检查实时余量，锁定安全模型与沙箱权限，执行后把验证过的 diff 与摘要带回当前对话。',
      's2d.taskAria': '调度任务场景', 's2d.tReview': '代码审查', 's2d.tArch': '深度架构', 's2d.tRefactor': '长上下文重构',
      's2d.step1': '01 · 请求与额度检查', 's2d.step2': '02 · 护栏调度包装', 's2d.step3': '03 · 验证回传',
      's2d.g1.t': '模型消耗锁', 's2d.g1.b': '默认锁定标准档位模型，拦截高倍率快烧档位，防止误耗额度。',
      's2d.g2.t': '最小权限沙箱', 's2d.g2.b': '代码审查只读运行，架构评审限定 plan 模式，改代码限定 workspace-write。',
      's2d.g3.t': '会话续接与防递归', 's2d.g3.b': '支持续接桌面端/CLI 共享会话，并注入 EXTERNAL_CLI_DISPATCH_ACTIVE=1 防循环。',
      's2d.resumeLbl': '续接会话', 's2d.lowWarn': '检测到 Claude Code 5h 额度偏低（仅剩 {pct}%），建议切换备用方案：',
      's2d.fbKimi': '改派给 Kimi Code', 's2d.fbSonnet': '降级为 Sonnet', 's2d.fbReset': '恢复默认主路',
      's2d.routedVia': '已启用备用路由', 's2d.scenarioLbl': '当前场景',

      's2.kicker': '03 · 活跃度', 's2.title': '三档缩放，精细到每一小时。',
      's2.sub': '点击空白处循环切换日 / 周 / 月；点击任意有数据的格子，下方堆叠柱状图实时联动刷新。',
      's2.modeAria': '热力图缩放级别', 's2.less': '少', 's2.more': '多', 's2.hourly': '分时段', 's2.daily': '按日趋势',
      's2.peak': '峰值', 's2.activeHours': '个活跃时段', 's2.daysLabel': '天', 's2.totalLabel': '合计',
      's2.hourlyTitle': '24 小时分时段消耗', 's2.dailyTitle': '近期按日趋势', 's2.periodTitle': '区间明细', 's2.todayTag': '今日',

      's3.kicker': '04 · 分布', 's3.title': '按厂商聚类的 Token 与费用。',
      's3.sub': '悬停任意扇区、厂商行或上方按钮，双环同步高亮并原位展开该厂商模型明细；圆环中心保持纯数字与百分比。',
      's3.vendorAria': '高亮厂商筛选', 's3.all': '全部',
      's3.note': '费用为基于各模型公开 API 单价计算的等效估算值，统计自本地会话日志。',

      's4.kicker': '05 · 隐私与平台', 's4.title': '四个 CLI，数据从不离开本机。',
      's4.p1.t': '0 Token 探针', 's4.p1.b': '额度来自各 CLI 本就在调用的只读用量接口，不发推理请求，不产生额外计费。',
      's4.p2.t': '本地会话日志', 's4.p2.b': '历史用量以只读方式从磁盘直接解析；凭据原地读取，从不复制或外发。',
      's4.p3.t': '零云端 / 零遥测', 's4.p3.b': '完全运行在本地 MCP stdio 上。无需账号，无分析上报，无对话标题上传。',

      'plat.col.cli': 'CLI', 'plat.col.quota': '实时额度', 'plat.col.windows': '额度窗口', 'plat.col.usage': 'Token 历史', 'plat.col.guard': '调度护栏',
      'plat.agy.src': '内置用量探针', 'plat.codex.src': '只读额度接口', 'plat.claude.src': '只读 OAuth 用量接口', 'plat.kimi.src': '只读 Coding 用量接口',
      'plat.agy.g': '宿主编排 · 查余量', 'plat.codex.g': '锁标准模型 · 只读沙箱', 'plat.claude.g': 'Opus/Sonnet 锁 · plan 模式', 'plat.kimi.g': '禁 2× 极速档 · 支持续接',
      'plat.w5h': '5 小时', 'plat.wweek': '周', 'plat.wmonth': '月', 'plat.local': '本地会话日志',
      'plat.note': 'DeepSeek 与 Cursor 可作为可扩展调度适配器接入，通过这些 CLI 调用的模型也会自动汇总到厂商环形图中。',

      'inst.kicker': '06 · 快速安装', 'inst.title': '先装看板，随时选装调度 Skill。',
      'inst.body': 'Token Maxxing 可作为独立 Antigravity MCP App 单独运行；需要额度感知任务派发时，再选装 External CLI Dispatch Skill。',
      'inst.scopeAria': '安装范围', 'inst.scopeDash': '仅安装看板', 'inst.scopeBoth': '看板 + 调度 Skill',
      'inst.s1': '克隆并构建插件', 'inst.s2': '在 Antigravity 中启用 Token Maxxing', 'inst.s3': '对它说：“打开 Token Maxxing”',
      'inst.s3Both': '对它说：“查额度并让 Codex 审查 diff”',
      'inst.copy': '复制', 'inst.copied': '已复制',
      'inst.req': '需要 Node.js 20+（推荐 22+），并至少登录一个受支持的 CLI。',

      'foot.tag': '本地优先的 AI CLI 观测与可选调度。', 'foot.license': 'MIT 许可', 'foot.source': '源码', 'foot.security': '安全', 'foot.issues': '反馈',
      'foot.disclaimer': '与 Google、OpenAI、Anthropic、月之暗面、DeepSeek 均无隶属关系。',

      's.tokAll': '全平台累计 Token', 's.tokToday': '今日全平台 Token', 's.costAll': '累计费用', 's.costToday': '今日费用', 's.avg': '单次均价',
      's.cacheHit': '缓存命中', 's.sessions': '会话',
      's.flipHintAll': '点击查看今日', 's.flipHintToday': '点击查看累计',
      's.heatDay': '日', 's.heatWeek': '周', 's.heatMonth': '月', 's.heatAria': 'Token 热力图。点击空白处切换日、周、月视图。',
      's.hmRangeDay': 'TOKEN 热力图 · 近 {w} 周 · 日视图', 's.hmRangeWeek': 'TOKEN 热力图 · 近 {w} 周 · 周视图', 's.hmRangeMonth': 'TOKEN 热力图 · 近 {m} 个月 · 月视图',
      's.tokDist': 'Token 分布', 's.costDist': '费用分布', 's.tokUnit': 'Token', 's.costUnit': 'API 等效美元',
      's.back': '返回厂商总览', 's.live': '在线', 's.low': '偏低', 's.left': '剩余',
      's.q5h': '5小时额度', 's.qweek': '周额度', 's.qmonth': '月额度', 's.calls': '次调用', 's.noData': '无消耗记录', 's.fill': '5h 额度剩余'
    }
  };

  var lang = root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en';
  function t(k) { var d = I18N[lang]; return d && d[k] != null ? d[k] : (I18N.en[k] != null ? I18N.en[k] : k); }
  function applyI18n() {
    root.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
    root.setAttribute('data-lang', lang);
    document.title = t('meta.title');
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var p = pair.split(':'); if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });
    var lb = document.getElementById('lang-toggle');
    if (lb) lb.setAttribute('aria-pressed', String(lang === 'zh'));
  }

  function currentTheme() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function setTheme(next, persist) {
    root.setAttribute('data-theme', next);
    if (persist) { try { localStorage.setItem('tm-theme', next); } catch (e) {} }
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.setAttribute('aria-pressed', String(next === 'dark'));
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fmtExact(n) { return Math.round(n).toLocaleString('en-US'); }
  function fmtCompact(n) { return n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : fmtExact(n); }
  function fmtCompact1(n) { return n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : fmtExact(n); }
  function fmtUsd(a) { return !(a > 0) ? '$0.00' : a >= 1000 ? '$' + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : a >= 0.01 ? '$' + a.toFixed(2) : '$' + a.toFixed(4); }
  function fmtUsdDonut(a) { return !(a > 0) ? '$0.00' : a >= 10000 ? '$' + (a / 1000).toFixed(1) + 'K' : a >= 1000 ? '$' + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '$' + a.toFixed(2); }
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WD_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function monthLabel(m) { return lang === 'zh' ? (m + 1) + '月' : MONTHS_EN[m]; }
  function fmtDayTitle(d) { return lang === 'zh' ? (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WD_ZH[d.getDay()] : WD_EN[d.getDay()] + ', ' + MONTHS_EN[d.getMonth()] + ' ' + d.getDate(); }
  function fmtShort(d) { return lang === 'zh' ? (d.getMonth() + 1) + '/' + d.getDate() : MONTHS_EN[d.getMonth()] + ' ' + d.getDate(); }
  function fmtClock(d) { return (d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fmtCountdown(ms) {
    var mins = Math.max(1, Math.floor(ms / 60000)), days = Math.floor(mins / 1440), hours = Math.floor((mins % 1440) / 60), rem = mins % 60;
    return lang === 'zh'
      ? (days > 0 ? days + '天 ' + hours + '小时后刷新' : hours > 0 ? hours + '小时 ' + rem + '分后刷新' : rem + '分钟后刷新')
      : ('Resets in ' + (days > 0 ? days + 'd ' + hours + 'h' : hours > 0 ? hours + 'h ' + rem + 'm' : rem + 'm'));
  }

  /* Real aggregate-only author showcase snapshot (from docs/showcase-data.js) */
  function parseKey(k) { var p = String(k || '').split('-').map(Number); return new Date(p[0] || 2026, (p[1] || 1) - 1, p[2] || 1); }
  function mondayOf(d) { var dow = (d.getDay() + 6) % 7; return new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow); }
  var PLATFORM_KEYS = ['antigravity', 'codex', 'claude', 'kimi'];
  var PLATFORM_LABEL = { antigravity: 'Antigravity', codex: 'Codex', claude: 'Claude', kimi: 'Kimi' };
  var PLATFORM_COLOR = { antigravity: 'var(--p-agy)', codex: 'var(--p-codex)', claude: 'var(--p-claude)', kimi: 'var(--p-kimi)' };
  var SHOWCASE = window.TOKEN_MAXXING_SHOWCASE || {
    startDate: '2026-08-10', endDate: '2026-12-24',
    all: { total: 0, cost: 0, steps: 0, conversations: 0, cacheHitRate: 0, activeDays: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } },
    today: { date: '2026-12-24', total: 0, cost: 0, steps: 0, conversations: 0, cacheHitRate: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 }, hours: [] },
    days: [], dayHours: {}, models: []
  };
  var START_DATE = parseKey(SHOWCASE.startDate || '2026-08-10');
  var TODAY = parseKey(SHOWCASE.endDate || '2026-12-24');
  var START_MONDAY = mondayOf(START_DATE);
  var END_MONDAY = mondayOf(TODAY);
  var TOTAL_WEEKS = Math.max(1, Math.round((END_MONDAY.getTime() - START_MONDAY.getTime()) / (7 * 86400000)) + 1);
  var MONTH_BUCKETS = (function () {
    var out = [], cur = new Date(START_DATE.getFullYear(), START_DATE.getMonth(), 1), endM = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
    while (cur <= endM) { out.push(new Date(cur.getFullYear(), cur.getMonth(), 1)); cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1); }
    return out;
  })();

  var DATA = (function () {
    var byDay = new Map(), rowsAsc = [];
    var dayHoursMap = SHOWCASE.dayHours || {};
    (SHOWCASE.days || []).forEach(function (arr) {
      var dk = arr[0], d = parseKey(dk);
      var hrLookup = {};
      (dayHoursMap[dk] || []).forEach(function (h) {
        hrLookup[h[0]] = { h: h[0], total: h[1], steps: h[2], plat: { antigravity: h[3], codex: h[4], claude: h[5], kimi: h[6] } };
      });
      var hours = [];
      for (var hr = 0; hr < 24; hr++) {
        hours.push(hrLookup[hr] || { h: hr, total: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } });
      }
      var row = {
        date: d, key: dk, total: arr[1], cost: arr[2], steps: arr[3],
        plat: { antigravity: arr[4], codex: arr[5], claude: arr[6], kimi: arr[7] },
        hours: hours
      };
      byDay.set(dk, row); rowsAsc.push(row);
    });
    rowsAsc.sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
    var todayHrLookup = {};
    (SHOWCASE.today.hours || []).forEach(function (h) {
      todayHrLookup[h[0]] = { h: h[0], total: h[1], cost: h[2], steps: h[3], plat: { antigravity: h[4], codex: h[5], claude: h[6], kimi: h[7] } };
    });
    var todayHoursArr = [];
    for (var th = 0; th < 24; th++) {
      todayHoursArr.push(todayHrLookup[th] || { h: th, total: 0, cost: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } });
    }
    var todayRow = byDay.get(SHOWCASE.endDate) || {
      date: TODAY, key: SHOWCASE.endDate, total: SHOWCASE.today.total, cost: SHOWCASE.today.cost, steps: SHOWCASE.today.steps,
      plat: SHOWCASE.today.plat, hours: todayHoursArr
    };
    return {
      byDay: byDay, rowsAsc: rowsAsc,
      all: SHOWCASE.all,
      today: Object.assign({}, SHOWCASE.today, { hoursFull: todayHoursArr }),
      todayRow: todayRow
    };
  })();

  var VENDOR_META = {
    kimi: { label: 'Kimi', swatch: 'var(--vc-kimi-0)', shades: ['var(--vc-kimi-0)', 'var(--vc-kimi-2)'] },
    gemini: { label: 'Gemini', swatch: 'var(--vc-gemini-1)', shades: ['var(--vc-gemini-0)', 'var(--vc-gemini-1)', 'var(--vc-gemini-2)', 'var(--vc-gemini-3)', 'var(--vc-gemini-4)'] },
    gpt: { label: 'GPT', swatch: 'var(--vc-gpt-1)', shades: ['var(--vc-gpt-0)', 'var(--vc-gpt-1)', 'var(--vc-gpt-2)', 'var(--vc-gpt-3)'] },
    claude: { label: 'Claude', swatch: 'var(--vc-claude-1)', shades: ['var(--vc-claude-0)', 'var(--vc-claude-1)', 'var(--vc-claude-2)'] },
    deepseek: { label: 'DeepSeek', swatch: 'var(--vc-deepseek-0)', shades: ['var(--vc-deepseek-0)', 'var(--vc-deepseek-1)'] }
  };
  var COST_ALL = SHOWCASE.all.cost || 0;
  var COST_TODAY = SHOWCASE.today.cost || 0;
  var MODEL_ROWS = (function () {
    var byVT = {};
    var rows = (SHOWCASE.models || []).slice();
    rows.forEach(function (m) { var k = m.vendor + ':' + m.tier; if (!byVT[k]) byVT[k] = []; byVT[k].push(m); });
    var colorByName = {};
    Object.keys(byVT).forEach(function (k) {
      var arr = byVT[k].sort(function (a, b) { return b.tokens - a.tokens; });
      var meta = VENDOR_META[arr[0].vendor];
      var shades = meta ? meta.shades : ['var(--accent)'];
      arr.forEach(function (m, idx) {
        var baseIdx = Math.min(shades.length - 1, m.tier + (idx % 2 === 1 && m.tier + 1 < shades.length ? 1 : 0));
        colorByName[m.name] = shades[baseIdx];
      });
    });
    return rows.map(function (m) {
      return { name: m.name, vendor: m.vendor, tier: m.tier, tokens: m.tokens, cost: m.cost, color: colorByName[m.name] || VENDOR_META[m.vendor].swatch };
    });
  })();

  var NOW = new Date(), MIN = 60000, HOUR = 3600000, DAY = 86400000;
  var SCENARIOS = {
    fresh: [
      { key: 'antigravity', name: 'Antigravity', brand: 'brand-agy', plan: 'PRO', buckets: [{ w: 'weekly', pct: 96.4, reset: 6 * DAY + 18 * HOUR }, { w: '5h', pct: 94.0, reset: 4 * HOUR + 42 * MIN }] },
      { key: 'codex', name: 'ChatGPT', brand: 'brand-chatgpt', plan: 'PLUS', buckets: [{ w: 'weekly', pct: 91.2, reset: 6 * DAY + 11 * HOUR }, { w: '5h', pct: 88.5, reset: 4 * HOUR + 25 * MIN }] },
      { key: 'claude', name: 'Claude', brand: 'brand-claude', plan: 'PRO', buckets: [{ w: 'weekly', pct: 93.0, reset: 6 * DAY + 21 * HOUR }, { w: '5h', pct: 97.0, reset: 4 * HOUR + 51 * MIN }] },
      { key: 'kimi', name: 'Kimi', brand: 'brand-kimi', plan: 'PRO', buckets: [{ w: 'monthly', pct: 95.8, reset: 28 * DAY + 4 * HOUR }, { w: '5h', pct: 92.0, reset: 4 * HOUR + 33 * MIN }] }
    ],
    mid: [
      { key: 'antigravity', name: 'Antigravity', brand: 'brand-agy', plan: 'PRO', buckets: [{ w: 'weekly', pct: 63.4, reset: 3 * DAY + 7 * HOUR + 12 * MIN }, { w: '5h', pct: 72.0, reset: 2 * HOUR + 14 * MIN }] },
      { key: 'codex', name: 'ChatGPT', brand: 'brand-chatgpt', plan: 'PLUS', buckets: [{ w: 'weekly', pct: 58.0, reset: 4 * DAY + 19 * HOUR }, { w: '5h', pct: 41.0, reset: 3 * HOUR + 41 * MIN }] },
      { key: 'claude', name: 'Claude', brand: 'brand-claude', plan: 'PRO', buckets: [{ w: 'weekly', pct: 46.5, reset: 2 * DAY + 5 * HOUR + 30 * MIN }, { w: '5h', pct: 18.0, reset: 52 * MIN }] },
      { key: 'kimi', name: 'Kimi', brand: 'brand-kimi', plan: 'PRO', buckets: [{ w: 'monthly', pct: 64.2, reset: 11 * DAY + 3 * HOUR }, { w: '5h', pct: 88.0, reset: 4 * HOUR + 6 * MIN }] }
    ],
    heavy: [
      { key: 'antigravity', name: 'Antigravity', brand: 'brand-agy', plan: 'PRO', buckets: [{ w: 'weekly', pct: 24.5, reset: 1 * DAY + 4 * HOUR }, { w: '5h', pct: 16.0, reset: 28 * MIN }] },
      { key: 'codex', name: 'ChatGPT', brand: 'brand-chatgpt', plan: 'PLUS', buckets: [{ w: 'weekly', pct: 19.2, reset: 21 * HOUR + 15 * MIN }, { w: '5h', pct: 9.5, reset: 17 * MIN }] },
      { key: 'claude', name: 'Claude', brand: 'brand-claude', plan: 'PRO', buckets: [{ w: 'weekly', pct: 12.0, reset: 14 * HOUR + 40 * MIN }, { w: '5h', pct: 4.0, reset: 11 * MIN }] },
      { key: 'kimi', name: 'Kimi', brand: 'brand-kimi', plan: 'PRO', buckets: [{ w: 'monthly', pct: 31.4, reset: 3 * DAY + 9 * HOUR }, { w: '5h', pct: 38.0, reset: 1 * HOUR + 22 * MIN }] }
    ]
  };
  var activeScenario = 'mid';
  function getCliQuota(cliKey) {
    var row = SCENARIOS[activeScenario].filter(function (x) { return x.key === cliKey; })[0];
    var f = row.buckets.filter(function (b) { return b.w === '5h'; })[0];
    var sec = row.buckets.filter(function (b) { return b.w !== '5h'; })[0];
    return { name: row.name, plan: row.plan, pct5h: f.pct, reset5h: f.reset, secWindow: sec.w, secPct: sec.pct };
  }

  /* Split-Flap */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t0 = a[i]; a[i] = a[j]; a[j] = t0; } return a; }
  function rEx() { var ex = [].slice.call(arguments); var p = '0123456789'.split('').filter(function (d) { return ex.indexOf(d) === -1; }); return p[Math.floor(Math.random() * p.length)] || '0'; }
  function SplitFlap(el) { this.el = el; this.text = ''; this.timers = []; }
  SplitFlap.prototype.clear = function () { this.timers.forEach(clearTimeout); this.timers = []; };
  SplitFlap.prototype.tile = function (ch) { var s = document.createElement('span'); s.className = 'flap-tile'; s.setAttribute('aria-hidden', 'true'); s.dataset.digit = ch; s.innerHTML = '<span class="flap-rest">' + ch + '</span><span class="flap-half flap-top"><span>' + ch + '</span></span><span class="flap-half flap-bottom"><span>' + ch + '</span></span><span class="flap-half flap-leaf-top"><span>' + ch + '</span></span><span class="flap-half flap-leaf-bottom"><span>' + ch + '</span></span>'; return s; };
  SplitFlap.prototype.setStatic = function (tl, ch) { tl.dataset.digit = ch; tl.classList.remove('is-flipping'); tl.querySelector('.flap-rest').textContent = ch; tl.querySelectorAll('.flap-half > span').forEach(function (sp) { sp.textContent = ch; }); };
  SplitFlap.prototype.flipOnce = function (tl, f, to, half, done) {
    var rest = tl.querySelector('.flap-rest'), top = tl.querySelector('.flap-top > span'), bot = tl.querySelector('.flap-bottom > span'), lt = tl.querySelector('.flap-leaf-top > span'), lb = tl.querySelector('.flap-leaf-bottom > span');
    tl.style.setProperty('--flip-half', half + 'ms'); top.textContent = to; bot.textContent = f; lt.textContent = f; lb.textContent = to;
    tl.classList.remove('is-flipping'); void tl.offsetWidth; tl.classList.add('is-flipping');
    this.timers.push(setTimeout(function () { rest.textContent = to; bot.textContent = to; lt.textContent = to; tl.dataset.digit = to; tl.classList.remove('is-flipping'); done(); }, half * 2 + 12));
  };
  SplitFlap.prototype.update = function (val, instant) {
    var next = fmtExact(val), prev = this.text; this.el.setAttribute('aria-label', next);
    if (prev === next) return; this.clear();
    var first = prev === '', pD = prev.replace(/\D/g, ''), nD = next.replace(/\D/g, '');
    var tiles = [].slice.call(this.el.querySelectorAll('.flap-tile'));
    if (!(prev.length === next.length && tiles.length === nD.length)) {
      this.el.innerHTML = ''; tiles = []; var di = 0;
      for (var c = 0; c < next.length; c++) {
        var ch = next[c];
        if (ch >= '0' && ch <= '9') { var pp = pD.length - 1 - (nD.length - 1 - di); var t0 = this.tile(!first && pp >= 0 ? pD[pp] : ch); this.el.appendChild(t0); tiles.push(t0); di++; }
        else { var sep = document.createElement('span'); sep.className = 'flap-sep'; sep.setAttribute('aria-hidden', 'true'); sep.textContent = ch; this.el.appendChild(sep); }
      }
    }
    this.text = next; var self = this;
    if (reduceMotion() || instant) { tiles.forEach(function (tl, i) { self.setStatic(tl, nD[i]); }); return; }
    var jobs = [];
    if (first) shuffle(tiles.map(function (_, i) { return i; })).slice(0, Math.max(3, Math.ceil(tiles.length * 0.55))).forEach(function (i) { var st = rEx(nD[i]); self.setStatic(tiles[i], st); jobs.push({ i: i, from: st, to: nD[i], hops: Math.random() < 0.45 ? 2 : 1 }); });
    else tiles.forEach(function (tl, i) { var cur = tl.dataset.digit || '0'; if (cur !== nD[i]) jobs.push({ i: i, from: cur, to: nD[i], hops: 1 }); });
    shuffle(jobs).forEach(function (j, ord) {
      var steps = [j.from]; if (j.hops > 1) steps.push(rEx(j.from, j.to)); steps.push(j.to);
      var half = 180 + Math.floor(Math.random() * 50);
      self.timers.push(setTimeout(function () {
        var idx = 0, step = function () { if (idx >= steps.length - 1) return; var f = steps[idx], to = steps[idx + 1]; idx++; self.flipOnce(tiles[j.i], f, to, half, function () { if (idx < steps.length - 1) self.timers.push(setTimeout(step, 50)); }); };
        step();
      }, ord * 55));
    });
  };

  /* Tooltip */
  var tipEl = null, tipTimer = null, tipAnchor = null;
  function showTip(anchor, title, total, steps, segs) {
    if (!tipEl) tipEl = document.getElementById('stage-tooltip'); if (!tipEl) return;
    clearTimeout(tipTimer); if (tipAnchor && tipAnchor !== anchor) tipAnchor.classList.remove('is-hovered');
    tipAnchor = anchor; anchor.classList.add('is-hovered');
    var rows = segs.filter(function (s) { return s.val > 0; }).sort(function (a, b) { return b.val - a.val; });
    tipEl.innerHTML = '<div class="tt-head"><span class="tt-date">' + esc(title) + '</span><span class="tt-total">' + fmtCompact(total) + '</span></div>' +
      '<div class="tt-rows">' + (rows.length ? rows.map(function (s) { return '<div class="tt-row"><span class="tt-name"><span class="swatch" style="background:' + s.color + '"></span>' + esc(s.label) + '</span><span class="tt-val">' + fmtCompact(s.val) + '<span class="tt-pct">' + ((s.val / Math.max(1, total)) * 100).toFixed(1) + '%</span></span></div>'; }).join('') : '<div class="tt-row"><span class="tt-name">' + esc(t('s.noData')) + '</span><span class="tt-val">0</span></div>') + '</div>' +
      '<div class="tt-foot"><span>' + fmtExact(steps) + ' ' + esc(t('s.calls')) + '</span><span>' + fmtExact(total) + '</span></div>';
    tipEl.classList.add('is-open'); tipEl.setAttribute('aria-hidden', 'false');
    var r = anchor.getBoundingClientRect(), tr = tipEl.getBoundingClientRect(), m = 10;
    tipEl.style.left = Math.round(Math.max(m, Math.min(window.innerWidth - tr.width - m, r.left + r.width / 2 - tr.width / 2))) + 'px';
    tipEl.style.top = Math.round((r.top - tr.height - 10 < m) ? r.bottom + 10 : r.top - tr.height - 10) + 'px';
  }
  function hideTip() { if (tipEl) { tipEl.classList.remove('is-open'); tipEl.setAttribute('aria-hidden', 'true'); } if (tipAnchor) { tipAnchor.classList.remove('is-hovered'); tipAnchor = null; } }
  function schedHideTip() { clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 95); }

  /* Aggregators */
  function quantileLv(vals) {
    var nz = vals.filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; });
    if (!nz.length) return function () { return 0; };
    var q = function (r) { return nz[Math.min(nz.length - 1, Math.floor((nz.length - 1) * r))]; };
    var t1 = q(0.25), t2 = q(0.5), t3 = q(0.75);
    return function (v) { return v <= 0 ? 0 : v <= t1 ? 1 : v <= t2 ? 2 : v <= t3 ? 3 : 4; };
  }
  function sumRows(rows) {
    var acc = { total: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } };
    rows.forEach(function (r) { acc.total += r.total; acc.steps += r.steps; PLATFORM_KEYS.forEach(function (k) { acc.plat[k] += r.plat[k]; }); });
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
    return {
      grand: grand,
      groups: Object.keys(map).map(function (k) {
        var g = map[k]; g.label = VENDOR_META[k].label; g.swatch = VENDOR_META[k].swatch; g.pct = (g.value / Math.max(1, grand)) * 100;
        g.models.forEach(function (m) { m.globalPct = (m.value / Math.max(1, grand)) * 100; m.vendorPct = (m.value / Math.max(1, g.value)) * 100; });
        g.ring = g.models.slice().sort(function (a, b) { return a.tier - b.tier; });
        g.list = g.models.slice().sort(function (a, b) { return b.value - a.value; });
        return g;
      }).sort(function (a, b) { return b.value - a.value; })
    };
  }

  /* Slide 0 — KPIs with animated All-Time ↔ Today auto-cycling */
  var kpi = { token: 'all', cost: 'all' }, flap = null;
  var kpiCycleTimer = null, kpiPauseUntil = 0, kpiHovered = false, prevCostScope = 'all';
  var KPI_CYCLE_MS = 4800;
  function replayAnim(el, cls) { if (!el || reduceMotion()) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function sparkSvg(vals, id, col) {
    var run = 0, cum = vals.map(function (v) { run += v; return run; }); if (cum.length < 2) cum.unshift(0);
    var max = Math.max.apply(null, cum.concat([0]));
    var pts = cum.map(function (v, i) { return [(i / (cum.length - 1)) * 200, max > 0 ? 2 + (1 - v / max) * 16 : 18]; });
    return '<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + col + '" stop-opacity="0.25"/><stop offset="100%" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs><path d="M 0 20 ' + pts.map(function (p) { return 'L ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ') + ' L 200 20 Z" fill="url(#' + id + ')"/><polyline points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>';
  }
  function setKpiChip(chipId, scope) {
    var chip = document.getElementById(chipId); if (!chip) return;
    chip.querySelectorAll('[data-kseg]').forEach(function (i) { i.classList.toggle('is-on', i.getAttribute('data-kseg') === scope); });
  }
  function renderKpis(instant, opts) {
    opts = opts || {};
    var tt = kpi.token === 'today', ct = kpi.cost === 'today';
    var tokChanged = Boolean(opts.tokChanged), costChanged = Boolean(opts.costChanged);
    var tokLabelEl = document.getElementById('kpi-token-label'), tokSubEl = document.getElementById('kpi-token-sub'), tokSparkEl = document.getElementById('kpi-token-spark');
    tokLabelEl.textContent = t(tt ? 's.tokToday' : 's.tokAll');
    setKpiChip('kpi-token-chip', kpi.token);
    var p = tt ? DATA.today.plat : DATA.all.plat;
    tokSubEl.innerHTML = '<span>AGY <strong>' + fmtCompact1(p.antigravity) + '</strong></span><span>Codex <strong>' + fmtCompact1(p.codex) + '</strong></span><span>Claude <strong>' + fmtCompact1(p.claude) + '</strong></span><span>Kimi <strong>' + fmtCompact1(p.kimi) + '</strong></span>';
    if (!flap) flap = new SplitFlap(document.getElementById('kpi-token-flap'));
    flap.update(tt ? DATA.today.total : DATA.all.total, instant);
    var tokHrs = DATA.today.hoursFull.map(function (h) { return h.total; });
    var tokDays = DATA.rowsAsc.map(function (r) { return r.total; });
    tokSparkEl.innerHTML = sparkSvg(tt ? tokHrs : tokDays, 'g-tok', 'var(--accent)');
    if (tokChanged) {
      replayAnim(tokLabelEl, 'is-swap'); replayAnim(tokSubEl, 'is-swap'); replayAnim(tokSparkEl, 'is-swap');
      var tc = document.getElementById('kpi-token'); if (tc && !reduceMotion()) { tc.classList.add('is-cycling'); clearTimeout(tc._ct); tc._ct = setTimeout(function () { tc.classList.remove('is-cycling'); }, 520); }
    }

    var cost = ct ? COST_TODAY : COST_ALL;
    var steps = ct ? DATA.today.steps : DATA.all.steps;
    var convs = ct ? DATA.today.conversations : DATA.all.conversations;
    var hit = ct ? DATA.today.cacheHitRate : DATA.all.cacheHitRate;
    var costLabelEl = document.getElementById('kpi-cost-label'), costValEl = document.getElementById('kpi-cost-val'), costMetaEl = document.getElementById('kpi-cost-meta'), costSparkEl = document.getElementById('kpi-cost-spark');
    costLabelEl.textContent = t(ct ? 's.costToday' : 's.costAll');
    setKpiChip('kpi-cost-chip', kpi.cost);
    costValEl.textContent = fmtUsd(cost);
    costMetaEl.innerHTML = '<span><strong>' + hit.toFixed(1) + '%</strong> ' + esc(t('s.cacheHit')) + '</span><span>' + fmtExact(steps) + ' ' + esc(t('s.calls')) + '</span><span>' + fmtExact(convs) + ' ' + esc(t('s.sessions')) + '</span>';
    var costHrs = DATA.today.hoursFull.map(function (h) { return h.cost || 0; });
    var costDays = DATA.rowsAsc.map(function (r) { return r.cost || 0; });
    costSparkEl.innerHTML = sparkSvg(ct ? costHrs : costDays, 'g-cost', 'var(--ok)');
    if (costChanged || (!instant && prevCostScope !== kpi.cost)) {
      var rollCls = ct ? 'is-swap-up' : 'is-swap-down';
      costValEl.classList.remove('is-swap-up', 'is-swap-down'); void costValEl.offsetWidth; if (!reduceMotion()) costValEl.classList.add(rollCls);
      replayAnim(costLabelEl, 'is-swap'); replayAnim(costMetaEl, 'is-swap'); replayAnim(costSparkEl, 'is-swap');
      var cc = document.getElementById('kpi-cost'); if (cc && !reduceMotion()) { cc.classList.add('is-cycling'); clearTimeout(cc._ct); cc._ct = setTimeout(function () { cc.classList.remove('is-cycling'); }, 520); }
    }
    prevCostScope = kpi.cost;
    var ktEl = document.getElementById('kpi-token'), kcEl = document.getElementById('kpi-cost');
    if (ktEl) ktEl.setAttribute('aria-pressed', String(tt));
    if (kcEl) kcEl.setAttribute('aria-pressed', String(ct));
  }
  function startKpiAutoCycle() {
    if (kpiCycleTimer) clearInterval(kpiCycleTimer);
    kpiCycleTimer = setInterval(function () {
      if (reduceMotion() || document.hidden || kpiHovered || activeSlide !== 0 || Date.now() < kpiPauseUntil) return;
      var next = (kpi.token === 'all' && kpi.cost === 'all') ? 'today' : 'all';
      var tokChanged = kpi.token !== next, costChanged = kpi.cost !== next;
      kpi.token = next; kpi.cost = next;
      renderKpis(false, { tokChanged: tokChanged, costChanged: costChanged });
    }, KPI_CYCLE_MS);
  }
  function renderOverviewMinis() {
    var hg = document.getElementById('ov-heat-grid'), hm = document.getElementById('ov-heat-months');
    if (hg) {
      var tk = SHOWCASE.endDate, cells = [], vals = [], labels = [], lc = -3, lm = -1;
      for (var w = 0; w < TOTAL_WEEKS; w++) {
        var fom = null;
        for (var r = 0; r < 7; r++) {
          var d = new Date(START_MONDAY.getFullYear(), START_MONDAY.getMonth(), START_MONDAY.getDate() + w * 7 + r);
          var k = dateKey(d), fut = k > tk, pre = d < START_DATE;
          var v = (!fut && !pre && DATA.byDay.get(k)) ? DATA.byDay.get(k).total : 0;
          cells.push({ hidden: fut || pre, v: v }); if (!fut && !pre) vals.push(v);
          if (!fut && !pre && d.getDate() === 1) fom = d.getMonth();
        }
        if (w === 0) { labels.push({ col: 1, m: START_DATE.getMonth() }); lc = 1; lm = START_DATE.getMonth(); }
        else if (fom !== null && fom !== lm && w + 1 - lc >= 3) { labels.push({ col: w + 1, m: fom }); lc = w + 1; lm = fom; }
      }
      var lv = quantileLv(vals);
      hg.style.gridTemplateColumns = 'repeat(' + TOTAL_WEEKS + ', minmax(0, 1fr))';
      hg.innerHTML = cells.map(function (c) { return c.hidden ? '<i class="is-future"></i>' : '<i data-level="' + lv(c.v) + '"></i>'; }).join('');
      if (hm) {
        hm.style.gridTemplateColumns = 'repeat(' + TOTAL_WEEKS + ', minmax(0, 1fr))';
        hm.innerHTML = labels.map(function (l) { return '<span style="grid-column:' + l.col + '">' + monthLabel(l.m) + '</span>'; }).join('');
      }
    }
    var qs = document.getElementById('ov-quota-strip');
    if (qs) qs.innerHTML = SCENARIOS[activeScenario].map(function (q) {
      var f = q.buckets.filter(function (b) { return b.w === '5h'; })[0], cls = f.pct <= 20 ? 'is-danger' : f.pct <= 50 ? 'is-warn' : 'is-ok';
      return '<div class="ov-q-item"><div class="ov-q-top"><span class="ov-q-name">' + esc(q.name.replace('Antigravity', 'AGY')) + '</span><span class="ov-q-pct ' + cls + '">' + Math.round(f.pct) + '%</span></div><div class="ov-bar-track"><div class="ov-bar-fill ' + cls + '" style="width:' + f.pct + '%"></div></div></div>';
    }).join('');
    var vs = document.getElementById('ov-vendor-strip');
    if (vs) {
      var tok = buildVendorGroups('token'), cost = buildVendorGroups('cost');
      var rw = function (l, g, txt) { return '<div class="ov-stack-row"><span class="ov-stack-lbl">' + l + '</span><div class="ov-stack-bar">' + g.groups.map(function (v) { return '<i title="' + esc(v.label + ' ' + v.pct.toFixed(1) + '%') + '" style="width:' + v.pct.toFixed(2) + '%;background:' + v.swatch + '"></i>'; }).join('') + '</div><span class="ov-stack-val">' + esc(txt) + '</span></div>'; };
      vs.innerHTML = rw('TOK', tok, fmtCompact1(tok.grand)) + rw('USD', cost, fmtUsdDonut(cost.grand));
    }
  }

  /* Slide 1: Quotas */
  var quotaEntered = false;
  function waterTop(pct) { return pct <= 0 ? 100 : pct >= 100 ? 0 : 12 + ((100 - pct) / 100) * 72; }
  function renderQuotas(anim) {
    var host = document.getElementById('quota-grid'); if (!host) return;
    var order = { monthly: 0, weekly: 1, '5h': 2 }, lbl = { '5h': t('s.q5h'), weekly: t('s.qweek'), monthly: t('s.qmonth') };
    var filled = quotaEntered && !anim;
    host.innerHTML = SCENARIOS[activeScenario].map(function (q, qi) {
      var five = q.buckets.filter(function (b) { return b.w === '5h'; })[0];
      var pCls = five.pct <= 20 ? 'is-danger' : five.pct <= 50 ? 'is-warn' : 'is-ok';
      var rows = q.buckets.slice().sort(function (a, b) { return order[a.w] - order[b.w]; }).map(function (b) {
        var cls = b.pct <= 20 ? 'is-danger' : b.pct <= 50 ? 'is-warn' : 'is-ok';
        return '<div class="q-row"><div class="q-row-head"><span class="q-name">' + esc(lbl[b.w]) + '</span><span class="q-pct ' + cls + '"><strong>' + b.pct.toFixed(1) + '%</strong> ' + esc(t('s.left')) + '</span></div><div class="bar-track-lg"><div class="bar-fill ' + cls + '" style="width:' + (filled ? b.pct : 0) + '%" data-w="' + b.pct + '"></div></div><div class="q-meta"><span>' + esc(fmtCountdown(b.reset)) + '</span><span>' + fmtClock(new Date(NOW.getTime() + b.reset)) + '</span></div></div>';
      }).join('');
      return '<article class="card quota-card-lg" data-q="' + qi + '" tabindex="0"><div class="card-head"><div class="card-title-wrap"><h3 class="card-title-lg brand-bucket ' + q.brand + '" style="--water-top:' + (filled ? waterTop(five.pct) : 100).toFixed(2) + '%" data-fill="' + waterTop(five.pct).toFixed(2) + '"><span class="brand-empty">' + esc(q.name) + '</span><span class="brand-liquid" aria-hidden="true">' + esc(q.name) + '</span></h3><span class="pill">' + q.plan + '</span></div><span class="pill ' + pCls + '">' + esc(five.pct <= 20 ? t('s.low') : t('s.live')) + '</span></div><div class="quota-list-lg">' + rows + '</div></article>';
    }).join('');
    host.querySelectorAll('.quota-card-lg').forEach(function (card) {
      card.addEventListener('click', function () {
        if (reduceMotion()) return;
        var el = card.querySelector('.brand-bucket'), bs = card.querySelectorAll('.bar-fill');
        el.classList.add('no-anim'); el.style.setProperty('--water-top', '100%');
        bs.forEach(function (b) { b.style.transition = 'none'; b.style.width = '0%'; });
        void el.offsetWidth; el.classList.remove('no-anim'); bs.forEach(function (b) { b.style.transition = ''; });
        requestAnimationFrame(function () { el.style.setProperty('--water-top', el.getAttribute('data-fill') + '%'); bs.forEach(function (b) { b.style.width = b.getAttribute('data-w') + '%'; }); });
      });
    });
    if (anim && quotaEntered) requestAnimationFrame(function () { requestAnimationFrame(animateQuotaFill); });
  }
  function animateQuotaFill() {
    document.querySelectorAll('#quota-grid .brand-bucket').forEach(function (el, i) { setTimeout(function () { el.style.setProperty('--water-top', el.getAttribute('data-fill') + '%'); }, reduceMotion() ? 0 : i * 80); });
    document.querySelectorAll('#quota-grid .bar-fill').forEach(function (b) { b.style.width = b.getAttribute('data-w') + '%'; });
  }

  /* Slide 2: Interactive Quota-Aware Dispatch */
  var activeTask = 'review';
  var archOverride = null; // null | 'kimi' | 'sonnet'
  var TASKS = {
    review: {
      cliKey: 'codex', cliLabel: 'Codex', model: 'gpt-5.5-codex', sandbox: 'read-only',
      session: 'cx-04a9f2',
      reqEn: '“Audit the diff in src/auth/ for edge cases and missing tests. Do not modify files.”',
      reqZh: '“审查 src/auth/ 的 diff，检查边界条件与缺失测试，禁止改写文件。”',
      cmd: '<span class="k"># Guarded read-only review wrapper</span>\n<span class="g">EXTERNAL_CLI_DISPATCH_ACTIVE=1</span> \\\n  <span class="a">codex exec</span> \\\n    --model <span class="a">gpt-5.5-codex</span> \\\n    --sandbox <span class="g">read-only</span> \\\n    --prompt-file ./task-prompt.md',
      sumEn: 'Returned 2 verified findings (token expiry skew & empty-header branch) with exact line refs. Working tree untouched.',
      sumZh: '回传 2 处已核实的边界问题（令牌过期偏差与空请求头分支），附精确行号，工作区零修改。',
      diffs: [['src/auth/verify.ts:84', '1 finding'], ['src/auth/session.ts:41', '1 finding'], ['working tree', 'clean']]
    },
    arch: {
      cliKey: 'claude', cliLabel: 'Claude Code', model: 'claude-opus-5', sandbox: 'plan',
      session: 'cc-81c3e0',
      reqEn: '“Propose a minimal migration plan to split the local cache indexer into incremental chunks.”',
      reqZh: '“给出将本地缓存索引器拆分为增量分块的最小迁移方案，仅输出计划。”',
      cmd: '<span class="k"># Guarded plan-mode architecture dispatch</span>\n<span class="g">EXTERNAL_CLI_DISPATCH_ACTIVE=1</span> \\\n  <span class="a">claude -p</span> \\\n    --model <span class="a">claude-opus-5</span> \\\n    --permission-mode <span class="g">plan</span> \\\n    --prompt-file ./task-prompt.md',
      sumEn: 'Synthesized a 3-phase migration plan with rollback checkpoints, interface contracts, and zero speculative edits.',
      sumZh: '输出 3 阶段迁移方案，包含回滚节点、接口契约与风险边界，零越权改动。',
      diffs: [['docs/migration-plan.md', 'plan only'], ['indexer/contract.ts', 'proposed'], ['working tree', 'clean']]
    },
    refactor: {
      cliKey: 'kimi', cliLabel: 'Kimi Code', model: 'kimi-k3', sandbox: 'workspace-write',
      session: 'km-7d21b9',
      reqEn: '“Refactor error handling across 18 modules in packages/core/ with full cross-file context.”',
      reqZh: '“基于完整跨文件上下文，统一重构 packages/core/ 下 18 个模块的错误处理。”',
      cmd: '<span class="k"># Guarded 1M context refactor (no 2x highspeed)</span>\n<span class="g">EXTERNAL_CLI_DISPATCH_ACTIVE=1</span> \\\n  <span class="a">kimi</span> --model <span class="a">kimi-k3</span> \\\n    --mode <span class="g">workspace-write</span> \\\n    --resume <span class="w">km-7d21b9</span> \\\n    --prompt-file ./task-prompt.md',
      sumEn: 'Updated 18 files with shared typed errors; unit test suite passed cleanly after host verification.',
      sumZh: '完成 18 个文件的统一类型化错误处理重构，宿主复跑单测全部通过。',
      diffs: [['packages/core/errors.ts', '+64 / -12'], ['17 module adapters', '+148 / -161'], ['test suite', 'passed']]
    }
  };
  var ARCH_FALLBACKS = {
    kimi: {
      cliKey: 'kimi', cliLabel: 'Kimi Code', model: 'kimi-k3', sandbox: 'plan', session: 'km-93b0a1',
      cmd: '<span class="k"># Fallback routed to fresher Kimi quota</span>\n<span class="g">EXTERNAL_CLI_DISPATCH_ACTIVE=1</span> \\\n  <span class="a">kimi</span> --model <span class="a">kimi-k3</span> \\\n    --mode <span class="g">plan</span> \\\n    --resume <span class="w">km-93b0a1</span> \\\n    --prompt-file ./task-prompt.md'
    },
    sonnet: {
      cliKey: 'claude', cliLabel: 'Claude Code', model: 'claude-sonnet-5', sandbox: 'plan', session: 'cc-81c3e0',
      cmd: '<span class="k"># Downgraded to lighter Sonnet tier</span>\n<span class="g">EXTERNAL_CLI_DISPATCH_ACTIVE=1</span> \\\n  <span class="a">claude -p</span> \\\n    --model <span class="w">claude-sonnet-5</span> \\\n    --permission-mode <span class="g">plan</span> \\\n    --prompt-file ./task-prompt.md'
    }
  };

  function renderDispatch() {
    var host = document.getElementById('dispatch-flow'); if (!host) return;
    var base = TASKS[activeTask];
    var eff = (activeTask === 'arch' && archOverride) ? Object.assign({}, base, ARCH_FALLBACKS[archOverride]) : base;
    var qPrimary = getCliQuota(base.cliKey);
    var qEff = getCliQuota(eff.cliKey);
    var pCls = qEff.pct5h <= 20 ? 'is-danger' : qEff.pct5h <= 50 ? 'is-warn' : 'is-ok';
    var primCls = qPrimary.pct5h <= 20 ? 'is-danger' : qPrimary.pct5h <= 50 ? 'is-warn' : 'is-ok';
    var showLowAlert = activeTask === 'arch' && qPrimary.pct5h <= 20;
    var scName = t(activeScenario === 'fresh' ? 's1.fresh' : activeScenario === 'heavy' ? 's1.heavy' : 's1.mid');

    var alertHtml = '';
    if (showLowAlert) {
      var msg = t('s2d.lowWarn').replace('{pct}', qPrimary.pct5h.toFixed(1));
      alertHtml = '<div class="low-alert' + (qPrimary.pct5h > 10 ? ' is-warn' : '') + '">' +
        '<div class="low-alert-msg">' + esc(msg) + '</div>' +
        '<div class="low-alert-actions">' +
        '<button type="button" class="fb-btn' + (archOverride === 'kimi' ? ' is-active' : '') + '" data-fb="kimi">' + esc(t('s2d.fbKimi')) + ' (' + Math.round(getCliQuota('kimi').pct5h) + '%)</button>' +
        '<button type="button" class="fb-btn' + (archOverride === 'sonnet' ? ' is-active' : '') + '" data-fb="sonnet">' + esc(t('s2d.fbSonnet')) + '</button>' +
        (archOverride ? '<button type="button" class="fb-btn" data-fb="reset">' + esc(t('s2d.fbReset')) + '</button>' : '') +
        '</div></div>';
    }

    var arrow = '<div class="flow-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>';
    var secLbl = t(qEff.secWindow === 'monthly' ? 's.qmonth' : 's.qweek');
    var reqTxt = lang === 'zh' ? base.reqZh : base.reqEn;
    var sumTxt = lang === 'zh' ? base.sumZh : base.sumEn;

    host.innerHTML =
      '<article class="flow-card">' +
        '<div class="flow-step-head"><span class="flow-step-lbl">' + esc(t('s2d.step1')) + '</span><span class="pill">' + esc(t('s2d.scenarioLbl')) + ': ' + esc(scName) + '</span></div>' +
        '<div class="req-bubble">' + esc(reqTxt) + '</div>' +
        '<div class="quota-check-box">' +
          '<div class="qc-top"><span>' + esc(eff.cliLabel) + ' · ' + esc(eff.model) + '</span><span class="pill ' + pCls + '">' + qEff.pct5h.toFixed(1) + '% 5h</span></div>' +
          '<div class="ov-bar-track"><div class="ov-bar-fill ' + pCls + '" style="width:' + qEff.pct5h + '%"></div></div>' +
          '<div class="qc-meta"><span>' + esc(secLbl) + ': ' + qEff.secPct.toFixed(1) + '%</span><span>' + esc(fmtCountdown(qEff.reset5h)) + '</span></div>' +
        '</div>' +
        alertHtml +
        (activeTask === 'arch' && archOverride ? '<span class="pill is-ok" style="align-self:flex-start">' + esc(t('s2d.routedVia')) + ': ' + esc(eff.cliLabel) + '</span>' : (!showLowAlert ? '<span class="pill ' + primCls + '" style="align-self:flex-start">' + esc(qPrimary.name) + ' · ' + qPrimary.pct5h.toFixed(1) + '% 5h</span>' : '')) +
      '</article>' +
      arrow +
      '<article class="flow-card flow-card-code">' +
        '<div class="flow-step-head"><span class="flow-step-lbl">' + esc(t('s2d.step2')) + '</span><span class="code-tag is-guard">UTF-8 safe</span></div>' +
        '<div class="code-meta-row">' +
          '<span class="code-tag is-lock">lock: ' + esc(eff.model) + '</span>' +
          '<span class="code-tag">sandbox: ' + esc(eff.sandbox) + '</span>' +
          '<span class="code-tag is-guard">anti-recursion</span>' +
        '</div>' +
        '<pre class="dispatch-pre">' + eff.cmd + '</pre>' +
      '</article>' +
      arrow +
      '<article class="flow-card">' +
        '<div class="flow-step-head"><span class="flow-step-lbl">' + esc(t('s2d.step3')) + '</span><span class="pill is-ok">' + esc(t('s.live')) + '</span></div>' +
        '<p class="result-summary">' + esc(sumTxt) + '</p>' +
        '<div class="diff-stats">' + base.diffs.map(function (d) { return '<div class="diff-row"><span class="diff-file">' + esc(d[0]) + '</span><span class="diff-delta' + (activeTask === 'arch' ? ' is-plan' : '') + '">' + esc(d[1]) + '</span></div>'; }).join('') + '</div>' +
        '<div class="resume-chip"><span>' + esc(t('s2d.resumeLbl')) + '</span><strong>' + esc(eff.session) + '</strong></div>' +
      '</article>';

    host.querySelectorAll('[data-fb]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = btn.getAttribute('data-fb');
        archOverride = v === 'reset' ? null : v;
        renderDispatch();
      });
    });
  }

  /* Slide 3: Heatmap & Bars (Aug 10 – present, real aggregate history) */
  var heat = { mode: 'day', selectedKey: SHOWCASE.endDate, selectedRange: null, barMode: 'hourly', items: [] };
  var HMODES = ['day', 'week', 'month'];
  function renderHeatmapAndBars(anim) {
    var hmHost = document.getElementById('hm-host'); if (!hmHost) return; hideTip();
    var weeks = TOTAL_WEEKS, tk = SHOWCASE.endDate;
    var rangeLblKey = heat.mode === 'day' ? 's.hmRangeDay' : heat.mode === 'week' ? 's.hmRangeWeek' : 's.hmRangeMonth';
    document.getElementById('hm-range-label').textContent = t(rangeLblKey).replace('{w}', String(weeks)).replace('{m}', String(MONTH_BUCKETS.length));
    heat.items = []; var html = '';
    if (heat.mode === 'month') {
      var M = MONTH_BUCKETS.length, bks = MONTH_BUCKETS.map(function (f) {
        var rs = DATA.rowsAsc.filter(function (r) { return r.date.getFullYear() === f.getFullYear() && r.date.getMonth() === f.getMonth() && r.key <= tk; });
        return { key: 'm-' + f.getFullYear() + '-' + f.getMonth(), d: f, rows: rs, agg: sumRows(rs) };
      });
      var lvM = quantileLv(bks.map(function (b) { return b.agg.total; }));
      html += '<div class="hm-months-month" style="grid-template-columns:repeat(' + M + ',1fr)">' + bks.map(function (b) { return '<span class="hm-month-lbl">' + monthLabel(b.d.getMonth()) + '</span>'; }).join('') + '</div><div class="hm-grid-month" style="grid-template-columns:repeat(' + M + ',1fr)">' + bks.map(function (b) {
        var ti = lang === 'zh' ? b.d.getFullYear() + '年' + (b.d.getMonth() + 1) + '月' : MONTHS_EN[b.d.getMonth()] + ' ' + b.d.getFullYear();
        var idx = heat.items.push({ kind: 'month', key: b.key, title: ti, rows: b.rows, agg: b.agg, hasData: b.agg.total > 0 }) - 1;
        return '<button type="button" class="hm-cell hm-month-block' + (heat.selectedKey === b.key ? ' is-selected' : '') + '" data-level="' + lvM(b.agg.total) + '" data-hm="' + idx + '" aria-label="' + esc(ti) + '"></button>';
      }).join('') + '</div>';
    } else {
      var start = START_MONDAY, labels = [], lc = -3, lm = -1, cols = [];
      for (var w = 0; w < weeks; w++) {
        var days = [], fom = null;
        for (var r = 0; r < 7; r++) {
          var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + r), k = dateKey(d);
          var fut = k > tk, pre = d < START_DATE, row = (!fut && !pre) ? DATA.byDay.get(k) : null;
          days.push({ d: d, k: k, fut: fut || pre, row: row, total: (!fut && !pre && row) ? row.total : 0 });
          if (!fut && !pre && d.getDate() === 1) fom = d.getMonth();
        }
        cols.push(days);
        if (w === 0) { labels.push({ col: 1, m: START_DATE.getMonth() }); lc = 1; lm = START_DATE.getMonth(); }
        else if (fom !== null && fom !== lm && w + 1 - lc >= 2) { labels.push({ col: w + 1, m: fom }); lc = w + 1; lm = fom; }
      }
      html += '<div class="hm-months" style="grid-template-columns:repeat(' + weeks + ',minmax(0,1fr))">' + labels.map(function (l) { return '<span class="hm-month-lbl" style="grid-column:' + l.col + '">' + monthLabel(l.m) + '</span>'; }).join('') + '</div>';
      if (heat.mode === 'week') {
        var wks = cols.map(function (ds) { var real = ds.filter(function (x) { return !x.fut && x.row; }).map(function (x) { return x.row; }), vis = ds.filter(function (x) { return !x.fut; }); return { key: 'w-' + ds[0].k, s: (vis[0] || ds[0]).d, e: (vis[vis.length - 1] || ds[0]).d, rows: real, agg: sumRows(real) }; });
        var lvW = quantileLv(wks.map(function (b) { return b.agg.total; }));
        html += '<div class="hm-grid-week" style="grid-template-columns:repeat(' + weeks + ',minmax(0,1fr))">' + wks.map(function (b) {
          var ti = fmtShort(b.s) + ' – ' + fmtShort(b.e), idx = heat.items.push({ kind: 'week', key: b.key, title: ti, rows: b.rows, agg: b.agg, hasData: b.agg.total > 0 }) - 1;
          return '<button type="button" class="hm-cell hm-week-col' + (heat.selectedKey === b.key ? ' is-selected' : '') + '" data-level="' + lvW(b.agg.total) + '" data-hm="' + idx + '" aria-label="' + esc(ti) + '"></button>';
        }).join('') + '</div>';
      } else {
        var flat = []; cols.forEach(function (ds) { ds.forEach(function (x) { flat.push(x); }); });
        var lvD = quantileLv(flat.filter(function (x) { return !x.fut; }).map(function (x) { return x.total; }));
        html += '<div class="hm-grid" style="grid-template-columns:repeat(' + weeks + ',minmax(0,1fr))">' + flat.map(function (x) {
          if (x.fut) return '<span class="hm-cell is-future" aria-hidden="true"></span>';
          var agg = x.row ? { total: x.row.total, steps: x.row.steps, plat: x.row.plat } : { total: 0, steps: 0, plat: { antigravity: 0, codex: 0, claude: 0, kimi: 0 } };
          var ti = fmtDayTitle(x.d), idx = heat.items.push({ kind: 'day', key: x.k, d: x.d, row: x.row, title: ti, agg: agg, hasData: x.total > 0 }) - 1;
          return '<button type="button" class="hm-cell' + (heat.selectedKey === x.k ? ' is-selected' : '') + '" data-level="' + lvD(x.total) + '" data-hm="' + idx + '" aria-label="' + esc(ti) + '"></button>';
        }).join('') + '</div>';
      }
    }
    hmHost.innerHTML = '<div class="hm-board' + (anim && !reduceMotion() ? ' is-morphing' : '') + '">' + html + '</div>';
    hmHost.querySelectorAll('[data-hm]').forEach(function (el) {
      var item = heat.items[Number(el.getAttribute('data-hm'))];
      el.addEventListener('pointerenter', function () { showTip(el, item.title, item.agg.total, item.agg.steps, platSegs(item.agg.plat)); });
      el.addEventListener('pointerleave', schedHideTip);
      el.addEventListener('click', function (e) {
        if (!item.hasData) return; e.stopPropagation();
        heat.selectedKey = item.key; heat.selectedRange = item; if (item.kind === 'day') heat.barMode = 'hourly';
        hmHost.querySelectorAll('.hm-cell.is-selected').forEach(function (c) { c.classList.remove('is-selected'); }); el.classList.add('is-selected');
        renderStackedBars(true);
      });
    });
    document.querySelectorAll('#hm-mode [data-mode]').forEach(function (b) { var on = b.getAttribute('data-mode') === heat.mode; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    document.getElementById('heatmap-card').setAttribute('data-mode', heat.mode);
    var m = heat.items.filter(function (x) { return x.key === heat.selectedKey; })[0];
    if (!m) { for (var j = heat.items.length - 1; j >= 0; j--) if (heat.items[j].hasData) { m = heat.items[j]; break; } if (m) heat.selectedKey = m.key; }
    heat.selectedRange = m || null; renderStackedBars(anim);
  }
  function renderStackedBars(anim) {
    var host = document.getElementById('bar-host'), tEl = document.getElementById('bar-title'), sEl = document.getElementById('bar-sub'), tog = document.getElementById('bar-mode-toggle');
    var sel = heat.selectedRange, isDay = sel && sel.kind === 'day';
    if (tog) { tog.hidden = !isDay; if (isDay) tog.querySelectorAll('[data-bar-mode]').forEach(function (b) { var on = b.getAttribute('data-bar-mode') === heat.barMode; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); }); }
    var bars = [], cls = 'chart-bars';
    if (isDay && heat.barMode === 'hourly' && sel.row) {
      cls += ' is-hourly'; var pk = 0, pkH = -1, act = 0;
      sel.row.hours.forEach(function (h) { if (h.total > 0) { act++; if (h.total > pk) { pk = h.total; pkH = h.h; } } var hh = pad2(h.h), nh = h.h === 23 ? '24' : pad2(h.h + 1); bars.push({ label: hh, total: h.total, steps: h.steps, plat: h.plat, tipTitle: sel.row.key + ' ' + hh + ':00–' + nh + ':00' }); });
      tEl.textContent = (sel.row.key === SHOWCASE.endDate ? t('s2.todayTag') + ' (' + sel.row.key.slice(5) + ')' : sel.row.key.slice(5)) + ' · ' + t('s2.hourlyTitle');
      sEl.textContent = act > 0 ? t('s2.peak') + ' ' + pad2(pkH) + ':00–' + pad2(pkH + 1) + ':00 (' + fmtCompact(pk) + ') · ' + act + ' ' + t('s2.activeHours') : t('s.noData');
    } else if (sel && sel.rows && sel.rows.length) {
      if (sel.rows.length > 18) cls += ' is-dense';
      sel.rows.forEach(function (r) { bars.push({ label: r.key.slice(5), total: r.total, steps: r.steps, plat: r.plat, tipTitle: fmtDayTitle(r.date) }); });
      tEl.textContent = sel.title + ' · ' + t('s2.periodTitle'); sEl.textContent = sel.rows.length + ' ' + t('s2.daysLabel') + ' · ' + t('s2.totalLabel') + ' ' + fmtCompact(sel.agg.total);
    } else {
      DATA.rowsAsc.slice(-14).forEach(function (r) { bars.push({ label: r.key.slice(5), total: r.total, steps: r.steps, plat: r.plat, tipTitle: fmtDayTitle(r.date) }); });
      tEl.textContent = t('s2.dailyTitle'); sEl.textContent = '14 ' + t('s2.daysLabel');
    }
    var maxV = Math.max.apply(null, bars.map(function (b) { return b.total; }).concat([1]));
    host.innerHTML = '<div class="' + cls + '">' + bars.map(function (b, i) {
      var h = b.total > 0 ? Math.max((b.total / maxV) * 100, 3.5) : 0;
      var segs = ['kimi', 'claude', 'codex', 'antigravity'].map(function (k) { var v = b.plat[k] || 0; return v > 0 ? '<div style="height:' + ((v / b.total) * 100).toFixed(1) + '%;background:' + PLATFORM_COLOR[k] + '"></div>' : ''; }).join('');
      return '<button type="button" class="c-col' + (b.total === 0 ? ' is-empty' : '') + '" data-bar="' + i + '"><span class="c-val">' + (b.total > 0 ? fmtCompact1(b.total) : '') + '</span><span class="c-track"><span class="c-stack" style="height:' + (anim && !reduceMotion() ? 0 : h).toFixed(1) + '%" data-h="' + h.toFixed(1) + '%">' + segs + '</span></span><span class="c-date">' + esc(b.label) + '</span></button>';
    }).join('') + '</div>';
    if (anim && !reduceMotion()) requestAnimationFrame(function () { requestAnimationFrame(function () { host.querySelectorAll('.c-stack').forEach(function (st) { st.style.height = st.getAttribute('data-h'); }); }); });
    host.querySelectorAll('[data-bar]').forEach(function (el) { var b = bars[Number(el.getAttribute('data-bar'))]; el.addEventListener('pointerenter', function () { showTip(el, b.tipTitle, b.total, b.steps, platSegs(b.plat)); }); el.addEventListener('pointerleave', schedHideTip); });
  }

  /* Slide 4: Donuts */
  var donutCleanup = null, donutsEntered = false, R_LG = 80, C_LG = 2 * Math.PI * R_LG;
  function donutArcs(groups, grand, anim) {
    var off = 0, out = [];
    groups.forEach(function (v) {
      var al = (v.value / Math.max(1, grand)) * C_LG, gap = Math.min(3.5, al * 0.25), us = Math.max(1, al - gap);
      var vs = v.ring.reduce(function (a, m) { return a + m.value; }, 0), ig = v.ring.length > 1 ? Math.min(1.3, (us * 0.14) / (v.ring.length - 1)) : 0, bd = Math.max(1, us - ig * Math.max(0, v.ring.length - 1)), cur = off;
      v.ring.forEach(function (m, i) { var seg = Math.max(0.8, (m.value / vs) * bd); var da = seg.toFixed(2) + ' ' + (C_LG - seg).toFixed(2); out.push('<circle class="donut-seg" data-seg-vendor="' + v.key + '" data-seg-model="' + esc(m.name) + '" data-da="' + da + '" cx="100" cy="100" r="' + R_LG + '" style="stroke:' + m.color + '" stroke-dasharray="' + (anim ? '0 ' + C_LG.toFixed(2) : da) + '" stroke-dashoffset="' + (-cur).toFixed(2) + '"/>'); cur += seg + (i < v.ring.length - 1 ? ig : 0); });
      off += al;
    });
    return out.join('');
  }
  function vListHtml(s) { return s.groups.map(function (v) { return '<div class="dist-row is-vendor-row" data-vendor="' + v.key + '" tabindex="0"><span class="dist-dot" style="background:' + v.swatch + '"></span><span class="dist-name">' + esc(v.label) + '</span><span class="dist-val">' + esc(s.fmt(v.value)) + '</span><span class="dist-pct">' + v.pct.toFixed(1) + '%</span></div>'; }).join(''); }
  function dListHtml(s, vk) {
    var v = s.groups.filter(function (g) { return g.key === vk; })[0]; if (!v) return '';
    return '<div class="dist-drill-head" data-drill-back tabindex="0" title="' + esc(t('s.back')) + '"><span class="dist-back">‹</span><span class="dist-dot" style="background:' + v.swatch + '"></span><span class="dist-drill-vendor">' + esc(v.label) + '</span><span class="dist-val">' + esc(s.fmt(v.value)) + '</span><span class="dist-pct">' + v.pct.toFixed(1) + '%</span></div><div class="dist-drill-rows">' +
      v.list.map(function (m) { return '<div class="dist-row is-model-row" data-vendor="' + v.key + '" data-model="' + esc(m.name) + '"><span class="dist-dot" style="background:' + m.color + '"></span><span class="dist-name">' + esc(m.name) + '</span><span class="dist-val">' + esc(s.fmt(m.value)) + '</span><span class="dist-pct">' + m.vendorPct.toFixed(1) + '%</span></div>'; }).join('') + '</div>';
  }
  function renderDonuts(anim) {
    var host = document.getElementById('dist-pair'); if (!host) return; if (donutCleanup) donutCleanup();
    var tok = buildVendorGroups('token'), cost = buildVendorGroups('cost');
    var specs = [
      { id: 'dist-token', title: t('s.tokDist'), unit: t('s.tokUnit'), groups: tok.groups, grand: tok.grand, total: fmtCompact(tok.grand), fmt: fmtCompact, center: fmtCompact },
      { id: 'dist-cost', title: t('s.costDist'), unit: t('s.costUnit'), groups: cost.groups, grand: cost.grand, total: fmtUsdDonut(cost.grand), fmt: fmtUsd, center: fmtUsdDonut }
    ];
    host.innerHTML = specs.map(function (s) {
      return '<article id="' + s.id + '" class="card dist-card-lg"><div class="dist-head"><h3 class="dist-title">' + esc(s.title) + '</h3><span class="dist-unit">' + esc(s.unit) + '</span></div><div class="dist-body-lg"><div class="donut-wrap-lg"><svg class="donut-svg-lg" viewBox="0 0 200 200" aria-hidden="true"><circle class="donut-track" cx="100" cy="100" r="' + R_LG + '"/>' + donutArcs(s.groups, s.grand, Boolean(anim && !reduceMotion())) + '</svg><div class="donut-center"><span class="donut-big-lg">' + esc(s.total) + '</span><span class="donut-sub-lg"></span></div></div><div class="dist-list-lg">' + vListHtml(s) + '</div></div></article>';
    }).join('');
    var rts = specs.map(function (s) { var c = document.getElementById(s.id); return { spec: s, card: c, body: c.querySelector('.dist-body-lg'), list: c.querySelector('.dist-list-lg'), big: c.querySelector('.donut-big-lg'), sub: c.querySelector('.donut-sub-lg'), rendered: null }; });
    var aV = null, aM = null, pV = null, dr = {}, lT = null, iT = null;
    function sync() {
      var pg = document.getElementById('vendor-pills');
      if (pg) pg.querySelectorAll('[data-vpill]').forEach(function (b) { var on = b.getAttribute('data-vpill') === (aV || 'all'); b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
      rts.forEach(function (rt) {
        var want = aV !== null && dr[rt.spec.id] ? aV : null;
        if (rt.rendered !== want) { rt.rendered = want; rt.list.classList.toggle('is-drilling', want !== null); rt.list.innerHTML = want !== null ? dListHtml(rt.spec, want) : vListHtml(rt.spec); wire(rt); }
        var hl = aV !== null; rt.card.classList.toggle('is-highlighting', hl); rt.card.classList.toggle('is-model-highlighting', hl && aM !== null && want !== null);
        rt.card.querySelectorAll('.donut-seg').forEach(function (seg) { var mv = hl && seg.getAttribute('data-seg-vendor') === aV; seg.classList.toggle('is-vendor-active', mv); seg.classList.toggle('is-model-active', mv && aM !== null && seg.getAttribute('data-seg-model') === aM); });
        if (rt.rendered === null) rt.list.querySelectorAll('.is-vendor-row').forEach(function (r) { r.classList.toggle('is-active', hl && r.getAttribute('data-vendor') === aV); });
        else rt.list.querySelectorAll('.is-model-row').forEach(function (r) { r.classList.toggle('is-active', aM !== null && r.getAttribute('data-model') === aM); });
        if (!hl) { rt.big.textContent = rt.spec.total; rt.sub.textContent = ''; }
        else { var g = rt.spec.groups.filter(function (x) { return x.key === aV; })[0], m = aM && g ? g.list.filter(function (x) { return x.name === aM; })[0] : null; if (m) { rt.big.textContent = rt.spec.center(m.value); rt.sub.textContent = m.globalPct.toFixed(1) + '%'; } else if (g) { rt.big.textContent = rt.spec.center(g.value); rt.sub.textContent = g.pct.toFixed(1) + '%'; } }
      });
    }
    function reset(clr) { clearTimeout(lT); clearTimeout(iT); if (clr) pV = null; aV = pV; aM = null; dr = {}; if (pV) rts.forEach(function (o) { dr[o.spec.id] = true; }); sync(); }
    function wire(rt) {
      if (rt.rendered === null) {
        rt.list.querySelectorAll('.is-vendor-row').forEach(function (row) {
          var vk = row.getAttribute('data-vendor');
          row.addEventListener('pointerenter', function () { clearTimeout(lT); clearTimeout(iT); aV = vk; aM = null; rts.forEach(function (o) { if (o !== rt) dr[o.spec.id] = true; }); sync(); iT = setTimeout(function () { if (aV === vk) { dr[rt.spec.id] = true; sync(); } }, 240); });
          row.addEventListener('pointerleave', function () { clearTimeout(iT); });
          row.addEventListener('click', function () { clearTimeout(lT); clearTimeout(iT); pV = vk; aV = vk; aM = null; rts.forEach(function (o) { dr[o.spec.id] = true; }); sync(); });
        });
      } else {
        var back = rt.list.querySelector('[data-drill-back]'); if (back) { back.addEventListener('click', function () { reset(true); }); back.addEventListener('pointerenter', function () { clearTimeout(lT); aM = null; sync(); }); }
        rt.list.querySelectorAll('.is-model-row').forEach(function (row) { row.addEventListener('pointerenter', function () { clearTimeout(lT); aV = row.getAttribute('data-vendor'); aM = row.getAttribute('data-model'); sync(); }); });
      }
    }
    rts.forEach(function (rt) {
      wire(rt);
      rt.card.querySelectorAll('.donut-seg').forEach(function (seg) { seg.addEventListener('pointerenter', function () { clearTimeout(lT); clearTimeout(iT); aV = seg.getAttribute('data-seg-vendor'); aM = seg.getAttribute('data-seg-model'); rts.forEach(function (o) { dr[o.spec.id] = true; }); sync(); }); });
      rt.body.addEventListener('pointerenter', function () { clearTimeout(lT); });
      rt.body.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') { clearTimeout(lT); lT = setTimeout(function () { reset(false); }, 110); } });
    });
    var pg = document.getElementById('vendor-pills');
    var onP = function (e) { var b = e.target.closest && e.target.closest('[data-vpill]'); if (!b) return; var v = b.getAttribute('data-vpill'); if (v === 'all') reset(true); else { clearTimeout(lT); clearTimeout(iT); pV = v; aV = v; aM = null; rts.forEach(function (o) { dr[o.spec.id] = true; }); sync(); } };
    if (pg) pg.addEventListener('click', onP);
    donutCleanup = function () { if (pg) pg.removeEventListener('click', onP); clearTimeout(lT); clearTimeout(iT); };
  }

  /* Slide 6: Modular Install (Scope × OS) */
  var instState = { scope: 'dash', os: /Win/i.test(navigator.platform || '') || /Windows/i.test(navigator.userAgent || '') ? 'win' : 'unix' };
  function renderInstallCmd() {
    var pre = document.getElementById('cmd-active'); if (!pre) return;
    var lines = [];
    if (instState.os === 'win') {
      lines.push('<span class="term-line"><span class="prompt">&gt; </span><span class="cmd">git clone</span> https://github.com/ghostLLC/token-maxxing.git "$env:USERPROFILE\\.gemini\\config\\plugins\\token-dashboard"</span>');
      lines.push('<span class="term-line"><span class="prompt">&gt; </span><span class="cmd">cd</span> "$env:USERPROFILE\\.gemini\\config\\plugins\\token-dashboard"</span>');
      lines.push('<span class="term-line"><span class="prompt">&gt; </span><span class="cmd">npm ci</span>; <span class="cmd">npm run build:ui</span></span>');
      if (instState.scope === 'both') {
        lines.push('<span class="term-line is-comment"># Optional: add External CLI Dispatch skill</span>');
        lines.push('<span class="term-line"><span class="prompt">&gt; </span><span class="cmd">Copy-Item</span> -Recurse .\\skills\\external-cli-dispatch "$env:USERPROFILE\\.agents\\skills\\"</span>');
      }
    } else {
      lines.push('<span class="term-line"><span class="prompt">$ </span><span class="cmd">git clone</span> https://github.com/ghostLLC/token-maxxing.git ~/.gemini/config/plugins/token-dashboard</span>');
      lines.push('<span class="term-line"><span class="prompt">$ </span><span class="cmd">cd</span> ~/.gemini/config/plugins/token-dashboard</span>');
      lines.push('<span class="term-line"><span class="prompt">$ </span><span class="cmd">npm ci</span> &amp;&amp; <span class="cmd">npm run build:ui</span></span>');
      if (instState.scope === 'both') {
        lines.push('<span class="term-line is-comment"># Optional: add External CLI Dispatch skill</span>');
        lines.push('<span class="term-line"><span class="prompt">$ </span><span class="cmd">cp -r</span> ./skills/external-cli-dispatch ~/.agents/skills/</span>');
      }
    }
    pre.innerHTML = lines.join('\n');
    document.querySelectorAll('[data-os-tab]').forEach(function (b) { var on = b.getAttribute('data-os-tab') === instState.os; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    document.querySelectorAll('[data-scope]').forEach(function (b) { var on = b.getAttribute('data-scope') === instState.scope; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    var s3 = document.getElementById('inst-step-3');
    if (s3) s3.textContent = t(instState.scope === 'both' ? 'inst.s3Both' : 'inst.s3');
  }

  /* Magnetic Slide Nav (7 slides) */
  var slides = [], activeSlide = 0, wheelLock = 0;
  function setActiveUi(idx) {
    activeSlide = idx;
    document.querySelectorAll('.rail-tick').forEach(function (tk) { var on = Number(tk.getAttribute('data-slide-jump')) === idx; tk.classList.toggle('is-active', on); if (on) tk.setAttribute('aria-current', 'true'); else tk.removeAttribute('aria-current'); });
    document.querySelectorAll('.nav-links a[data-slide-jump]').forEach(function (a) { a.classList.toggle('is-active', Number(a.getAttribute('data-slide-jump')) === idx); });
  }
  function enterSlide(idx) {
    var sec = slides[idx]; if (!sec) return; sec.classList.add('is-entered');
    if (idx === 1 && !quotaEntered) { quotaEntered = true; requestAnimationFrame(function () { setTimeout(animateQuotaFill, 80); }); }
    if (idx === 4 && !donutsEntered) { donutsEntered = true; requestAnimationFrame(function () { setTimeout(function () { document.querySelectorAll('#dist-pair .donut-seg').forEach(function (s) { s.setAttribute('stroke-dasharray', s.getAttribute('data-da')); }); }, 80); }); }
  }
  function goTo(idx) {
    idx = Math.max(0, Math.min(slides.length - 1, idx)); hideTip(); setActiveUi(idx); enterSlide(idx);
    var target = slides[idx]; if (!target) return;
    window.scrollTo({ top: isSnapDesktop() ? target.offsetTop : Math.max(0, target.offsetTop - 56), behavior: reduceMotion() ? 'auto' : 'smooth' });
  }
  function bindSlides() {
    slides = [].slice.call(document.querySelectorAll('.slide[data-slide]'));
    document.querySelectorAll('[data-slide-jump]').forEach(function (el) { el.addEventListener('click', function (e) { e.preventDefault(); wheelLock = Date.now() + 620; goTo(Number(el.getAttribute('data-slide-jump'))); }); });
    if (typeof IntersectionObserver !== 'undefined') {
      var io = new IntersectionObserver(function (ens) { ens.forEach(function (en) { var i = Number(en.target.getAttribute('data-slide')); if (en.isIntersecting) { enterSlide(i); if (en.intersectionRatio >= 0.45) setActiveUi(i); } }); }, { threshold: [0.18, 0.45, 0.65] });
      slides.forEach(function (s) { io.observe(s); });
    } else slides.forEach(function (_, i) { enterSlide(i); });
    window.addEventListener('wheel', function (e) {
      if (!isSnapDesktop() || e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || Math.abs(e.deltaY) < 18) return;
      e.preventDefault(); var now = Date.now(); if (now < wheelLock) return;
      var next = activeSlide + (e.deltaY > 0 ? 1 : -1);
      if (next >= 0 && next < slides.length) { wheelLock = now + 620; goTo(next); }
    }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (!isSnapDesktop()) return; var tag = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); wheelLock = Date.now() + 500; goTo(activeSlide + 1); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); wheelLock = Date.now() + 500; goTo(activeSlide - 1); }
      else if (e.key === 'Home') { e.preventDefault(); goTo(0); } else if (e.key === 'End') { e.preventDefault(); goTo(slides.length - 1); }
    });
  }

  function boot() {
    applyI18n(); setTheme(currentTheme(), false);
    renderKpis(false); renderOverviewMinis(); renderQuotas(false); renderDispatch(); renderHeatmapAndBars(false); renderDonuts(true); renderInstallCmd();
    bindSlides();
    startKpiAutoCycle();

    [['kpi-token', 'token'], ['kpi-cost', 'cost']].forEach(function (p) {
      var el = document.getElementById(p[0]);
      el.addEventListener('pointerenter', function () { kpiHovered = true; });
      el.addEventListener('pointerleave', function () { kpiHovered = false; });
      el.addEventListener('click', function () {
        kpiPauseUntil = Date.now() + 12000;
        kpi[p[1]] = kpi[p[1]] === 'all' ? 'today' : 'all';
        renderKpis(false, { tokChanged: p[1] === 'token', costChanged: p[1] === 'cost' });
      });
    });
    document.getElementById('scenario-switcher').addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-scenario]'); if (!b) return;
      activeScenario = b.getAttribute('data-scenario');
      document.querySelectorAll('[data-scenario]').forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
      renderQuotas(true); renderOverviewMinis(); renderDispatch();
    });
    document.getElementById('task-router').addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-task]'); if (!b) return;
      activeTask = b.getAttribute('data-task'); archOverride = null;
      document.querySelectorAll('[data-task]').forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
      renderDispatch();
    });
    document.getElementById('heatmap-card').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#hm-mode button')) return; heat.mode = HMODES[(HMODES.indexOf(heat.mode) + 1) % 3]; heat.selectedKey = null; renderHeatmapAndBars(true); });
    document.getElementById('hm-mode').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-mode]'); if (!b) return; e.stopPropagation(); heat.mode = b.getAttribute('data-mode'); heat.selectedKey = null; renderHeatmapAndBars(true); });
    document.getElementById('bar-mode-toggle').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-bar-mode]'); if (!b) return; heat.barMode = b.getAttribute('data-bar-mode'); renderStackedBars(true); });

    document.querySelectorAll('[data-os-tab]').forEach(function (b) { b.addEventListener('click', function () { instState.os = b.getAttribute('data-os-tab'); renderInstallCmd(); }); });
    document.querySelectorAll('[data-scope]').forEach(function (b) { b.addEventListener('click', function () { instState.scope = b.getAttribute('data-scope'); renderInstallCmd(); }); });
    document.getElementById('copy-install-btn').addEventListener('click', function () {
      var btn = this, pre = document.getElementById('cmd-active'), clone = pre.cloneNode(true);
      clone.querySelectorAll('.prompt').forEach(function (p) { p.remove(); });
      var txt = (clone.textContent || '').replace(/\u00a0/g, ' ').trim();
      var done = function () { btn.classList.add('is-copied'); btn.querySelector('[data-copy-label]').textContent = t('inst.copied'); clearTimeout(btn._t); btn._t = setTimeout(function () { btn.classList.remove('is-copied'); btn.querySelector('[data-copy-label]').textContent = t('inst.copy'); }, 1800); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, done);
      else { var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0;left:-999px'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (err) {} document.body.removeChild(ta); done(); }
    });

    document.getElementById('theme-toggle').addEventListener('click', function () { setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true); });
    document.getElementById('lang-toggle').addEventListener('click', function () {
      lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('tm-lang', lang); } catch (e) {}
      applyI18n(); renderKpis(true); renderOverviewMinis(); renderQuotas(false); renderDispatch(); renderHeatmapAndBars(false); renderDonuts(false); renderInstallCmd();
      document.querySelectorAll('[data-copy-label]').forEach(function (l) { l.textContent = t('inst.copy'); });
    });
    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });
    root.classList.remove('i18n-pending');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
