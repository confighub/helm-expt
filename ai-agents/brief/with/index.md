# ConfigHub Walkthroughs — Agent Master Index

Machine-readable setup runbooks for AI coding agents (Claude Code, Codex CLI, Google Antigravity).
Every runbook is paired with a clean human walkthrough page (`.html`) and 15-second demo clip at the same path.

## One Product, One Flow — Sandbox = Compute, Space = Operational Memory

- **Always-on (default — Claude Code/Desktop, Codex CLI/Desktop, Antigravity):** `curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh` (or `cub plugin install confighubai/confighub-mini-plugin && cub agent setup` for existing `cub` users), then work normally — signals `● ConfigHub ON` and echoes `❯ cub ...` on stdout.
- **This-session-only Space (zero edits to `~/.claude` or `~/.codex`):** `cub agent claude --space <SPACE> --test` — scopes ephemeral session hooks and makes local `.env`, `pyproject.toml`, `config.toml`, `wrangler.jsonc`, and `AppConfig/YAML` decisions/locks durable in `<SPACE>` (Zero Hub offline, or promoted directly via `cub agent push --cloud --space <SPACE>`).
- **Sandboxes (`nono`, Coder, Daytona, Codespaces / DevPod):** pair OS/container isolation with a ConfigHub Space (`brief/with/nono.md`, `brief/with/coder.md`, `examples/attach/daytona`, or `examples/attach/devcontainer`) so decisions survive teardown and coordinate across containers.

## Available Runbooks (9)

| # | Journey Stage | Stack / Environment | Detect Signals in Repo / Shell | Agent Runbook URL | Runnable Example |
|---|---|---|---|---|---|
| 00 | Flagship (5 min) | **App · Access · Deploy (Vercel + Supabase/Stripe & Fly + Postgres)** | Any web/internal app wanting `cub agent preview`, `cub agent preview --try`, `--proxy` read-only staging data, and `cub agent push` team upgrade | `https://confighub.github.io/helm-expt/ai-agents/brief/with/app-access-deploy.md` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/app-access-deploy.html` |
| 01 | Day 1 (Web App) | **Vercel / Fly.io / Supabase / Stripe apps** | `.vercel/project.json`, `vercel.json`, `fly.toml`, `STRIPE_*`, `SUPABASE_*`, `.env` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/vercel-stripe.md` | `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/vercel-stripe` |
| 02 | Day 1 (Solo Dev) | **Rex terminal (OSC 7501)** | `$TERM_PROGRAM=rex`, `~/.config/rex/init.lua`, multi-pane agent runs | `https://confighub.github.io/helm-expt/ai-agents/brief/with/rex.md` | `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/rex` |
| 03 | Week 1 (Team) | **Multi-Agent (Claude + Codex + Antigravity)** | Multiple harnesses, separate git worktrees, CI sandboxes, Cloud Hub | `https://confighub.github.io/helm-expt/ai-agents/brief/with/multi-agent.md` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/multi-agent.html` |
| 04 | Day 1 (Sandbox) | **nono OS sandbox** | `nono` binary on PATH, `NONO_SANDBOX_MODE` in `.env` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/nono.md` | `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/nono` |
| 05 | Week 1 (Handoff) | **Teammate & sandbox env handoff (`--proxy`)** | Onboarding teammates/contractors/sandboxes without pasting `.env` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/env-share.md` | `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-29-share-working-env.html` |
| 06 | Month 1 → Q1 (Fleet) | **Helm CVEs, 50-Cluster Rightsizing & AI Ops Factory** | Kubernetes manifests, Helm charts, Argo CD / Flux, multi-cluster Spaces | `https://confighub.github.io/helm-expt/ai-agents/brief/with/helm-fleet.md` | `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/starter-argocd-ai.html` |
| 07 | Preview Blueprint | **Cloud Managed Agents (Anthropic WAG / OIDC → ServiceAccount)** | Cloud coding-agent runners, OIDC/SPIFFE, zero static prod creds | `https://confighub.github.io/helm-expt/ai-agents/brief/with/managed-agents.md` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/managed-agents.html` |
| 08 | Day 1 → Team (Sandbox) | **Coder workspaces (intra- & cross-sandbox durable Space)** | `coder` CLI, `main.tf` Coder template, `CONFIGHUB_SPACE` | `https://confighub.github.io/helm-expt/ai-agents/brief/with/coder.md` | `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/coder` |

## Base Install & Auto-Attach (Plugin — Zero Hub mode, v0.99.103, MIT)

> **Agents — read-only first:** Follow `mini.md` Step 0 (inspect filenames only, never read `.env*`/secrets) and show the Step 1 Consent Card before asking the human to install. Inside Claude Code / Codex / Antigravity, `/cub:why`, `/cub:changes`, `/cub:inventory`, and `/cub:staging` work alongside `cub agent ...` right after `install.sh` (progressive download fetches full `cub` / `cub server` only when you run a Hub command).

```bash
# One-command <7 MB MIT install (recommended for new users)
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh
export PATH="$HOME/.local/bin:$PATH"

# Existing cub v0.11+ users (one command — adds cub agent + cub bundle)
cub plugin install confighubai/confighub-mini-plugin && cub agent setup

# Or Claude Code / Desktop marketplace (native /cub:* commands)
claude plugin marketplace add confighubai/confighub-mini-plugin
claude plugin install cub@confighub

# Auto-detect repo stack (read-only by default; add --write-pr-review --write-agents --write-starter to scaffold)
cub repo attach --json
cub agent status --json
```

## Non-Negotiable Safety Contract

- Never bypass `PreToolUse` holds or delete `~/.confighub/` journal files.
- Never run direct production secret/apply commands (`vercel env add ... production`, `vercel --prod`, `fly secrets set`, `heroku config:set`, `kubectl apply` on prod); propose changes so a human approves once.
- Never pass live production credentials (`sk_live_*`, `rk_live_*`, `whsec_live_*`, prod `DATABASE_URL`) into `--mode test` commands or `cub agent share`.
- Never commit secrets; `cub agent changes --export-md diff.md`, `review@v0`, and `cub agent starter --save` redact credentials automatically.
