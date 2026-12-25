## Summary

<!-- Briefly describe what this PR changes and why. -->

## Verification

- [ ] `npm run build:ui` (if `ui/src/app.ts` or `ui/template.html` changed)
- [ ] `node --check server/index.mjs`

<!-- Note any additional tests, manual checks, or screenshots. -->

## Checklist

- [ ] Quota probes remain read-only and 0-token (no model inference calls).
- [ ] No local snapshots (`.dashboard-snapshot.json`, `.cursor-about-cache.json`), OAuth credentials, API keys, emails, or personal paths are included.
- [ ] Changes stay focused and aligned with existing conventions.
