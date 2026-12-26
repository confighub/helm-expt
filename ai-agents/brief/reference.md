# ConfigHub CLI, Zero Hub & Local Hub Capability Atlas — Agent Reference

> Human page: https://confighub.github.io/helm-expt/ai-agents/brief/reference.html
> Plugin version: `v0.99.102` (MIT, ~7 MB/platform) · One-command install: `curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh` · Canonical CLI: `cub`
>
> **For AI agents:** This is the complete, verified Zero Hub + Local Hub + Cloud Hub command reference. Every flag below is verified against `v0.99.102`.

---

## 9 Slash Commands (`cub@confighub` — installed by `install.sh` or `cub agent setup`)
- `/cub:help` — repo-aware 1-screen capability menu (`cub agent card --guide`)
- `/cub:story [SLUG|1..36|starter] [--from-repo .]` — play any interactive ConfigHub story live in an isolated `/tmp` Space (synthetic sample by default, or secret-free rehearsal copy of your own repo with `--from-repo .`)
- `/cub:card` — live `● ConfigHub ON · Space: <name>` / `○ OFF` / `⛔ HALTED` status, tracked settings, and active locks (`cub agent card`)
- `/cub:lock KEY --reason "..."` — lock a setting key name against agent overwrites (`cub agent lock`)
- `/cub:why NAME` — recorded changes & reasons for one setting (`cub agent why NAME`)
- `/cub:changes` — list recorded config edits & prompts (`cub agent changes --summary --card`)
- `/cub:inventory` — strictly offline, zero-cluster-call map of Kustomize overlays, Helm releases, and Argo CD / Flux apps (`cub agent inventory`)
- `/cub:staging` — attach staging/live separation and production approvals (Cloud Hub or optional Apple Silicon Local Hub)
- `/cub:to-hub` — promote local Space operational memory, `AppConfig/*`, and field locks to Cloud Hub or Local Hub (`cub agent push`)

---

## Part A · Zero Hub Capabilities (100% Offline · MIT · No Server · No Account)

Operational memory lives locally outside Git at `~/.confighub/agent-changes/` (shared across sibling Git worktrees via `--git-common-dir`, covering git-ignored `.env` and uncommitted edits with zero repo clutter).

| Capability | Exact Command & Verified Flags | What It Does |
| --- | --- | --- |
| **Launch agents in a Space / sandbox** | `cub agent claude\|codex\|agy [--space SPACE] [--in nono\|coder:WS\|daytona:SB] [--with STACK] [--story SLUG] [--from-repo .] [--test] [--dry-run]` | Auto-binds a durable Space, arms ephemeral session hooks (zero edits to `~/.claude` or `~/.codex`), strips prod CLI tokens (`VERCEL_TOKEN`, `FLY_API_TOKEN`, `HEROKU_API_KEY`, `CUB_TOKEN`), and refuses `sk_live_*`/`rk_live_*`/`pk_live_*` pre-boot (`--allow-live` overrides). |
| **Attach stack bindings** | `cub agent connect [STACK...]` (e.g. `vercel stripe fly cloudflare supabase openai argocd flux`) | Saves connected stack metadata into this Space's operational memory. |
| **19 built-in & repo starters** | `cub agent starter [list\|inspect <NAME>\|<NAME> --dry-run\|--save\|apply]` | Applies 19 secret-free starters (defaults + Space locks + stack). `--save` exports a reusable 1-file `confighub.starter.yaml` (no secrets); `apply` restores it automatically on any clone or sandbox. |
| **Play any story live (60s, never touches real repo)** | `cub agent story [list\|--all\|3-agents\|cold-handoff\|rds-lock\|prod-hold\|share-env\|sandbox\|approval-gate\|gitops-fleet\|app-config\|1..36] [--from-repo .] [--with STACK] [--in SANDBOX] [--cli\|--setup-only\|--dry-run]` | Runs on a synthetic `/tmp` sample repo by default, or add `--from-repo .` to rehearse on a **secret-free `/tmp` copy of your own repo** (`.env*` and credentials strictly excluded & inline tokens redacted). `cold-handoff` runs the AI Operations Factory proof (kill agent mid-upgrade + mutate prod + invalidated approval + Outer Loop) offline. |
| **Run any command in a safe sandbox** | `cub agent sandbox nono\|daytona:SB\|coder:WS [--with STACK] -- CMD` | Runs arbitrary commands inside OS/cloud sandboxes with live-key refusal and Space lock preservation across teardown. |
| **Recall *why* + compare against Vercel prod** | `cub agent why KEY [--space SPACE] [--card] [--vercel production\|preview\|development]` | Explains every recorded change and prompt behind `KEY`. With `--vercel production` (requires signed-in `vercel` CLI), compares local `.env`/config directly against the linked Vercel project's live setting. |
| **Field locks (pre-write ~6–19 ms holds)** | `cub agent lock KEY --reason "WHY" [--space SPACE] [--list]` · `cub agent unlock KEY` | Freezes a **setting key name** (rejects `KEY=VAL` and filenames like `.env`) across Claude Code, Codex CLI (`apply_patch`), and Antigravity. |
| **History, PR diff cards & signed-record verification** | `cub agent changes [--summary] [--card] [--all] [--export-md [diff.md]] [--export-html diff.html] [--no-footer] [--verify] [--signing-key] [--usage [--json]] [--mode text\|envelope\|k8s-annotations]` | Inspects operational memory, exports compact redacted PR Markdown tables (latest session by default, bare `--export-md` prints stdout, never leaks local laptop paths), **cryptographically verifies signed records (`--verify`)**, prints the PEM public signing key (`--signing-key`), or reports token usage (`--usage`). |
| **Config-only undo** | `cub agent undo [TARGET] [--dry-run]` | Reverts recorded config edits without touching source code or `git reset`. |
| **Status card & live scope badge** | `cub agent card [--guide] [--space SPACE]` · `cub agent status [--json]` | Shows `● ConfigHub ON · Space: <name> (local durable \| Local Hub \| Cloud Hub)` · `○ OFF` · `⛔ HALTED`, active locks, and repo-aware guide (`--guide`). |
| **Global emergency halt & resume** | `cub agent halt [--agent NAME]` · `cub agent resume` | Immediately stops **every** active Claude Code, Codex, and Antigravity session at its next tool call (`~/.confighub/halt` PreToolUse gate); `resume` clears the halt cleanly. |
| **Audit & narrow Claude Code allowlists** | `cub agent permissions [--read] [--apply] [--yes] [--undo]` | Inspects wide allowlists in `.claude/settings.local.json` against actual session usage (`--read`), previews a narrower rule set (`--apply`), applies it safely with backup (`--apply --yes`), or restores (`--undo`). |
| **Watch / throttle mutating MCP tool calls** | `cub agent checks [off\|log\|warn\|repeats\|ask]` | Controls PreToolUse watching on third-party MCP servers: `repeats` holds repeated mutating MCP calls; `ask` pauses for confirmation on every mutating MCP call. |
| **Read-only local stdio MCP server (Cursor/Windsurf)** | `cub agent mcp` | Zero-server, strictly read-only local stdio MCP server exposing 5 tools (`repo_fit_check`, `config_why`, `config_changes`, `preview_status`, `available_connections`) with zero disk writes and zero secret reads. Cursor/Windsurf JSON: `{"mcpServers":{"confighub":{"command":"cub","args":["agent","mcp"]}}}`. |
| **Memory-only teammate/sandbox env sharing** | `cub agent share APP --for NAME --mode test --proxy PROVIDER=ENV_VAR [--max-requests 50] [--dry-run] [--no-wait]` → `cub agent join URL --as NAME -- CMD` | Shares non-secret staging settings + capped brokered test proxies or X25519-sealed test keys strictly in process memory — zero `.env` in Slack or on disk, stays online on TTY to approve joins (15m timeout), unwrapped copy-paste commands, blockable via `CUB_NO_RELAY=1`. |
| **Offline GitOps / Kubernetes repo map & drift** | `cub agent inventory [DIR]` (or `/cub:inventory`) · `cub agent drift` | `inventory` maps every Kustomize overlay, Helm release, Argo CD Application, Flux Kustomization, and env diff strictly offline (zero cluster or Hub calls); `drift` prints a read-only Kubernetes `managedFields` drift report. |
| **K8s 1.36+ OCI Config Bundles (preview)** | `cub bundle init\|validate\|build\|inspect\|podspec` | Validates structured YAML/JSON/TOML (blocking leaked secrets), packs deterministic digest-pinned OCI Image Layouts past etcd's 1 MiB `ConfigMap` cap, and emits PSS-hardened K8s 1.36+ `volumes[].image` PodSpecs. |
| **Install hooks, MDM team policy & 2s self-test** | `cub agent setup [--team] [--dry-run] [--remove]` · `cub agent test [--json]` | Wires smart symlinks (single binary on disk, zero 3× 16 MB copies) + `SKILL.md` + 9 `/cub:*` commands across detected clients (`--team` prints MDM policy exports; `--remove` uninstalls cleanly); `test` runs a 2s offline hold self-test touching 0 repo files. |

---

## Part B · Local Hub (Offline Mac `cub server local up`) & Cloud Hub (`cub auth login`)

**Local Hub** (`confighub/cub-server`, Apple Silicon Mac, `127.0.0.1`, zero SaaS/Docker, progressively installed on first use) is the offline solo evolution of Zero Hub; **Cloud Hub** (`hub.confighub.com` or self-hosted Helm) is the universal team/sandbox/enterprise Hub. Both share the exact same commands:

| Capability | Exact Command & Verified Flags | What It Does |
| --- | --- | --- |
| **Start / manage Local Hub** | `cub server local up` · `down` · `status` · `open` | Starts/stops the offline loopback Hub on Apple Silicon Macs (zero account, zero Docker). |
| **Promote Zero Hub Space to a Hub & pull cross-container locks** | `cub agent push [--space SPACE] [--cloud \| --local] [--apply-guards --guard-space S --guard-unit U] [--yes]` · `cub agent pull-locks [--space SPACE]` | Graduates local `.env`, `AppConfig/YAML`, TOML, JSONC, INI, K8s YAML, reasons, and field locks into Cloud Hub or Local Hub; `pull-locks` (and automatic `SessionStart` sync) caches promoted Cloud Hub locks locally into `hub-locks.json` so fresh Coder/Daytona containers enforce team locks offline in `<7 ms` via `CUB_TOKEN`. |
| **Isolated previews & Friday prod replay** | `cub agent preview [--set 'KEY=VAL' --change-desc "WHY"] [--staging \| --production] [--from-live Friday] [--try NAME] [--status \| --stop]` | Runs the app with staging, approved production, named try, or **historical production settings (`--from-live Friday`)** without modifying repo files. |
| **Scoped agent keys (propose, never self-approve)** | `cub agent require-approval APP --variant live --agent NAME` · `cub agent reach NAME` · `cub agent revoke NAME` | `require-approval` mints a scoped Ed25519 proposer key (writes staging freely, gets HTTP `403` on prod approval); `reach` inspects every right that key holds in the Hub; `revoke` terminates the key and active sessions immediately. |
| **Human ChangeOrder approvals (CLI / TUI / GUI / Web)** | `cub changeorder list` · `cub variant approve --change-order BASE/ORDER [--tui \| --gui \| --web [--bind 127.0.0.1:8787]] [--note "WHY"] [--reject]` | Lists pending production proposals and approves/rejects from terminal, interactive TUI, desktop GUI, or local web UI. |
| **Adopt, deliver 1:1 & roll back prod** | `cub agent adopt DIR [--pattern SRC]` · `cub agent deliver APP [--compare [--card]] [--staging] [--vercel\|--fly\|--heroku\|--unikraft TARGET]` · `cub agent rollback APP [--change-order BASE/ORDER] --reason "WHY" [--dry-run]` | Adopts existing repos into base/staging/live variants, delivers approved prod config 1:1 to Vercel/Fly/Heroku/Unikraft (`deliver`, with `--compare` drift check and cross-host migration), and rolls back approved changes (`rollback`). *(Legacy aliases: `cub repo adopt\|deliver\|rollback\|status\|upload\|set\|deploy-from-hub\|back-to-git`.)* |
| **Zero-install agent auth bootstrap** | `cub agent auth --server URL` | Registers an ephemeral Ed25519 agent identity against a Hub exposing `/auth.md`. |
| **Secret reference inventory (zero plaintext)** | `cub plugin install secret` → `cub secret list -o wide` | Projects ESO `ExternalSecret` / CSI `SecretProviderClass` references without storing secret values in ConfigHub Core. |
| **Fleet & Outer-Loop governance (Cloud / Enterprise)** | `cub unit list --where ...` · `cub unit set-guard` · `cub space update --patch --where "..." --refresh-triggers` · `cub draft create\|diff\|propose` · `cub changeset create` · `cub audit` | Org-wide queries, server-enforced field guards, verified Outer-Loop rule reach (`--refresh-triggers`), fleet `ChangeSet`s, and full audit trail. |

*Quiet backwards-compatibility aliases & GitOps cutover:* `cub repo` (`inventory`, `drift`, `adopt`, `deliver`, `rollback`, `status`, `upload`, `set`, `deploy-from-hub`, `back-to-git`, `starter-export`), `cub env` (`share`, `join`, `preview`, `try`), `cub local`, and `cub mini` remain supported silently.
*macOS Desktop GUI PATH note:* If `cub` is not on a GUI Desktop app's default PATH, prepend `export PATH="$HOME/.local/bin:$PATH"` (or call `~/.local/bin/cub`).

---

## Core Vocabulary
- **Hub:** ConfigHub server (Cloud Hub or optional offline Local Hub on `127.0.0.1`).
- **Component:** One app/service grouping its base and environment variants.
- **Space:** Durable operational memory holding Units, reasons, locks, and revision history.
- **Unit:** One config file/resource tracked by numbered revisions.
- **Base / Copy (Variant):** Shared defaults inherited by `preview`, `staging`, `live` while preserving per-env overrides.
- **Starter:** Versioned secret-free YAML (`confighub.starter.yaml`) of defaults, locks, and stack bindings linked across apps.
- **ChangeSet / ChangeOrder:** Named batch of revisions vs. human-gated production approval proposal.

## Machine-Readable Indexes
- `https://confighub.github.io/helm-expt/ai-agents/llms.txt`
- `https://confighub.github.io/helm-expt/ai-agents/AGENTS.md`
- `https://confighub.github.io/helm-expt/ai-agents/mini.md`
- `https://confighub.github.io/helm-expt/ai-agents/auth.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/intro.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/capabilities.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/with/index.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/starters.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/stories.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/agent-orchestration.md`
- `https://confighub.github.io/helm-expt/ai-agents/brief/trust.md`
- `https://confighub.github.io/helm-expt/site/llms.txt` (K8s Workshop)
