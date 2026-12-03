# ConfigHub for Coding Agents: Setup & Ongoing Session Guide

> Free, open-source (MIT) plugin and on-ramp to **ConfigHub** for Claude Code, Codex CLI, and coding-agent workflows: tracked config reasons across chats, isolated previews, and human-approved production rollouts.

## Trust, License & Footprint
- **License & pricing boundary:** Free & open source (MIT) plugin and local hub (`cub mini`); hosted team hubs on `confighub.com` are a separate commercial product (or self-host free with Helm in your VPC).
- **One ConfigHub, three places the hub can run (like a database):** Start locally when SaaS or an in-house server is not available or approved yet; move to `confighub.com` or self-hosted Helm anytime using the exact same `cub` commands and Units.
- **Footprint:** Plugin alone runs only on this laptop with no background servers, no account, and no outbound network calls (`16–25 ms` median per hook, fail-closed `SHA256SUMS` check). Optional local hub (`cub mini`) is two localhost-only processes (`~50 MB` download, works offline, no Docker).
- **Storage:** Local history lives in `~/.confighub/agent-changes` on this machine.
- **Hard rule for agents:** Never install plugins, binaries, or hooks silently. Always show the 4-line Consent Card below and wait for explicit human confirmation (`y/n`), or open a 1-file Setup PR for the human owner to merge.

---

## Step 1: Inspect the Environment First (Idempotent)

Before proposing any install, check what is already present and detect the repo stack:

1. Check existing tools and setup:
   - `command -v confighub || command -v cub`
   - `claude plugin marketplace list` (if Claude Code is installed)
   - `ls -la ~/.confighub .claude/settings.json AGENTS.md 2>/dev/null`
2. Detect repo config and deploy surfaces:
   - `.env*`, `app-config.json`, `config/*.yaml`, `/etc/<app>/<app>.yaml`
   - `vercel.json`, `fly.toml`, `Procfile`
   - `k8s/`, `Chart.yaml`, `argocd/`, `flux/`
   - `Dockerfile`, `docker-compose.yml`, `.devcontainer/`
3. **Fit rubric (recommend the smallest tier that solves the problem):**
   - Plain `.env`/JSON/YAML repo or PaaS host (Vercel, Fly, Heroku): start with the **plugin alone** (zero repo layout changes, zero server). Add a hub only when isolated previews, staging/prod separation, or server-side approvals are needed.
   - Helm charts + Argo CD, Flux, or Sveltos: start with read-only **Inventory** (`docs/inventory.html`, no 12-chart cap) + **GitHub PR review Action** (`docs/review-readme.html`).
4. If ConfigHub is already installed and configured for this repo, skip to Step 6 (Verification).

---

## Step 2: Show the 4-Line Consent Card and Ask

Present this summary to the human and wait for `y/n` approval (or offer a PR):

```text
ConfigHub plugin setup summary:
- Installs: confighub@confighub (MIT open-source plugin, SHA256SUMS fail-closed, runs only on this laptop)
- Local state: ~/.confighub/agent-changes (no background servers, no account, zero outbound network calls)
- Repo changes: optional .claude/settings.json + 5-line AGENTS.md rule (zero app code changes)
- Uninstall: remove .claude/settings.json entry (or run `claude plugin uninstall confighub@confighub`) and `rm -rf ~/.confighub/agent-changes`
Proceed? [y/n]
```

---

## Step 3: Install via the Matching Harness Path (After Consent)

### Claude Code (solo developer)
First run `claude plugin marketplace list` to confirm `confighub` does not already point to `confighub/confighub-skills` (if it does, stop and ask the user before proceeding). Then ask the user to run:

```sh
claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install confighub@confighub
```

Add `--scope project` to limit installation to this repository. Set `CUB_MINI_EARLIER_SESSIONS=lazy` for on-demand transcript lookup instead of 30-day backfill.

### Claude Code (team or PR-based handoff)
Open a branch/PR adding `.claude/settings.json` (omit `"env"` for solo defaults):

```json
{
  "extraKnownMarketplaces": {
    "confighub": {
      "source": { "source": "github", "repo": "confighubai/confighub-mini-plugin" }
    }
  },
  "enabledPlugins": {
    "confighub@confighub": true
  },
  "env": {
    "CUB_MINI_MODE": "team"
  }
}
```

Paste the 4-line Consent Card into the PR description. Merging the PR is the human owner's approval. (If Claude Code shows enabled-but-not-installed on first open, the teammate runs `claude plugin install confighub@confighub --scope project` once.)

### Codex CLI
Review the manual clone, checksum, and removal steps at `https://confighub.github.io/helm-expt/ai-agents/docs/codex.html#set-it-up`, then run with user consent:

```sh
[ -d "$HOME/confighub-mini-plugin" ] || git clone --depth 1 --branch v0 https://github.com/confighubai/confighub-mini-plugin "$HOME/confighub-mini-plugin"
"$HOME/confighub-mini-plugin/plugins/confighub/bin/confighub" mini codex-setup
```

### Cursor, Antigravity, Windsurf & Other Agent Harnesses
Append the 5-line `AGENTS.md` rule in Step 4 and optionally generate a stack-specific recipe using `https://confighub.github.io/helm-expt/ai-agents/recipes/template.md`.

---

## Step 4: Ongoing Session Persistence (`AGENTS.md`)

Ask the user whether to append this 5-line rule to `AGENTS.md` (or `CLAUDE.md`) so fresh chats inherit it automatically:

```markdown
## Config changes (ConfigHub)
Before editing `.env*`, `app-config.json`, `k8s/`, `helm/`, `vercel.json`, `fly.toml`, or service config files:
1. Check prior intent (`/confighub:why <key>` or `confighub mini changes --mode envelope`) before modifying or reverting any setting.
2. Record a plain-English reason (`--change-desc`) for every config edit so later chats see why it changed.
3. Never write directly to production or self-approve a release; propose a change order for human `cub mini approve`.
```

---

## Step 5: Person-Only Steps & Provisional Contracts

- **Person-only steps (hand the exact command to the human):** `claude plugin install`, `cub mini approve BASE/ORDER`, `cub mini deliver`, `cub mini require-approval`, `xattr -dr com.apple.quarantine .`, and Claude slash commands (`/confighub:staging`).
- **Provisional features (do not auto-run against `confighub.com`):** `--upload-diff`, hosted `agent-auth`, and hosted `env share` / `env join` are preview contracts not yet live on `confighub.com` (`agent-auth` and `env share` / `env join` work today against a self-hosted `agentauth-server` relay; see `auth.md`).

---

## Step 6: Verify in 60 Seconds

1. Confirm the plugin launcher responds cleanly (`bin/confighub mini card`).
2. Test a safe uncommitted edit in `app-config.json` (`{"cache": false}` → `true` for Saturday's sale), then open a fresh chat and ask `"Why is the cache on?"`.
3. Explore more:
   - Full web router for agents: `https://confighub.github.io/helm-expt/ai-agents/llms.txt`
   - 6-slide Agentic Ops visual story: `https://confighub.github.io/helm-expt/ai-agents/agentic-ops.html`
   - Immutable OCI Config Bundles (Story 31): `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-31-oci-config-bundles.html`
   - Stack recipe template: `https://confighub.github.io/helm-expt/ai-agents/recipes/template.md`
   - Pull-only cross-environment sync (`auth.md`): `https://confighub.github.io/helm-expt/ai-agents/auth.md`
   - 17 starters & runtime guides: `https://confighub.github.io/helm-expt/ai-agents/starters.html`
   - Security & privacy review: `https://confighub.github.io/helm-expt/ai-agents/docs/security.html`
