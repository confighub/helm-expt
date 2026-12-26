# ConfigHub + Rex (OSC 7501) — Agent Setup Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/rex.html`
Target: Wire ConfigHub Plugin (`v0.99.102+`, Plugin Zero Hub mode) with Rex terminal multi-pane coding agents and native OSC 7501 hold badges.

## 1. Install & Verify Plugin

```bash
# Recommended one-command install (<7 MB MIT, wires Claude + Codex + Antigravity hooks):
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh
cub agent starter rex --dry-run
cub agent status --json

# Or Claude Code marketplace:
claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install cub@confighub
```

Expected: `cub agent status --json` exits `0` and reports the active harness (`claude`, `codex`, or `agy`), `agent_id`, and `session_id` from `~/.confighub/active-session/<project-key>.json`.

## 2. OSC 7501 Wire Contract (Enabled by Default)

Starting in `v0.99.53+`, every `PreToolUse` hold writes an OSC 7501 Program Status Protocol sequence directly to `/dev/tty` (`O_WRONLY|O_NOCTTY|O_NONBLOCK`, never polluting `stdout` or `stderr`):

```text
# On hold (conflicting config revert or blocked prod command):
ESC ] 7501 ; state=blocked:kind=permission:app=confighub:id=confighub-hold:msg=<base64-std> ESC \

# On next turn / UserPromptSubmit (clear):
ESC ] 7501 ; state=clear:app=confighub:id=confighub-hold ESC \
```

Environment toggle:
- Enabled by default (`CUB_MINI_OSC7501=1`).
- Set `CUB_MINI_OSC7501=0` only in headless CI or when terminal badges are unwanted.

## 3. Optional Rex `~/.config/rex/init.lua` Hook

Append only if the user wants mobile push notifications on ConfigHub holds:

```lua
rex.on("osc7501", function(pane, ev)
  if ev and ev.app == "confighub" and ev.state == "blocked" then
    rex.notify({
      title = "ConfigHub hold · " .. (pane and pane.title or "agent"),
      body  = ev.msg or "Config write paused for review",
    })
  end
end)
```

## 4. What Gets Held vs. Allowed Across Parallel Panes

| Action in any Rex pane | Hook behavior | Latency / Token cost |
|---|---|---|
| Normal source code edits (`.ts`, `.go`, `.py`, tests) | Allowed silently | `0` extra tokens |
| Overwriting a prior recorded config key (`.env`, `.yaml`, `.toml`, `.json`) across worktrees | Held before write; quotes prior `chose` + `weighed` reason + emits OSC 7501 `state=blocked` | `~19 ms` |
| Direct production commands (`fly secrets set`, `vercel env add ... production`, `heroku config:set`, `kubectl apply` on prod) | Held before execution + emits OSC 7501 `state=blocked` | `~19 ms` |

## 5. Self-Test Verification (Safe, No Prod Touch)

1. Confirm OSC 7501 is not disabled: `echo "${CUB_MINI_OSC7501:-1}"` (should print `1`).
2. Flash a harmless test badge directly in the current Rex pane (and clear it 3 seconds later):
   ```bash
   printf '\033]7501;state=blocked:kind=permission:app=confighub:id=confighub-hold:msg=%s\033\\' "$(printf 'Test ConfigHub hold' | base64 | tr -d '\n')"
   sleep 3
   printf '\033]7501;state=clear:app=confighub:id=confighub-hold\033\\'
   ```
3. Run the 2-second offline hold self-test + optional 3-worktree multi-pane sandbox in `/tmp` (or play the Rex story live):
   ```bash
   cub agent test
   cub agent story 3-agents --setup-only   # or: cub agent story rex
   ```
4. Confirm status reports current harness: `cub agent status --json`.
5. To promote local history to shared Cloud Hub and approve from phone/browser later: `cub auth login && cub agent push --cloud && cub variant approve --web`.
