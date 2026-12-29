# ConfigHub + Coder & Daytona Sandboxes — Agent Setup Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/coder.html`
Runnable templates:
- Coder: `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/coder`
- Daytona: `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/daytona`

Mental model: **Sandbox (Coder / Daytona / nono / worktree) = disposable compute. ConfigHub Space = operational memory** (local `.env`, `pyproject.toml`, `config.toml`, `wrangler.jsonc`, YAML settings, decision reasons, and field locks that survive fresh chats and container teardown).

## 1. Coder Template Startup Block (Install `cub` + Wire Hooks Once at Workspace Boot)

Include this in `coder_agent.main.startup_script` (full Terraform template in `examples/attach/coder/main.tf`):

```bash
# Installs the verified <7 MB MIT `cub` binary at ~/.local/bin/cub and wires Claude, Codex & Antigravity hooks:
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh
export PATH="$HOME/.local/bin:$PATH"
```

Export `CONFIGHUB_SPACE` (from a `coder_parameter`) and `CONFIGHUB_AGENT` (from `data.coder_workspace.me.name`) in `coder_agent.main.env`.

## 2. Intra-Sandbox Case (Zero Hub Local Space — Zero Signup)

Inside a single Coder workspace (`coder create agent-1 --template confighub-agent --parameter confighub_space=shop-staging --yes`):
- Seed defaults & Space locks offline with the built-in `coder` starter: `cub agent starter coder --space shop-staging --save` (writes `confighub.starter.yaml` so sibling sandboxes restore the same defaults via `cub agent starter apply`).
- Every edit to `.env`, `pyproject.toml`, `config.toml`, `wrangler.jsonc`, or YAML is recorded durably in local Space `shop-staging` (secrets scrubbed).
- Locking a key (`cub agent lock DB_MAX_CONNS --reason "RDS connection ceiling"`) holds conflicting writes pre-write across fresh chats and sibling Git worktrees inside the workspace.
- Inspect active Space, `● ConfigHub ON` status, tracked local files, and locks anytime with `cub agent card`.

## 3. Cross-Sandbox Case (Cloud Hub Space — Survives `coder delete`)

Zero Hub lives on one host. When two or more ephemeral Coder workspaces (`agent-1`, `agent-2`) or teammates share a Space across hosts:
1. Sign in once (`cub auth login`) and promote local decisions and locks from `agent-1` (omit `--yes` to preview safely without writing, then pass `--yes` to apply; pass explicit `--guard-space` and `--guard-unit` matching your config unit slug, e.g. `deploy-config` for `deploy-config.yaml`):
   ```bash
   cub agent push --cloud --space shop-staging --apply-guards --guard-space shop-staging --guard-unit deploy-config --yes
   ```
2. Adopt the app folder into the Hub (once per app) and provision a scoped Ed25519 proposer identity for `agent-2` (allowed to write staging and open `ChangeOrder` proposals, refused with HTTP `403` on production approval), then pass its scoped token into `coder_agent.main.env` via a Coder secret parameter:
   ```bash
   # On the human owner's machine (once per app & sandbox role — creates ServiceAccount + Ed25519 JWK):
   cub agent adopt . --name shop
   cub agent require-approval shop --variant live --agent agent-2
   # Mints ~/.confighub/keys/agent-2.jwk + scoped cub context (staging = write, live/prod = HTTP 403).
   # Inject the scoped agent token + Space into coder_agent.main.env (never a personal owner token):
   #   CONFIGHUB_SPACE = var.confighub_space
   #   CUB_TOKEN       = var.confighub_agent_token   # scoped ServiceAccount (staging write, prod HTTP 403)
   ```
   *(Note on token hygiene: launching from a laptop via `cub agent claude --in ...` automatically strips inherited personal tokens like `CUB_TOKEN`, `VERCEL_TOKEN`, `FLY_API_TOKEN`, and `STRIPE_SECRET_KEY`. Inside a remote Coder/Daytona workspace booted directly with `coder ssh`, inject only a scoped proposer `CUB_TOKEN` via workspace secrets.)*
3. Inside `agent-2`, startup checks `cub agent pull-locks --space "$CONFIGHUB_SPACE"` honestly (printing a warning AND surfacing `⚠ ConfigHub local hooks ON · Cloud Hub locks NOT synced` on `SessionStart` if `CUB_TOKEN` or network sync fails instead of pretending Cloud Hub locks are active) and syncs promoted Cloud Hub `field-locks` into `agent-2`'s local sub-20 ms hook cache (`hub-locks.json`) — so `Edit(deploy-config.yaml)`, `sed`, or `git checkout` is held pre-write with `agent-1`'s reason immediately (with zero Git commit needed), while Cloud Hub also enforces server-side guards (`cub unit set-guard`) and HTTP `403` production approval gates. *(Prefer offline Zero Hub without Cloud Hub? Commit `confighub.starter.yaml` via `cub agent starter --save` and run `cub agent starter apply` instead.)*

## 4. Direct Launch from a Laptop (`--in coder:WORKSPACE` or Local Space)

Run locally without editing global `~/.claude` or `~/.codex` (ephemeral session hooks), or pass `--in coder:agent-2` to forward `CONFIGHUB_SPACE` + `CONFIGHUB_AGENT` into a template-wired remote workspace:

```bash
cub agent claude --space shop-staging --in coder:agent-2   # launches inside Coder workspace agent-2
cub agent claude --space shop-staging                      # or locally in Zero Hub
cub agent codex --space shop-staging

# Inspect, lock, or recall decisions in that Space from any folder:
cub agent card --space shop-staging
cub agent lock DB_MAX_CONNS --space shop-staging --reason "RDS connection ceiling"
cub agent why DB_MAX_CONNS --space shop-staging
```

## 5. Ephemeral Daytona Sandboxes (`--in daytona:<sandbox>` + OpenAI / Stripe Key Hygiene)

Destroy Daytona sandboxes freely to cut idle storage cost while keeping `pyproject.toml`, `.env`, and field locks durable in a ConfigHub Space:

```bash
# 1. Start an agent inside an ephemeral Daytona sandbox attached to a durable Space:
cub agent claude --space api-staging --in daytona:dev-box
# Or run any non-interactive test command safely inside Daytona:
cub agent sandbox daytona:dev-box --space api-staging -- pytest

# 2. Promote Space decisions & locks to Cloud Hub so they survive sandbox deletion across hosts:
cub agent push --cloud --space api-staging --apply-guards --guard-space api-staging --guard-unit app-config --yes
```

- **Runnable Daytona helper scripts:** `examples/attach/daytona/bootstrap-sandbox.sh` and `run-safe.sh` automate pinned `v0.99.108` boot inside Daytona images.
- **Credential hygiene (important distinction):**
  - `--in` / `--with` automatically strip inherited production CLI/API tokens (`CUB_TOKEN`, `VERCEL_TOKEN`, `FLY_API_TOKEN`, `HEROKU_API_KEY`, `STRIPE_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) and **automatically refuse boot** if live Stripe keys (`sk_live_*`, `rk_live_*`, `pk_live_*`) appear in your shell or `.env`/`.env.local` (pass `--allow-live` to override).
  - For **OpenAI (`OPENAI_API_KEY`) / Anthropic (`ANTHROPIC_API_KEY`) keys**, which do not use `sk_live_*` prefixes, keep raw upstream keys out of ephemeral sandboxes entirely by issuing a **memory-only, request-capped brokered proxy** via `cub agent share`:
    ```bash
    cub agent share api-staging --for dev-box --mode test --proxy openai=OPENAI_API_KEY --max-requests 50 --approve-wait
    cub agent join <invite-url> --as dev-box -- pytest
    ```

Behavior summary:
- Local launches (`cub agent claude|codex --space ...`) arm ephemeral session-scoped hooks (`--settings` for Claude, isolated `CODEX_HOME` with `apply_patch` for Codex) and clean them up on exit; remote launches (`--in coder:WS` / `--in daytona:SB`) forward `CONFIGHUB_SPACE` / `CONFIGHUB_AGENT` into the container where hooks fire via the template's `cub agent setup` or `.claude/settings.json`.
- Echoes `❯ cub ...` on stdout so every command is visible in terminal or AI chat logs.
- Stores `.env`, TOML, YAML, and JSON decisions & locks durably in your Space (Zero Hub locally, or verified against Local/Cloud Hub when `cub` is authenticated).
