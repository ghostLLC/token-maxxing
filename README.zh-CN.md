<div align="center">

<img src="assets/logo.svg" alt="Token Maxxing logo" width="64" height="64">

<h1>Token Maxxing</h1>

<p>面向 Antigravity 的本地优先多平台 AI CLI 额度、Token 与 API 等效费用仪表盘。</p>

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A520-339933?style=flat-square" alt="Node 20+">
  <img src="https://img.shields.io/badge/MCP-App-111827?style=flat-square" alt="MCP App">
  <a href="https://ghostllc.github.io/token-maxxing/"><img src="https://img.shields.io/badge/live-showcase-2563eb?style=flat-square" alt="Live Showcase"></a>
</p>

<p>
  <a href="README.md">English</a> &middot; <strong>简体中文</strong>
</p>

<p>
  <a href="https://ghostllc.github.io/token-maxxing/">在线演示</a> &middot;
  <a href="#功能亮点">功能亮点</a> &middot;
  <a href="#支持平台">支持平台</a> &middot;
  <a href="#快速开始">快速开始</a> &middot;
  <a href="#隐私与安全">隐私与安全</a>
</p>

</div>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/dashboard-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/dashboard-light.png">
  <img alt="Token Maxxing 仪表盘总览" src="assets/screenshots/dashboard-light.png" width="100%">
</picture>

## 功能亮点

- **零 Token 消耗的实时多 CLI 额度。** 同屏查看 Antigravity、ChatGPT (Codex)、Claude Code 与 Kimi 的 5 小时、周度及月度剩余额度，配合液体水位品牌标题与刷新倒计时。
- **三模式贡献热力图与 24 小时分时视图。** 点击热力图空白处即可循环切换按日 / 按周 / 按月视图，点击任意活跃日期即可下钻查看分时段消耗。
- **按厂商聚类的 Token 与费用环形图。** 自动归并 Kimi、GPT、Gemini、Claude、DeepSeek 模型系列；悬停厂商行可高亮对应扇区、淡化其余厂商并在原位展开子模型明细。
- **翻牌式 KPI 切换卡片。** 总 Token 与 API 等效费用两张卡片支持各自独立点击切换「累计 / 今日」，不打断当前全局筛选范围。
- **彻底的本地优先架构。** 所有会话日志与凭证均留在本机磁盘，零遥测、零云端中转。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/quotas-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/quotas-light.png">
  <img alt="四个实时额度卡片与液体水位效果" src="assets/screenshots/quotas-light.png" width="100%">
</picture>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/vendor-donut-hover-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/vendor-donut-hover-light.png">
  <img alt="按厂商聚类的 Token 与费用环形图悬停下钻" src="assets/screenshots/vendor-donut-hover-light.png" width="100%">
</picture>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/heatmap-modes-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/heatmap-modes.png">
  <img alt="按日、按周、按月热力图与 24 小时分时视图" src="assets/screenshots/heatmap-modes.png" width="100%">
</picture>

## 支持平台

| 平台 | 额度探测方式 | 本地日志来源 | 额度窗口 |
| --- | --- | --- | --- |
| **Antigravity** | `agy usage --json` | `~/.gemini/antigravity*/brain/**/transcript.jsonl` | 5 小时、周度 |
| **OpenAI Codex / ChatGPT** | `codex app-server` (`account/rateLimits/read`) | `~/.codex/state_5.sqlite`（只读） | 5 小时、周度 |
| **Claude Code** | Anthropic OAuth 用量接口（过期时通过 `claude doctor` 自动续期） | `~/.claude/projects/**/*.jsonl` | 5 小时、7 天 |
| **Kimi** | Kimi Code 用量接口 | `~/.kimi-code/sessions/**/wire.jsonl` | 5 小时、月度 |

## 快速开始

需要 **Node.js 20+**（推荐 Node 22+ 以支持 Codex 日志扫描所需的内置 `node:sqlite`）及 Antigravity。

**1. 克隆到 Antigravity 插件目录**

```bash
# macOS / Linux
git clone https://github.com/ghostLLC/token-maxxing.git ~/.gemini/config/plugins/token-dashboard

# Windows (PowerShell)
git clone https://github.com/ghostLLC/token-maxxing.git "$env:USERPROFILE\.gemini\config\plugins\token-dashboard"
```

**2. 安装依赖并构建 UI 产物**

```bash
cd ~/.gemini/config/plugins/token-dashboard
npm ci
npm run build:ui
```

**3. 在 Antigravity 中启用插件**

重新加载 Antigravity，在插件管理器中启用 **Token Maxxing**，随后即可从侧边栏或对话入口打开。

<details>
<summary>可选环境变量</summary>

| 变量名 | 说明 |
| --- | --- |
| `AGY_BIN` | 自定义 `agy` 可执行文件路径 |
| `CODEX_CLI_PATH` | 自定义 `codex` 可执行文件路径 |
| `CLAUDE_CLI_PATH` | 自定义 `claude` 可执行文件路径 |
| `KIMI_OAUTH_CLIENT_ID` | 覆盖 Kimi CLI 公开 OAuth Client ID |
| `HTTPS_PROXY` / `HTTP_PROXY` | 可选，用于 Anthropic OAuth 用量请求的代理地址 |

</details>

## 可选配套 Skill（`skills/external-cli-dispatch`）

Token Maxxing 可作为独立 Antigravity MCP App 使用。如果希望进一步按实时额度余量将任务派发给本机各编码 CLI，可一并安装仓库内置的可选配套 Skill（[`skills/external-cli-dispatch/SKILL.md`](skills/external-cli-dispatch/SKILL.md)）：

- **按额度选型：** 先看清 5 小时 / 周度 / 月度余量，再派发给 Codex、Claude Code、Kimi Code 或可扩展适配器（Cursor CLI、DeepSeek Harness）。
- **护栏化封装脚本：** 默认启用模型防误烧锁、最小权限沙箱（`read-only` / `plan` / `default`）、UTF-8 `-PromptFile` 输入、会话续接以及 `EXTERNAL_CLI_DISPATCH_ACTIVE=1` 防递归保护。

```bash
# macOS / Linux（在已克隆的插件目录内执行）
cp -r ./skills/external-cli-dispatch ~/.agents/skills/

# Windows (PowerShell)
Copy-Item -Recurse .\skills\external-cli-dispatch "$env:USERPROFILE\.agents\skills\"
```

## 隐私与安全

Token Maxxing 完全通过本地 MCP stdio 在你的设备内运行：**零遥测**、不发起任何模型推理调用、以只读方式打开本地 SQLite 数据库，也不会向任何外部服务上传凭证、提示词或会话标题。本地快照缓存（`.dashboard-snapshot.json`、`.cursor-about-cache.json`）仅存放在本机磁盘且已写入 `.gitignore`。

详见 [SECURITY.md](SECURITY.md)。

## 参与贡献与许可

欢迎提交 Issue 或 Pull Request，详情请见 [CONTRIBUTING.md](CONTRIBUTING.md)。

本项目基于 [MIT License](LICENSE) 开源。Copyright &copy; 2026 ghostLLC.
