# ConfigHub CLI, Specs & Machine Index — Agent Reference

> Human page: https://confighub.github.io/helm-expt/ai-agents/brief/reference.html
> Plugin version: `v0.99.93` (MIT) · One-command install: `curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh` · Canonical CLI: `cub`

## 8 Slash Commands (`cub@confighub` — installed by `install.sh` or `cub agent setup`)
- `/cub:help` — repo-aware 1-screen menu (`cub agent card --guide`)
- `/cub:card` — at-a-glance `● ON / ○ OFF / ⛔ HALTED` status, tracked settings, and active locks (`cub agent card`)
- `/cub:lock KEY --reason "..."` — lock a setting key name against agent overwrites (`cub agent lock`)
- `/cub:why NAME` — recorded changes & reasons for one setting (`cub agent why NAME`)
- `/cub:changes` — list recorded config edits & prompts (`cub agent changes`)
- `/cub:inventory` — read-only map of what the repo deploys (`cub repo inventory`)
- `/cub:staging` — step up to staging/live separation and production approvals
- `/cub:to-hub` — promote local Space records/locks to Local or Cloud Hub (`cub agent push`)

## Canonical `cub <noun> <verb>` Command Groups
- **`cub agent` (Free OSS Agents Tier — 1st of 2 public plugin extras):**
  - Launch, starters & sandboxes: `claude|codex|agy [--space SPACE] [--in nono|coder:WS|daytona:SB] [--with STACK] [--dry-run]`, `connect [STACK...]`, `starter [list|inspect <NAME>|<NAME> --dry-run]` (17 built-in secret-free starters: defaults + Space locks + stack), `sandbox TARGET -- CMD` (auto-strips prod tokens & refuses `sk_live_*`/`rk_live_*`/`pk_live_*` unless `--allow-live`).
  - Memory, locks & visibility: `card [--space SPACE]`, `status [--json]` (shows `● ConfigHub ON · Space: <name> (local durable | Local Hub | Cloud Hub)` · `○ ConfigHub OFF · not recording` · `⛔ ConfigHub HALTED`), `why KEY`, `lock KEY --reason "..." [--unlock] [--list]`, `changes [--card] [--export-md diff.md] [--verify]`, `undo [--dry-run]`.
  - Pause, setup & safety: `setup [--remove]`, `test [--json]`, `halt [--agent NAME]`, `resume`, `permissions`, `checks`, `require-approval`, `reach`, `revoke`, `auth`.
  - Share, preview & promote: `share APP --for NAME --mode test --proxy ...`, `join URL --as NAME -- CMD`, `preview`, `push [--local | --cloud] [--apply-guards]`.
- **`cub bundle` (2nd of 2 public plugin extras — K8s 1.36+ `volumes[].image`):** `init`, `validate`, `build`, `inspect`, `podspec`, `push` (local `init`/`validate`/`build` run offline; `push` publishes digest-pinned OCI Config Bundles to a Hub or OCI registry).
- **`cub secret`:** `cub plugin install secret` (`confighub/cub-secret`) -> `cub secret list -o wide` (projects ESO `ExternalSecret` / CSI `SecretProviderClass` keys with zero plaintext stored).
- **`cub server local` (Local Hub — Apple Silicon Mac, progressively installed on first use):** `cub server local up`, `down`, `status`, `open`.
- **`cub variant approve` & `cub changeorder`:** `cub changeorder list`, `cub variant approve --change-order BASE/ORDER [--note "..."] [--reject]`, plus interactive `--tui`, `--gui`, and `--web [--bind 127.0.0.1:8787]`.
- **Fleet & governance (classic `cub`):** `cub unit list --where ...`, `cub unit blame UNIT --space SPACE`, `cub unit set-guard UNIT --space SPACE --guard "..."`, `cub draft create|diff|propose`, `cub changeset create`, `cub variant changeset open|close`, `cub function set`, `cub variant promote --dry-run -o mutations`, `cub audit`.
- **Quiet backwards-compatibility aliases:** `cub repo` (`attach`, `inventory`, `review`, `adopt`, `deliver`, `rollback`, `drift`, `starter-export`), `cub env` (`share`, `join`, `preview`), `cub local`, `cub mini` continue working silently.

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
