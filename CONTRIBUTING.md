# Contributing to Token Maxxing

Thanks for taking the time to contribute. Bug reports, platform fixes, pricing updates, and UI refinements are all welcome.

## Local Development

Prerequisites: Node.js 20+ (Node 22+ recommended for built-in `node:sqlite` support used by the Codex scanner).

```bash
npm ci
npm run build:ui
node --check server/index.mjs
```

### Project Layout

- `server/index.mjs` — MCP stdio server, 0-token CLI quota probes, and local session log scanners
- `ui/template.html` — MCP App HTML/CSS shell
- `ui/src/app.ts` — Dashboard client state, split-flap KPIs, heatmap, liquid-bucket quotas, and vendor donuts
- `ui/build.mjs` — Bundles and verifies `ui/dashboard.html`
- `docs/` — GitHub Pages promotional microsite (pure static HTML/CSS/JS with relative asset paths)

## Pull Request Checklist

1. Rebuild `ui/dashboard.html` with `npm run build:ui` whenever `ui/src/app.ts` or `ui/template.html` changes.
2. Verify `node --check server/index.mjs` exits cleanly.
3. Keep all quota probes read-only and 0-token (no model inference calls).
4. Never commit local snapshots (`.dashboard-snapshot.json`, `.cursor-about-cache.json`), OAuth credentials, API keys, or personal session paths.
5. Keep changes focused and describe what you tested.

## Issues

When reporting a platform or CLI probe issue, please include your OS, Node.js version, CLI version, and sanitized error output (remove any tokens, keys, or personal paths).
