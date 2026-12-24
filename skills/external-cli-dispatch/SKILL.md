---
name: external-cli-dispatch
description: >-
  Optional companion skill for Token Maxxing. Dispatch, monitor, review, resume
  tasks, and check real-time quota across local coding agent CLIs (OpenAI Codex
  CLI, Anthropic Claude Code CLI, Moonshot Kimi Code CLI, plus extensible Cursor
  CLI and DeepSeek Harness adapters) and optional signed-in web research via a
  browser subagent. Acts as prompt translator, technical lead, and verifier.
---

# External CLI Dispatch

Optional companion skill for **Token Maxxing**. Observe live quotas first, then delegate heavy execution to the right local coding CLI with explicit model-burn locks, least-privilege sandboxes, UTF-8 prompt files, session resume, and anti-recursion protection.

## Core Operating Loop

1. **Check Quota & Pick the Right CLI**: Check live remaining windows in Token Maxxing (or run `run-codex.ps1 -Mode quota` for a 0-token Codex check). Avoid dispatching into an exhausted 5-hour window when another CLI has headroom.
2. **Translate the Request**: Turn the user's plain-language goal into a crisp, self-contained technical prompt with workspace path, goal, constraints, target files, and verifiable completion criteria.
3. **Pass Long / Non-ASCII Prompts via `-PromptFile`**: Save multi-line or Unicode instructions as UTF-8 text and pass `-PromptFile /path/to/prompt.txt` to avoid PowerShell quoting and encoding issues.
4. **Dispatch Through Locked Wrapper Scripts** (avoid invoking raw CLIs directly unless debugging a wrapper):
   - Codex CLI: [scripts/run-codex.ps1](./scripts/run-codex.ps1)
   - Claude Code CLI: [scripts/run-claude.ps1](./scripts/run-claude.ps1)
   - Kimi Code CLI: [scripts/run-kimi.ps1](./scripts/run-kimi.ps1)
   - Cursor CLI (extensible adapter): [scripts/run-cursor.ps1](./scripts/run-cursor.ps1)
   - DeepSeek Harness CLI (extensible adapter): [scripts/run-dsh.ps1](./scripts/run-dsh.ps1) (overlay: [scripts/dsh-flash-max.patch.yml](./scripts/dsh-flash-max.patch.yml))
5. **Verify & Resume**: Inspect actual `git status`, `git diff`, and test results rather than trusting self-reports. Follow up in the same session (`-SessionId` / `-Resume` / `-Last`) when iterating.
6. **Summarize Cleanly**: Report what changed, what was verified, and any caveats without dumping raw noisy CLI logs.

## Model & Sandbox Policies

| CLI | Default / Locked Model | Default Mode / Effort | Blocked Without Explicit Flag |
| :--- | :--- | :--- | :--- |
| **Codex CLI** | `gpt-6.2-sol` | `model_reasoning_effort=high`, `read-only` sandbox | Astra models (requires `-AllowAstra`) |
| **Claude Code CLI** | `opus` (`sonnet` / `haiku` allowed) | `--effort high`, `plan` mode | Any model outside Opus/Sonnet/Haiku (requires `-AllowOtherModel`) |
| **Kimi Code CLI** | `kimi-code/k3.1-pro` | `thinking.effort=max`, `default` permission | `k3.1-pro-highspeed` (2x quota) and any other model (requires `-AllowOtherModel`) |
| **Cursor CLI** *(adapter)* | `grok-4.7-xhigh` | Fast OFF, `plan` mode | Fast mode (requires explicit `-Fast` and >= 15% quota) and other models (`-AllowOtherModel`) |
| **DeepSeek Harness** *(adapter)* | `deepseek-flash` | `reasoningEffort=max`, `read-only` | Any other model or effort (requires `-AllowOtherModel`) |

- **Anti-recursion guard**: Every wrapper sets `EXTERNAL_CLI_DISPATCH_ACTIVE=1` on its child process and refuses to start if that variable is already set.
- **Least-privilege defaults**:
  - Read-only analysis / code review: Codex `-Sandbox read-only` (or `-Mode review`); Claude `-Permission plan`; Kimi `-Permission default`; Cursor `-Permission plan` (or `ask`); `dsh` `-Permission read-only`.
  - Code edits / refactoring: Codex `-Sandbox workspace-write`; Claude `-Permission acceptEdits` (or `auto`, optional `-Worktree`); Kimi `-Permission auto` (or `yolo`); Cursor `-Permission force` (or `auto-review`, optional `-Worktree`); `dsh` `-Permission workspace-write`.

---

## 1. OpenAI Codex CLI (`run-codex.ps1`)

- Resolves `CODEX_CLI_PATH`, bundled Codex Desktop runtime, or `codex` on `PATH`.
- Clears `CODEX_API_KEY` in-process so ChatGPT OAuth quota is used when signed in.
- Honors `-Proxy <url>` or existing `HTTP_PROXY` / `HTTPS_PROXY` (no hardcoded proxy).
- Delivers prompts via UTF-8 stdin (`-`) and adds `--skip-git-repo-check` outside Git repos.

```powershell
# 0-token live quota check
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-codex.ps1" -Mode quota

# Read-only code review (uncommitted diff)
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-codex.ps1" `
  -Mode review -WorkDir "/path/to/project" -Uncommitted `
  -OutputLastMessage "/path/to/review.md"

# Workspace-write implementation
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-codex.ps1" `
  -WorkDir "/path/to/project" -Sandbox workspace-write `
  -PromptFile "/path/to/prompt.txt" `
  -OutputLastMessage "/path/to/codex-reply.md"

# Resume a previous session (-Last or -SessionId <uuid>)
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-codex.ps1" `
  -Mode resume -WorkDir "/path/to/project" -SessionId "<uuid>" `
  -PromptFile "/path/to/followup.txt"
```

---

## 2. Claude Code CLI (`run-claude.ps1`)

- Resolves `CLAUDE_CLI_PATH`, common npm/local install paths, or `claude` on `PATH`.
- Defaults to `opus` with `--effort high`; `sonnet` and `haiku` are allowed for lighter or quota-saving runs. Other models require `-AllowOtherModel`.
- Warns on stderr if `~/.claude/settings.json` points `ANTHROPIC_BASE_URL` to a non-Anthropic endpoint.
- Supports `-SafeMode` (`--safe-mode`) to bypass custom hooks/plugins when troubleshooting headless hangs.

```powershell
# Architecture or read-only planning
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-claude.ps1" `
  -WorkDir "/path/to/project" -Permission plan `
  -PromptFile "/path/to/prompt.txt" `
  -OutputLastMessage "/path/to/claude-reply.md"

# Lighter quota-saving run on Sonnet
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-claude.ps1" `
  -WorkDir "/path/to/project" -Model sonnet -Permission plan -Ephemeral `
  -PromptFile "/path/to/prompt.txt"

# Resume a session
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-claude.ps1" `
  -WorkDir "/path/to/project" -Resume "<session_id>" -Permission acceptEdits `
  -PromptFile "/path/to/followup.txt"
```

---

## 3. Kimi Code CLI (`run-kimi.ps1`)

- Resolves `KIMI_CLI_PATH`, `~/.kimi-code/bin/kimi.exe`, or `kimi` on `PATH`.
- Locks `-m kimi-code/k3.1-pro` to avoid accidental fallback to default models or 2x highspeed tiers.
- Checks `~/.kimi-code/config.toml` for `[thinking] enabled = true` and `effort = "max"`.
- Supports generic `-SkillsDir` and `-AddDir` mounting, plus listing and resuming shared CLI/Desktop sessions.

```powershell
# Run a task with UTF-8 prompt file
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-kimi.ps1" `
  -WorkDir "/path/to/project" -Permission auto `
  -PromptFile "/path/to/prompt.txt" `
  -OutputLastMessage "/path/to/kimi-reply.md"

# List shared CLI + Desktop sessions
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-kimi.ps1" `
  -Mode sessions -All -Limit 20 -Json

# Resume a session
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-kimi.ps1" `
  -WorkDir "/path/to/project" -SessionId "session_<uuid>" `
  -PromptFile "/path/to/followup.txt"
```

---

## 4. Extensible Adapters (`run-cursor.ps1` & `run-dsh.ps1`)

- **Cursor CLI (`run-cursor.ps1`)**: Locks `grok-4.7-xhigh` (Fast OFF by default). Passing `-Fast` requires explicit user intent and auto-falls back if remaining quota is below `15%` or a rate/fast limit occurs. Supports `-Worktree` and `-Resume`.
- **DeepSeek Harness (`run-dsh.ps1`)**: Requires Node.js `>= 24.9` and `@deepseek-ai/dsh` (honors `DSH_BIN`, `NODE_EXE`, global npm prefix, and `PATH`). Applies [scripts/dsh-flash-max.patch.yml](./scripts/dsh-flash-max.patch.yml) to lock `deepseek-flash` with `reasoningEffort: max` using existing local account credentials.

```powershell
# Cursor CLI read-only planning (Fast OFF)
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-cursor.ps1" `
  -WorkDir "/path/to/project" -Permission plan `
  -PromptFile "/path/to/prompt.txt"

# DeepSeek Harness read-only analysis
powershell -NoProfile -ExecutionPolicy Bypass -File "~/.agents/skills/external-cli-dispatch/scripts/run-dsh.ps1" `
  -WorkDir "/path/to/project" -Permission read-only `
  -PromptFile "/path/to/prompt.txt"
```

---

## 5. Optional Browser-Based Web Research

For general documentation lookup or tech comparisons without spending coding-CLI quota, delegate web research to a built-in browser subagent using an already signed-in chat tab. Stop immediately if sign-in or any anti-bot/CAPTCHA challenge appears—never bypass challenges or enter credentials programmatically.

## 6. Environment Overrides

- `CODEX_CLI_PATH` — custom path to `codex`
- `CLAUDE_CLI_PATH` — custom path to `claude`
- `KIMI_CLI_PATH` — custom path to `kimi`
- `DSH_BIN` — custom path to `@deepseek-ai/dsh/lib/bin.js`
- `NODE_EXE` — custom path to Node.js `>= 24.9`
- `HTTP_PROXY` / `HTTPS_PROXY` — optional proxy URL (respected when set; pass `-Proxy none` to disable for Codex)
- `EXTERNAL_CLI_DISPATCH_ACTIVE` — set automatically to `1` on child processes to block recursion

## 7. Adding New Adapters

1. Add `scripts/run-<tool>.ps1` with `-DryRun`, `EXTERNAL_CLI_DISPATCH_ACTIVE=1` recursion guard, UTF-8 I/O, least-privilege default permission/sandbox, and explicit model-burn lock.
2. Document its policy, auth behavior, and examples in a new section of this file.
