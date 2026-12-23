# ConfigHub + Coder Workspaces — Agent Setup Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/coder.html`
Runnable template: `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/coder`
Mental model: **Sandbox (Coder / Daytona / nono / worktree) = disposable compute. ConfigHub Space = durable context** (local `.env`, `pyproject.toml`, `config.toml`, `wrangler.jsonc`, YAML settings, decision reasons, and field locks that survive fresh chats and container teardown).

## 1. Template Startup Block (Install + Wire Hooks Once at Workspace Boot)

Include this in `coder_agent.main.startup_script` (full Terraform template in `examples/attach/coder/main.tf`):

```bash
VERSION="v0.99.84"
ARCH="$(uname -m)"
case "$ARCH" in x86_64|amd64) ARCH="amd64" ;; aarch64|arm64) ARCH="arm64" ;; esac
ASSET="confighub-linux-${ARCH}.gz"
BASE="https://github.com/confighubai/confighub-mini-plugin/releases/download/${VERSION}"
mkdir -p "$HOME/.local/bin"
TMP="$(mktemp -d)" && trap 'rm -rf "$TMP"' EXIT
curl -fsSL "${BASE}/SHA256SUMS" -o "${TMP}/SHA256SUMS"
curl -fsSL "${BASE}/${ASSET}" -o "${TMP}/${ASSET}"
(cd "$TMP" && grep " ${ASSET}\$" SHA256SUMS | sha256sum -c -)
gzip -dc "${TMP}/${ASSET}" > "$HOME/.local/bin/confighub"
chmod +x "$HOME/.local/bin/confighub"
export PATH="$HOME/.local/bin:$PATH"

# Wire Claude Code, Codex CLI, and Antigravity hooks + run the 2-second offline hold test:
confighub agent setup --client all
```

Export `CONFIGHUB_SPACE` (from a `coder_parameter`) and `CONFIGHUB_AGENT` (from `data.coder_workspace.me.name`) in `coder_agent.main.env`.

## 2. Intra-Sandbox Case (Zero Hub Local Space — Zero Signup)

Inside a single Coder workspace (`coder create agent-1 --template confighub-agent --parameter confighub_space=shop-staging --yes`):
- Every edit to `.env`, `pyproject.toml`, `config.toml`, `wrangler.jsonc`, or YAML is recorded durably in local Space `shop-staging` (secrets scrubbed).
- Locking a key (`confighub agent lock DB_MAX_CONNS --reason "RDS connection ceiling"`) holds conflicting writes pre-write across fresh chats and sibling Git worktrees inside the workspace.
- Inspect active Space, tracked local files, and locks anytime with `confighub agent card`.

## 3. Cross-Sandbox Case (Cloud Hub Space — Survives `coder delete`)

When two or more ephemeral Coder workspaces (`agent-1`, `agent-2`) or teammates share a Space:
1. Promote local decisions and locks once from `agent-1`:
   ```bash
   cub agent push --cloud --space shop-staging --apply-guards --guard-space shop-staging --guard-unit deploy-config --yes
   ```
2. Spin up `agent-2` bound to `confighub_space=shop-staging` (with its own scoped Ed25519 proposer identity — edit staging, HTTP 403 on prod).
3. Inside `agent-2`, developers simply run `claude` or `codex`: locked fields are held pre-write with `agent-1`'s reason so `agent-2` adapts autonomously without breaking the database or waiting on a human.

## 4. Direct Launch from a Laptop (`--in coder:WORKSPACE` or Local Space)

Run the exact same Space-scoped flow from your laptop terminal without editing global `~/.claude` or `~/.codex`:

```bash
cub agent claude --space shop-staging --in coder:agent-2   # launches inside Coder workspace agent-2
cub agent claude --space shop-staging                      # or locally in Zero Hub
cub agent codex --space shop-staging

# Inspect, lock, or recall decisions in that Space from any folder:
cub agent card --space shop-staging
cub agent lock DB_MAX_CONNS --space shop-staging --reason "RDS connection ceiling"
cub agent why DB_MAX_CONNS --space shop-staging
```

Behavior:
- Arms ephemeral session-scoped hooks (`--settings` for Claude, isolated `CODEX_HOME` for Codex) and cleans them up on exit.
- Strips owner/prod tokens (`CUB_CONFIG`, `CUB_CONTEXT`, `CUB_TOKEN`, `VERCEL_TOKEN`, `FLY_API_TOKEN`, `HEROKU_API_KEY`) and refuses live keys (`sk_live_*`, `rk_live_*`, `pk_live_*`) under `--test`.
- Stores `.env`, TOML, YAML, and JSON decisions & locks durably in Space `shop-staging` (Zero Hub locally, or verified against Local/Cloud Hub when `cub` is authenticated).
