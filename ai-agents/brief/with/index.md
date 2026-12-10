# ConfigHub Walkthroughs — Agent Master Index

Machine-readable setup runbooks for AI coding agents (Claude Code, Codex CLI, Google Antigravity).
Every runbook is paired with a clean Vo human walkthrough page (`.html`) and 15-second demo clip at the same path.

## Available Runbooks (5)

| # | Stack / Environment | Detect Signals in Repo / Shell | Agent Runbook URL | Runnable Example |
|---|---|---|---|---|
| 01 | **Rex terminal (OSC 7501)** | `$TERM_PROGRAM=rex`, `~/.config/rex/init.lua`, multi-pane agent runs | `https://confighub.github.io/helm-expt/ai-agents/brief/with/rex.md` | `confighub-mini-plugin/examples/attach/rex` |
| 02 | **Multi-Agent (Claude + Codex + Antigravity)** | Multiple harnesses, separate git worktrees, CI sandboxes, Cloud Hub | `https://confighub.github.io/helm-expt/ai-agents/brief/with/multi-agent.md` | — |
| 03 | **nono OS sandbox** | `nono` binary on PATH, `NONO_SANDBOX_MODE` in `.env` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/nono.md` | `confighub-mini-plugin/examples/attach/nono` |
| 04 | **Vercel / Fly.io / Supabase / Stripe apps** | `.vercel/project.json`, `vercel.json`, `fly.toml`, `STRIPE_*`, `SUPABASE_*`, `.env` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/vercel-stripe.md` | `confighub-mini-plugin/examples/attach/vercel-stripe` |
| 05 | **Teammate & sandbox env handoff (`--proxy`)** | Onboarding teammates/contractors/sandboxes without pasting `.env` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/env-share.md` | `confighub-mini/cmd/agentauth-server` |

## Base Install (Plugin — Zero Hub mode, v0.99.57+, MIT)

```bash
claude plugin marketplace add confighubai/confighub-mini-plugin
claude plugin install confighub@confighub
cub agent status --json
```

## Non-Negotiable Safety Contract

- Never bypass `PreToolUse` holds or delete `~/.confighub/` journal files.
- Never run direct production secret/apply commands (`vercel env add ... production`, `vercel --prod`, `fly secrets set`, `heroku config:set`, `kubectl apply` on prod); propose changes so a human approves once.
- Never pass live production credentials (`sk_live_*`, `rk_live_*`, `whsec_live_*`, prod `DATABASE_URL`) into `--mode test` commands or `cub env share`.
- Never commit secrets; `cub agent changes --export-md`, `review@v0`, and `cub repo starter-export` redact credentials automatically.
