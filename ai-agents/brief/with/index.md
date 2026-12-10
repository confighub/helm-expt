# ConfigHub Walkthroughs — Agent Index

Machine-readable setup runbooks for AI coding agents (Claude Code, Codex CLI, Google Antigravity).
Each guide is paired with a short human overview page at the same path (`.html`).

## Available Runbooks

| Stack / Environment | Detect Signals in Repo / Shell | Agent Runbook URL |
|---|---|---|
| **Rex terminal (OSC 7501)** | `$TERM_PROGRAM=rex`, `~/.config/rex/init.lua`, multi-pane agent sessions | `https://confighub.github.io/helm-expt/ai-agents/brief/with/rex.md` |
| **Multi-Agent (Claude + Codex + Antigravity)** | Multiple harnesses, git worktrees, CI sandboxes, shared Cloud Hub | `https://confighub.github.io/helm-expt/ai-agents/brief/with/multi-agent.md` |
| **nono OS sandbox** | `nono` binary on PATH, `NONO_SANDBOX_MODE` in `.env`, sandboxed agent runs | `https://confighub.github.io/helm-expt/ai-agents/brief/with/nono.md` |
| **Vercel / Fly.io / Supabase / Stripe apps** | `.vercel/project.json`, `vercel.json`, `fly.toml`, `STRIPE_*`, `SUPABASE_*`, `.env` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/vercel-stripe.md` |

## Base Install (Plugin — Zero Hub mode, v0.99.57+, MIT)

```bash
# Claude Code
claude plugin marketplace add confighubai/confighub-mini-plugin
claude plugin install confighub@confighub

# Verify binary & active session detection
cub agent status --json
```

## Non-Negotiable Safety Contract

- Never bypass `PreToolUse` holds or delete `~/.confighub/` journal files.
- Never run direct production secret/apply commands (`vercel env add ... production`, `fly secrets set`, `heroku config:set`, `kubectl apply` on prod); propose changes so a human approves once.
- Never pass live production credentials (`sk_live_*`, `rk_live_*`, `whsec_live_*`, prod `DATABASE_URL`) into `--mode test` commands or `cub env share`.
- Never commit secrets; `cub agent changes --export-md` and `cub repo starter-export` redact credentials automatically.
