# Security Policy

## Local-First Architecture

Token Maxxing runs entirely on your local machine as an Antigravity MCP App plugin over stdio:

- **No telemetry or backend server:** Usage logs, conversation titles, and snapshots are never sent to any author-controlled or third-party analytics server.
- **0-token read-only probes:** Quota checks call local CLI usage commands (`agy usage --json`, `codex app-server` `account/rateLimits/read`, `claude doctor` when renewing an expired OAuth token) or official provider usage endpoints directly using the credentials your CLIs already store locally.
- **Read-only session scanning:** Historical token logs are read from local disk only (with SQLite opened in `readOnly: true` mode for Codex).
- **Credential handling:** OAuth bearer tokens are never logged, never passed on command-line arguments (proxy curl uses stdin config `-K -`), and error strings redact bearer tokens, `sk-*` keys, and JSON token fields.
- **Local cache files:** `.dashboard-snapshot.json` and `.cursor-about-cache.json` stay strictly on disk and are excluded by `.gitignore`.

## Optional Companion Skill Guardrails

The optional `skills/external-cli-dispatch` wrapper scripts apply defensive guardrails when delegating tasks to local CLIs: every wrapper sets `EXTERNAL_CLI_DISPATCH_ACTIVE=1` on child processes and refuses to run if already set (preventing recursive delegation), defaults to least-privilege sandboxes/modes (`read-only`, `plan`, or `default`), enforces explicit model-burn locks (requiring opt-in flags such as `-AllowAstra`, `-AllowOtherModel`, or `-Fast` for higher-cost tiers), and uses only existing local CLI credentials with no hardcoded proxy URLs or external relay services.

## Environment Overrides

- `AGY_BIN` — custom path to the `agy` binary
- `CODEX_CLI_PATH` — custom path to the `codex` binary
- `CLAUDE_CLI_PATH` — custom path to the `claude` binary
- `KIMI_OAUTH_CLIENT_ID` — optional override for Kimi CLI's public OAuth client ID
- `HTTPS_PROXY` / `HTTP_PROXY` — optional proxy URL used for Anthropic OAuth usage probes

## Reporting a Vulnerability

If you discover a security or privacy issue, please do **not** open a public issue with sensitive details or credentials. Instead, report it privately via GitHub Security Advisories:

https://github.com/ghostLLC/token-maxxing/security/advisories/new
