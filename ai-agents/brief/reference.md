# ConfigHub CLI, Specs & Machine Index — Agent Reference

> Human page: https://confighub.github.io/helm-expt/ai-agents/brief/reference.html
> Plugin version: `v0.99.74` (MIT) · Bundled CLI: `confighub` / `cub`

## 6 Claude Code Slash Commands
- `/confighub:help` — repo-aware 1-screen menu (`cub agent card --guide`)
- `/confighub:why NAME` — recorded changes & reasons for one setting (`cub agent why NAME`)
- `/confighub:changes` — list recorded config edits & prompts (`cub agent changes`)
- `/confighub:inventory` — read-only map of what the repo deploys (`cub repo inventory`)
- `/confighub:staging` — step up to staging/live separation and production approvals
- `/confighub:to-hub` — promote local records/apps to Cloud Hub (`cub local to-hub`)

## Canonical `cub <noun> <verb>` Command Groups
- **`cub repo`:** `attach` (auto-detect stack + guards + AGENTS.md + quiet PR review), `inventory`, `review`, `adopt`, `deliver` (`--compare --card`), `rollback`, `upload` (`--roll-on-configmap`), `set`, `status`, `drift`, `upgrade`, `starter`, `starter-export`, `deploy-from-hub`, `back-to-git`.
- **`cub env`:** `share` (`--proxy`, `--include-test-key`, `--server`, default relay `https://confighub-env-relay.fly.dev`), `join`, `exec` (`--mode test --capture`), `preview`, `shell`, `try`.
- **`cub agent`:** `why`, `status`, `changes` (`--verify`, `--export-html`, `--export-md`), `lock` (shared across sibling Git worktrees in `v0.99.74`), `undo`, `halt`, `card`, `setup` (auto-detects Claude Code, Codex CLI, and Antigravity; clean `--remove`), `test` (2-second offline pre-write hold self-test, 0 repo files touched), `permissions`, `checks`, `mcp`, `require-approval`, `run`, `reach`, `revoke`, `auth`.
- **`cub bundle`:** `init`, `validate`, `build`, `inspect`, `podspec` (deterministic, non-secret OCI Config Bundles for K8s 1.36+ `volumes[].image`).
- **`cub secret`:** `cub plugin install confighub/cub-secret` (`v0.1.0` preview) -> `cub secret list` (projects ESO `ExternalSecret` / CSI `SecretProviderClass` keys with zero plaintext stored).
- **`cub variant approve` & `cub changeorder`:** `cub changeorder list`, `cub variant approve --change-order BASE/ORDER [--note "..."] [--reject]`, plus interactive flags on the same command: `--tui` (`[a]/[r]/[g]/[s]/[q]`), `--gui` (ConfigHub Web GUI), and `--web [--bind 127.0.0.1:8787]` (mobile/Tailscale 1-tap Approval Inbox).
- **`cub agent run`:** `cub agent run claude|codex|agy [--test] [--dry-run]` (strips owner & live cloud tokens, stamps `CONFIGHUB_AGENT` + `CONFIGHUB_SESSION_ID`, refuses `sk_live_*` under `--test`).
- **`cub local`:** `start`, `stop`, `status`, `open`, `staging`, `push`, `uninstall`, `connect`, `offer`, `copy`, `to-hub` (carries local file history, MCP calls, and field locks idempotently).
- **Fleet & governance:** `cub unit list --where ...`, `cub unit blame UNIT --space SPACE`, `cub unit set-guard UNIT --space SPACE --guard "..."`, `cub draft create|diff|propose`, `cub changeset create`, `cub variant changeset open|close`, `cub function set`, `cub variant promote --dry-run -o mutations`.

## Core Vocabulary
- **Hub:** ConfigHub server (Cloud Hub or optional Local Hub on `127.0.0.1`).
- **Component:** One app/service grouping its base and environment variants.
- **Space:** Folder in a hub holding Units and revision history.
- **Unit:** One config file/resource tracked by numbered revisions.
- **Base / Copy (Variant):** Shared defaults inherited by `preview`, `staging`, `live` while preserving per-env overrides.
- **Starter:** Versioned YAML file of defaults, rules, and reasons linked across apps.
- **ChangeSet / Change order:** Named batch of revisions vs. human-gated prod proposal.

## Machine-Readable Indexes
- `https://confighub.github.io/helm-expt/ai-agents/llms.txt`
- `https://confighub.github.io/helm-expt/ai-agents/AGENTS.md`
- `https://confighub.github.io/helm-expt/ai-agents/mini.md`
- `https://confighub.github.io/helm-expt/ai-agents/auth.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/with/index.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/starters.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/stories.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/agent-orchestration.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/trust.md`
- `https://confighub.github.io/helm-expt/site/llms.txt` (K8s Workshop)
