<div align="center">

<img src="assets/logo.svg" alt="Token Maxxing logo" width="64" height="64">

<h1>Token Maxxing</h1>

<p>Unified local-first AI CLI quota, token, and API-equivalent cost dashboard for Antigravity.</p>

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A520-339933?style=flat-square" alt="Node 20+">
  <img src="https://img.shields.io/badge/MCP-App-111827?style=flat-square" alt="MCP App">
  <a href="https://ghostllc.github.io/token-maxxing/"><img src="https://img.shields.io/badge/live-showcase-2563eb?style=flat-square" alt="Live Showcase"></a>
</p>

<p>
  <strong>English</strong> &middot; <a href="README.zh-CN.md">简体中文</a>
</p>

<p>
  <a href="https://ghostllc.github.io/token-maxxing/">Live Showcase</a> &middot;
  <a href="#features">Features</a> &middot;
  <a href="#supported-platforms">Platforms</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#privacy--security">Privacy</a>
</p>

</div>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/dashboard-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/dashboard-light.png">
  <img alt="Token Maxxing unified dashboard inside Antigravity" src="assets/screenshots/dashboard-light.png" width="100%">
</picture>

## Features

- **Live 0-token multi-CLI quotas.** Check remaining 5-hour, weekly, and monthly limits across Antigravity, ChatGPT (Codex), Claude Code, and Kimi with liquid-bucket fill typography and reset countdowns.
- **3-mode contribution heatmap and 24-hour drilldown.** Click blank space on the heatmap to cycle Day, Week, and Month views, or select any day to inspect hourly activity.
- **Vendor-clustered token and cost donuts.** Group models under Kimi, GPT, Gemini, Claude, and DeepSeek. Hover a vendor row to highlight its share, mute others, and drill into individual models in place.
- **Split-flap KPI cards.** Toggle the Total Token and API-equivalent Cost cards independently between All-Time and Today without changing your active range filter.
- **Local-first by design.** Reads session logs directly from disk and probes quota endpoints locally with zero telemetry.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/quotas-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/quotas-light.png">
  <img alt="Four live quota cards with liquid-bucket remaining fill" src="assets/screenshots/quotas-light.png" width="100%">
</picture>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/vendor-donut-hover-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/vendor-donut-hover-light.png">
  <img alt="Vendor-grouped token and cost donuts with hover drilldown" src="assets/screenshots/vendor-donut-hover-light.png" width="100%">
</picture>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/heatmap-modes-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/heatmap-modes.png">
  <img alt="Day, Week, Month heatmap modes and 24-hour hourly drilldown" src="assets/screenshots/heatmap-modes.png" width="100%">
</picture>

## Supported Platforms

| Platform | Quota Probe | Local Log Source | Windows |
| --- | --- | --- | --- |
| **Antigravity** | `agy usage --json` | `~/.gemini/antigravity*/brain/**/transcript.jsonl` | 5h, Weekly |
| **OpenAI Codex / ChatGPT** | `codex app-server` (`account/rateLimits/read`) | `~/.codex/state_5.sqlite` (`readOnly`) | 5h, Weekly |
| **Claude Code** | Anthropic OAuth usage API (renews via `claude doctor`) | `~/.claude/projects/**/*.jsonl` | 5h, 7-day |
| **Kimi** | Kimi Code usage API | `~/.kimi-code/sessions/**/wire.jsonl` | 5h, Monthly |

## Quick Start

Requires **Node.js 20+** (Node 22+ recommended for built-in `node:sqlite` support used by the Codex scanner) and Antigravity.

**1. Clone into your Antigravity plugins directory**

```bash
# macOS / Linux
git clone https://github.com/ghostLLC/token-maxxing.git ~/.gemini/config/plugins/token-dashboard

# Windows (PowerShell)
git clone https://github.com/ghostLLC/token-maxxing.git "$env:USERPROFILE\.gemini\config\plugins\token-dashboard"
```

**2. Install dependencies and build the UI bundle**

```bash
cd ~/.gemini/config/plugins/token-dashboard
npm ci
npm run build:ui
```

**3. Enable the plugin in Antigravity**

Reload Antigravity, enable **Token Maxxing** in the Plugins Manager, and open it from the side panel or prompt bar.

<details>
<summary>Optional environment variables</summary>

| Variable | Purpose |
| --- | --- |
| `AGY_BIN` | Custom path to the `agy` binary |
| `CODEX_CLI_PATH` | Custom path to the `codex` binary |
| `CLAUDE_CLI_PATH` | Custom path to the `claude` binary |
| `KIMI_OAUTH_CLIENT_ID` | Override Kimi CLI's public OAuth client ID |
| `HTTPS_PROXY` / `HTTP_PROXY` | Optional proxy URL for Anthropic OAuth usage requests |

</details>

## Optional Companion Skill (`skills/external-cli-dispatch`)

Token Maxxing runs standalone as an Antigravity MCP App. If you also want quota-aware task delegation from Antigravity to your local coding CLIs, install the bundled companion skill ([`skills/external-cli-dispatch/SKILL.md`](skills/external-cli-dispatch/SKILL.md)):

- **Quota-first routing:** Check remaining 5h/weekly/monthly windows before delegating to Codex, Claude Code, Kimi Code, or extensible adapters (Cursor CLI, DeepSeek Harness).
- **Policy-locked wrappers:** Enforce default model-burn locks, least-privilege sandboxes (`read-only` / `plan` / `default`), UTF-8 `-PromptFile` input, session resume, and `EXTERNAL_CLI_DISPATCH_ACTIVE=1` anti-recursion protection.

```bash
# macOS / Linux (after cloning the repo into ~/.gemini/config/plugins/token-dashboard)
cp -r ./skills/external-cli-dispatch ~/.agents/skills/

# Windows (PowerShell)
Copy-Item -Recurse .\skills\external-cli-dispatch "$env:USERPROFILE\.agents\skills\"
```

## Privacy & Security

Token Maxxing runs strictly on your machine over MCP stdio. It sends **zero telemetry**, never makes model-inference calls to check quotas, opens local SQLite databases read-only, and never uploads credentials, prompts, or session titles to any external service. Local snapshot caches (`.dashboard-snapshot.json`, `.cursor-about-cache.json`) remain on disk and are gitignored.

See [SECURITY.md](SECURITY.md) for credential handling details and private vulnerability reporting.

## Contributing & License

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

Released under the [MIT License](LICENSE). Copyright &copy; 2026 ghostLLC.
