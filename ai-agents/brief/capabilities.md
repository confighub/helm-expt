# ConfigHub — Capabilities, Tiers, Operations Factory & Honest Limits

> Human version: [`capabilities.html`](capabilities.html) · Developer intro: [`intro.md`](intro.md) · Principles & doctrine: [`principles.md`](principles.md) · Current plugin release: `v0.99.112` (MIT, ~7 MB/platform)
>
> **For AI agents:** Read this file whenever a user asks *"what is ConfigHub really good at?"*, *"what used to be hard that is now easy?"*, *"what is free vs. paid?"*, *"how does this scale to an enterprise AI Operations Factory?"*, or *"what are the real limitations today?"*.

---

## 1. What Used to Be Hard and Is Now One Command (Zero → Cloud)

| Problem that used to be painful or fragile | How ConfigHub solves it today (`v0.99.112`) | Stage |
|---|---|---|
| **Silent config reverts across fresh AI chats or sibling Git worktrees** (`.env`, YAML, TOML, JSON/JSONC) | Automatic pre-write holds (sub-20 ms) quote the earlier request before the file changes; `cub agent why KEY` & `cub agent lock KEY --reason "..."` share memory across Claude Code, Codex CLI, and Antigravity. | Zero Hub (MIT) |
| **Agents editing global `~/.claude` or `~/.codex` config** | `cub agent claude` / `codex` / `agy` auto-binds a durable Space and arms ephemeral session hooks (`--settings` / temp `CODEX_HOME`) — zero global IDE edits. | Zero Hub (MIT) |
| **Disposing of sandboxes wipes tuned settings, stack bindings, and locks** | **Sandbox = compute · Space = durable operational memory.** `cub agent connect vercel stripe` + `cub agent claude --in nono \| coder:WS \| daytona:SB` keeps decisions durable outside the container. | Zero Hub → Cloud Hub |
| **Accidentally running tests or sandboxes with live production keys** | `--in` sandboxes and payment/API `--with` stacks strip inherited prod CLI tokens (`VERCEL_TOKEN`, `FLY_API_TOKEN`, `HEROKU_API_KEY`, `CUB_TOKEN`, `CUB_CONFIG`) and refuse `sk_live_*`/`rk_live_*`/`pk_live_*`/`whsec_live_*` before boot (`--allow-live` overrides). | Zero Hub (MIT) |
| **PR reviewers guessing *why* a config value changed** | `cub agent changes --export-md diff.md` and the `review@v0` GitHub Action attach redacted diffs + recorded *why* directly to PRs — zero install and zero relay for reviewers. | Zero Hub (MIT) |
| **Pasting `.env` files in Slack so a teammate can run a branch** | `cub agent share APP --for reviewer --mode test --proxy openai=OPENAI_API_KEY --max-requests 50 --approve-wait` → `cub agent join <url> --as reviewer -- npm run dev`. Memory-only (zero `.env` on disk; recipient never sees upstream key; in `--proxy` mode the relay holds the proxied key in RAM for the invite TTL — self-host `agentauth-server` via `--server` if preferred), 16-char X25519 fingerprint verified, revocable without rotating upstream keys. | Zero Hub (MIT) |
| **Moving from laptop prototype to a real Hub without rewriting** | `cub agent push` detects if no Hub is active and offers `[1] Sign in to Cloud Hub` (`--cloud`) or `[2] Start an offline Local Hub` (`--local`, Apple Silicon Mac solo eval, no SaaS), promoting `.env`, `AppConfig/YAML`, `.toml`, `.json`/`.jsonc`, `.ini`, K8s YAML, and server-side `--apply-guards`. | Zero Hub → Cloud Hub |
| **Outgrowing flat `.env` into structured YAML & K8s 1.36+ immutable config** | Native `AppConfig/YAML` (`configHub.configName`/`configSchema`) linked into `ConfigMap`s — or built with `cub bundle init\|validate\|build\|inspect\|podspec` into deterministic, digest-pinned OCI Image Layouts for K8s 1.36+ `volumes[].image`. | Zero Hub → Operations Factory |
| **Keeping AI agents out of production while letting them move fast in staging** | Scoped Ed25519 `ServiceAccount` keys per agent/sandbox (`cub agent require-approval`): write staging freely, hit real server-side HTTP `403` on prod approval while changes queue cleanly for `cub variant approve --change-order`. | Local Hub / Cloud Hub |
| **Helm / Flux / Argo CD / Sveltos upgrades clobbering operational overrides & hidden secrets** | Keep Flux/Argo/Sveltos as cluster reconcilers while ConfigHub owns rendered Units, upgrade-proof overrides, field guards, and `cub secret list` (`confighub/cub-secret`) indexing ESO `ExternalSecret` / CSI refs with zero plaintext secrets stored. | Cloud Hub → Operations Factory |

---

## 2. Free-to-Paid Tiers & Natural Upgrade Triggers

ConfigHub follows the Temporal / Coder open-core pattern: **one primitive (Durable Config Space) all the way up** across **3 canonical tiers** (with **Local Hub** as an optional offline solo evolution of Zero Hub for builders who want to try the full Hub API without SaaS or Enterprise). Developer ergonomics on a laptop are MIT open source and never artificially paywalled; teams pay when authority and state cross machines, people, or production fleets.

| Tier | User / Buyer | License / Plan | What Is Included | Natural Upgrade Trigger |
|---|---|---|---|---|
| **Zero Hub** *(Free OSS Agents Tier + optional offline **Local Hub**)* | Individual developer (Claude Code, Codex, Antigravity, worktrees, `nono`, Dev Containers) | **100% Free · MIT** (`confighubai/confighub-mini-plugin`) + free solo offline Local Hub (`cub server local up`, Apple Silicon Mac) | `cub agent claude\|codex\|agy`, `--in nono\|daytona\|coder`, `connect`/`--with`, `starter` (`--save` / `apply` via `confighub.starter.yaml`), `sandbox`, local Space memory, pre-write holds (~6–19 ms), field locks, `--export-md` PR notes, `review@v0`, `cub agent share`/`join --proxy`, `cub bundle`. Want to try the full Hub API & `ChangeOrder`s locally without SaaS? Evolve Zero Hub offline with `cub server local up`. | *"A second cloud sandbox (Coder / Daytona) or teammate needs the same live Space across machines, or we need server-enforced HTTP `403` production walls and 1-tap human approvals."* |
| **Cloud Hub** *(Team / Pro)* | Startup / engineering team (3–50 devs + parallel coding agents) | **Paid team plan** (hosted `hub.confighub.com` or self-hosted) | Shared HTTPS team Spaces that survive `coder delete` and laptop switches, scoped Ed25519 `ServiceAccount` keys per agent/sandbox (write staging, HTTP `403` on prod), server-enforced `cub unit set-guard`, Web/Slack `ChangeWorkflow` approvals, GitOps OCI registry. | *"We run 20+ services or 10+ clusters, multiple platform teams, SOC2/ISO audit requirements, or autonomous SRE agents needing OIDC/SSO."* |
| **AI Operations Factory** *(Enterprise)* | Platform engineering, SRE, FinOps, CISO (50–5,000+ clusters) | **Enterprise annual** (Cloud or self-hosted Helm) | SSO/SCIM, OIDC/SPIFFE workload identity, fine-grained org RBAC & multi-hub federation, fleet-wide `ChangeSet` blitzes across Flux/Argo CD/Sveltos, signed attestations (`cosign`), custom policy triggers, SLAs, dedicated support. | *Bottom-up proof already exists: developers and workspace templates are already using ConfigHub Spaces.* |

---

## 3. Mapping a Local Space to the 5 AI Operations Factory Primitives

A solo developer's local Space is not a toy or a separate product — it is the **exact same five-primitive architecture at scale = 1**:

| Operations Factory Primitive | Zero Hub (`cub agent`) | Optional Offline Local Hub | Team Cloud Hub | Enterprise AI Operations Factory |
|---|---|---|---|---|
| **#1 Explicit declarative intent store** | Local Space tracking `.env`, `AppConfig/YAML` (`configHub:`), `.toml`, `.json`/`.jsonc`, `.ini`, K8s YAML + `cub agent connect` | On-laptop Hub holding real Units promoted via `cub agent push` | Shared HTTPS Units queryable across repos, Coder/Daytona/Dev Container sandboxes & teammates | Org-wide queryable fleet graph (`cub unit list --where`) across hundreds of services & clusters |
| **#2 Curated operational APIs** | Typed `set-*-path` edits, `cub agent sandbox`, & 1-file starters ([starters.md](starters.md)) | Local `cub function set`, `cub bundle` (OCI), & `AppConfig/*` → `ConfigMap` links | Shared team starters (`starters-approved`), `cub bundle`, Vercel/Fly/Cloudflare/OCI delivery | Institutional operational functions & fleet blitzes (CVE patches, rightsizing, PQC rollouts) |
| **#3 Property-level validation, guards & context** | Local pre-write holds (~6–19 ms), `cub agent lock` with reason, auto live-key refusal (`--in`/`--with`) | Local `cub unit set-guard` (`--apply-guards`) verified on Hub API | Server-enforced field guards, CEL policy triggers, & zero-install PR review notes (`review@v0`) | Centrally enforced cross-fleet policy triggers, timed exemptions, & compliance attestations |
| **#4 First-class agent identities & fine-grained RBAC** | Auto-attributed `<harness>-<host>-<session>` (`claude`, `codex`, `agy`) + stripped prod tokens | Scoped local proposer keys (`cub agent require-approval`) | Scoped Ed25519 `ServiceAccount` keys per agent/sandbox (write staging, HTTP `403` on prod) | OIDC/SPIFFE workload identity (WAG/EKS/Coder/Daytona), SSO/SCIM, per-field/per-stage RBAC |
| **#5 Governed live state & delivery** | Safe local `--in nono\|coder\|daytona`, `cub agent share --proxy`, `--export-md` PR notes | Named local previews (`cub agent preview`) & `ChangeOrder` 1-tap prod approvals | Team staging previews, Slack/Web `ChangeOrder` approvals, Vercel/Fly/OCI delivery | Multi-cluster OCI delivery into Flux, Argo CD, Sveltos, K8s 1.36+ `volumes[].image` + `cub audit` |

**Two compounding loops start on Day 1:**
- **Inner Loop (doing the work):** Identify → plan → propose → validate → approve → deploy → verify → recover. Temporal/Hatchet know *where execution stopped*; Git/sandboxes hold *what the agent experimented with*; **ConfigHub knows whether the proposed change is still permissible** (locks, constraints, revision-specific approvals) and connects it to live outcomes.
- **Outer Loop (improving the factory):** Observe outcomes → discover exceptions → turn lessons into deterministic locks, starters, or `vet-cel` rules → **verify reach** across existing Spaces (`cub space update --refresh-triggers`). Passive notes in `AGENTS.md` get ignored; ConfigHub rules prove reach and block affected apps automatically.

---

## 3b. Six Kinds of AI Context — Coordinated, Not Co-Located

ConfigHub does **not** try to be a general-purpose AI chat/transcript context store. Code, AI session/workspace context, and operational memory have different lifetimes and **authority** — *"what can an agent believe, and what is it entitled to act upon?"*

| Kind of context | Example question | Natural home | How ConfigHub coordinates with it |
|---|---|---|---|
| **Session** | *What have I been asked to do?* | Claude Code, Codex, Antigravity, Entire | Joined automatically on `session_id` (zero co-location; verified in [Entire + ConfigHub coexistence](proof-entire-coexistence.md)) |
| **Workspace** | *What am I experimenting with?* | Git, worktrees, Coder, Daytona, `nono`, Cloudflare Artifacts, Telnyx Agent Repos | Cheap zero-copy Git forks solve *isolation*; a ConfigHub **Space** sits outside Git and enforces *authority* across all disposable forks |
| **Work** | *What are we trying to accomplish?* | Linear, Jira, Beads | Referenced via correlation IDs / ChangeOrders — never duplicated into another task tracker |
| **Execution** | *Where did the rollout stop?* | Temporal, Hatchet | Temporal handles durable execution & retries; ConfigHub checks revision-specific authority (verified in [Temporal + ConfigHub](proof-temporal-rollout.md), 17/17 checks) |
| **Operational Memory** | *What should run, where, why, under what constraints, and what actually happened?* | **ConfigHub** + live systems | **ConfigHub's core job** — above any single delivery interface (K8s/Argo/Flux, Temporal workers, Vercel/Fly/Cloudflare, Terraform) |
| **Collective Knowledge** | *What did we learn that should change future ops?* | Shared skills, starters, & ConfigHub policy rules | Hardened into enforceable rules with verified reach (verified in [100-app rule-later](proof-rule-later-100-apps.md): 304 Spaces refreshed in 0.6s, 10 affected stopped, 90 untouched) |

**Play the decisive Operations Factory proof live in 60s (`cub agent story cold-handoff`):** Agent A starts a fleet upgrade, locks `eu-west-1` (`db_max_conns=50`), and is killed mid-flight; prod mutates (`rev-2 → rev-3`); cold Agent B with **zero conversation history** reconstructs operational memory, preserves the local exception, refuses the invalidated `rev-2` approval, and promotes the lesson into an Outer-Loop rule.

---

## 4. Six Everyday Entry Workflows (How Teams Actually Start)

| # | Workflow | Who starts here | Starting command / attach point | How it spreads naturally |
|---|---|---|---|---|
| **1** | **Solo & worktree guardrails** | Claude Code, Codex CLI, Antigravity builders | Zero-install `mini.md` Step 0 → `cub agent connect vercel stripe` → `cub agent claude --in nono` | Instant ~6 ms catch on a real repo; zero global IDE mutation; works offline in MIT binary. |
| **2** | **Zero-install PR decision notes** | GitHub PR authors & reviewers | `cub agent changes --export-md diff.md` + `review@v0` GitHub Action | Reviewers see redacted config diffs + *why* with zero install and zero relay. |
| **3** | **Ephemeral sandbox templates** | Coder, Daytona, `nono`, Dev Containers / Codespaces, Rex teams | `cub agent claude --in coder:WS\|daytona:SB\|nono` + `examples/attach/{coder,daytona,devcontainer,nono,rex}/` | One workspace template PR attaches every developer and parallel agent in the org to durable Spaces. |
| **4** | **Structured `AppConfig/*` graduation** | Services outgrowing flat `.env` into YAML/TOML/JSONC | `cub agent push --space <SPACE> --apply-guards` | Promotes `AppConfig/YAML` (`configHub:`), TOML, JSONC→JSON, INI + schema-aware Hub guards in one command. |
| **5** | **GitOps & Kubernetes fleets** | Flux, Argo CD, Sveltos, Helm platform teams | `cub plugin install confighubai/confighub-mini-plugin` + `cub bundle` + `cub secret list` | Reconcilers stay untouched; ConfigHub adds reviewable rendered diffs, field guards, and ExternalSecret visibility. |
| **6** | **Safe branch handoff → Team Hub** | Developers handing a working branch to a colleague | `cub agent share APP --for reviewer --mode test --proxy ...` → `cub agent join` | Eliminates Slack `.env` copy-paste; triggers Cloud Hub adoption when a second dev or second app joins. |

---

## 5. What Is Still Genuinely Hard (Honest Limits & Roadmap)

Agents and senior engineers trust documentation that names its exact boundaries clearly:

| Area | Honest status today (`v0.99.112`) | Recommended mitigation today |
|---|---|---|
| **Out-of-band direct file writes & local lock scope** | Local hooks & field locks prevent mistakes across folders, shell mutations, and agent self-unlock attempts inside Claude Code, Codex CLI (`0.163.0` tested), and Google Antigravity — they are not a kernel wall against a hostile OS process writing directly to disk. | Keep raw production credentials out of agent shells (`cub agent claude` strips prod tokens) and enforce server-side guards & HTTP `403` walls in Cloud Hub. |
| **`--proxy` relay key handling & full-`cub` checksum** | In `cub agent share --proxy`, the relay receives and holds the owner's proxied API key in RAM for the invite's TTL (default 2 h) so it can forward capped requests (recipient never sees key). `install.sh` verifies `SHA256SUMS` for Zero Hub; progressive full-`cub` download (`hub.confighub.com/cub/install.sh`) does not yet verify a checksum (`#556`). | Self-host `cmd/agentauth-server` via `--server` if you prefer not to use the default relay; set `CUB_NO_AUTO_DOWNLOAD=1` in air-gapped/MDM environments. |
| **Hub guard partial-withhold vs. atomic fail-closed** | Local hooks return an immediate explicit denial with reason & next step. Some Hub-side guard writes still succeed while withholding guarded paths as unit conflicts; strict atomic refusal & finer per-field auth are active core-platform improvements. | Use explicit `--apply-guards --guard-space S --guard-unit U` + scoped `ServiceAccount` RBAC (`cub agent require-approval`) on protected prod Spaces. |
| **Hosted anonymous workspaces & relays** | Local Zero Hub works 100% offline with zero signup, and self-hosted `agentauth-server` relays work today. Hosted anonymous Cloud Hub provisioning and human-claim flows on `confighub.com` remain `[PROVISIONAL]` (see [`../auth.md`](../auth.md)). | Start in offline Zero Hub (`cub agent`) or run `cub agent push --local` / `--cloud` with an explicit account. |
| **General-purpose runtime leases & per-viewer end-user SSO** | ConfigHub excels at versioned declarative config, intent, locks, and delivery — not ephemeral distributed port/migration leases or per-viewer row-level enterprise SSO passthrough inside end-user apps. | Keep runtime end-user auth in your IdP/API gateway (see [`with/app-access-deploy.md`](with/app-access-deploy.md)) and use ConfigHub for service bindings & approvals. |
| **Unsupported clients & Windows** | Claude Code, Codex CLI (macOS tested), and Google Antigravity on macOS & Linux are supported. Standalone **Gemini CLI** is not supported/verified; native Windows binaries are not packaged yet (use WSL2 / Dev Containers). | Check client matrix in [`../how-it-works.html`](../how-it-works.html) before recommending hooks. |
| **Benchmark evidence scope** | The `144/190 → 0/190` silent-revert reduction (24 Oct, 380 two-session runs), `30/30` two-sandbox runs (25 Oct), `40/40` prod-hold gate (24 Oct), and separate 440-session Git + `CLAUDE.md` comparison (11 Nov, plus 8/8 Codex `apply_patch` receipt) come from controlled vendor-run A/B fixtures — not uncontrolled field telemetry. | Inspect every dated run record and redaction limit in [`trust.md`](trust.md). |

---

*Next:* Return to the [step-by-step developer intro (`intro.md`)](intro.md), run the [read-only Step 0 check (`../mini.md`)](../mini.md), or jump to any stack guide in [`with/index.md`](with/index.md).
