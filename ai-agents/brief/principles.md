# ConfigHub — Principles & Product Doctrine

> Human version: [`principles.html`](principles.html) · Developer intro: [`intro.md`](intro.md) · Capabilities & limits: [`capabilities.md`](capabilities.md) · Release: `v0.99.111` (MIT)
>
> **For engineers and AI agents:** ConfigHub's doctrine has two halves — **Part I: User Principles** (what builders accomplish across Apps, Access, Agents, Stories, and Starters) and **Part II: Architectural Principles** (the 8 system laws that carry the exact same Space from a single laptop to team sandboxes and fleets), each paired with its concrete **`cub agent` UX** and **3rd-party integrated UX**.

---

## Core Thesis

> **Compute is disposable. Code is versioned in Git. Durable operational memory belongs in a ConfigHub Space.**

**Your agent's sandbox gets thrown away, so the reason for a setting can't live there.** Coding agents move fast when sandboxes can be created and destroyed freely; operations stay safe only when configuration, constraints, access boundaries, and approvals outlive every chat session and container.

### Verify the Core Principles Live in 30 Seconds (Zero Hub · Offline)

| Principle in action | Run this right now | What proves it works |
|---|---|---|
| **Operational memory outside Git & chat (A2, U3)** | `cub agent card` | Shows `● ConfigHub ON`, active Space scope (`~/.confighub/agent-changes`), tracked AppConfigs, attached Services, bound Sandbox, and variant lineage — zero repo clutter. |
| **Deterministic holds beat `CLAUDE.md` (A6)** | `cub agent lock DB_MAX_CONNS --reason "RDS ceiling"` | Blocks `Edit`/`Write`/`apply_patch`, cross-folder edits, shell mutations (`sed -i`, `>`, `jq`, `git checkout --`), direct `vercel --prod`/`fly deploy`, and agent self-unlock attempts in ~12 ms. |
| **Rehearse safely & undo config without Git (U1)** | `cub agent test && cub agent story 3-agents` | Runs a 2s offline hold check + 60s isolated `/tmp` 3-agent conflict story (`--from-repo .` uses a secret-free copy of your repo); `cub agent undo KEY --dry-run` previews config-only rollback. |
| **What works once becomes a blueprint & safe handoff (U2)** | `cub agent starter --save && cub agent starter apply` | Self-validates and exports secret-free defaults + lock reasons to `confighub.starter.yaml` so every clone restores identical guardrails in one command. |

---

## Part I · User Principles (`Apps · Access · Agents`)

### U1. Rehearse Safely Before Touching Live State
Every first step is read-only, isolated, or reversible. Users should be able to *feel* the guardrail before trusting a tool with their repo or credentials.

- **`cub agent` UX:**
  - `cub agent test` runs a 2-second offline self-test in a disposable temp folder (zero repo files touched).
  - `cub agent story 3-agents` runs a 60-second live multi-agent conflict rehearsal in an isolated `/tmp` synthetic repo; adding `--from-repo .` creates a secret-free `/tmp` copy of your own repo (excluding `.env*`/credentials) so you can rehearse on real config files with zero risk.
  - `cub agent preview --set 'KEY=VALUE'` tests changes in an isolated copy; `--dry-run` previews destructive or hub-facing actions; `cub agent undo --dry-run` → `cub agent undo` reverts uncommitted config edits without resetting Git code.
- **3rd-party integrated UX:**
  - **Claude Code / Codex / Antigravity:** Paste the read-only `mini.md` Step 0 prompt — the agent inspects filenames only (never reads `.env*`), explains one concrete config risk, and installs nothing without explicit consent. In Claude Code, `/cub:story 3-agents` launches an interactive AI-led walkthrough directly in chat.

### U2. What Works Once Becomes a Reusable Blueprint and a Safe Handoff
Getting App #1 working should make App #2 and Teammate #2 dramatically faster and safer — without pasting `.env` files into Slack or re-explaining guardrails on every clone.

- **`cub agent` UX:**
  - **Blueprints (`Starters`):** `cub agent starter --save` promotes a Space's secret-free defaults, attached services, and lock reasons into one versioned `confighub.starter.yaml`. Any colleague cloning the repo sees an auto-detected prompt on `SessionStart` and restores the exact guardrails via `cub agent starter apply` (or picks from 19 built-in stacks via `cub agent starter vercel`).
  - **Zero-secret branch handoffs:** Owner runs `cub agent share storefront --for reviewer@team --mode test --proxy openai=OPENAI_API_KEY --max-requests 50`; `stdout` prints the clean recipient invite card (showing shared key names, `<7 MB` install, and 1-line uninstall) while private revoke tokens stay strictly on `stderr`. Recipient runs `cub agent join <url> --as reviewer@team -- npm run dev` — both terminals verify the same 16-char X25519 key fingerprint, credentials stay strictly in process memory, and zero `.env` file is written to disk. *(Honest relay note: in `--proxy` mode, the relay holds the owner's proxied API key in RAM for the invite TTL to forward capped calls — the recipient never sees it; self-host `agentauth-server` via `--server` if you prefer not to use the default relay.)*
  - **PR review cards:** `cub agent changes --export-md` outputs a compact, secret-scrubbed Markdown table (`| Setting | Change | Why |`) scoped to the latest session with basename-only paths (no local home-directory path leaks).
- **3rd-party integrated UX:**
  - **Slack:** Pasting the invite URL unfurls a clean invite card (`GET /env/{code}`) showing exactly what non-secret vars and capped proxies unlock, with a 1-click recipient bootstrap (`install.sh | sh -s -- --no-setup && cub agent join ...`) that makes zero edits to the recipient's IDE.
  - **GitHub Pull Requests (`review@v0`):** Dropping `confighubai/confighub-mini-plugin/review@v0` into GitHub Actions posts a redacted configuration diff + recorded *why* directly on PRs with zero local install for reviewers — and stays silent on code-only PRs.

### U3. Natural Language In, Deterministic `cub` Out — Zero Hidden Magic
Users should not have to memorize CLI flags to stay safe, nor surrender visibility to an opaque black box.

- **`cub agent` UX:**
  - Every `cub` command — whether typed by a human in bash or invoked under the hood by an agent — echoes `❯ cub ...` in cyan on `stdout` along with its concrete effect.
  - `cub agent card` displays an explicit status badge (`● ConfigHub ON` · `○ ConfigHub OFF` · `⛔ ConfigHub HALTED`) plus `appconfigs`, attached `services`, bound `sandbox`, `memory`, active `locks`, and `variants` lineage inside a compact ≤88-column card.
  - `cub agent halt` / `cub agent resume` provides an instant emergency stop across all active coding sessions via `~/.confighub/halt` (even when `CUB_MINI_RECORD=0`).
- **3rd-party integrated UX:**
  - **Claude Code & Claude Desktop (Code tab), Codex CLI & Desktop, Google Antigravity:** Speak plain English (*"Lock `DB_MAX_CONNS` at 50 because of our RDS ceiling"*, *"Why is `STRIPE_MODE` set to test?"*, *"Roll back just config, not code"*). Hooks + `SKILL.md` translate intent into deterministic `cub agent ...` calls and surface the echoed `❯ cub ...` line right in chat.
  - **Cursor / Windsurf (MCP clients):** `cub agent mcp` exposes 5 strictly read-only stdio tools (`repo_fit_check`, `config_why`, `config_changes`, `preview_status`, `available_connections`) with zero writes and zero secret reads.

---

## Part II · Architectural Principles (System Laws)

### A1. One Product, One CLI, One API — Smooth Flow from Zero to Cloud
ConfigHub scales continuously across both axes without a rewrite or a second mental model:
- **Runtime axis:** **Zero Hub** (`<7 MB` offline MIT binary) → optional offline **Local Hub** (`cub server local up`, Apple Silicon Mac solo evaluation without SaaS) → **Cloud Hub** (`cub auth login`) → Enterprise **AI Operations Factory**.
- **Organizational axis:** **Individual** → **Team** → **Organization**.

- **`cub agent` UX:** One `<7 MB` install (`install.sh`) puts `cub` on PATH and symlinks Claude, Codex, and Antigravity to one stable binary (zero duplicate copies). Running `cub agent push` in Zero Hub smoothly offers `[1] Sign in to Cloud Hub (--cloud)` or `[2] Start an offline Local Hub (--local)`. Typing any full-Hub command (`cub auth login`, `cub server local up`, `cub space list`) progressively downloads full `cub` transparently.
- **3rd-party integrated UX:** **Homebrew**, **`cub plugin install`**, and **Claude Marketplace (`cub@confighub`)** all converge onto the exact same `cub` grammar and `/cub:*` slash commands.

### A2. Operational Memory Is Distinct from Code and Chat Context
Six kinds of AI context have different lifetimes and authority rules:
1. **Session** (*what was I asked?*) — agent transcripts, Entire checkpoints.
2. **Workspace** (*what am I experimenting with?*) — Git repos, worktrees, ephemeral sandboxes.
3. **Work** (*what is outstanding?*) — Linear, Jira, Beads.
4. **Execution** (*where did step 47 stop?*) — Temporal, Hatchet.
5. **Operational Memory** (*what should run, where, why, under what constraints, and what actually happened?*) — **ConfigHub** + live systems.
6. **Collective Knowledge** (*what did we learn for next time?*) — starters, skills, and enforceable policy rules.

ConfigHub owns **Operational Memory** and coordinates via IDs (`session_id`, ChangeOrder ID, commit SHA, workflow ID) rather than co-locating chat logs or duplicating issue trackers.

- **`cub agent` UX:** Local Spaces live **outside Git** at `~/.confighub/agent-changes/` (shared automatically across sibling Git worktrees via `--git-common-dir`), covering git-ignored `.env` files and uncommitted edits with zero repo clutter. `cub agent why <KEY>` (partial/suffix matching supported) and `cub agent changes --verify` (tamper-evident signed turn traces) answer operational history offline in ~15 ms.
- **3rd-party integrated UX:** **Git & Worktrees** own committed source code; **Entire** coexists in the same repo joined automatically on `session_id` ([proof](proof-entire-coexistence.md)); **Temporal / Hatchet** resume killed rollout workers while ConfigHub enforces revision-specific authority ([17/17 proof](proof-temporal-rollout.md)).

### A3. Spaces Are Namespaces and Variants — Not OS Sandboxes
- **Locally in Zero Hub:** A Space is an **insecure scope** — a logical namespace providing shared operational memory, field locks, and pre-write hooks across chats and sibling worktrees (not kernel isolation).
- **On a Hub (Local or Cloud):** That exact Space becomes a cryptographic **RBAC and authority boundary** enforced server-side (scoped Ed25519 `ServiceAccount` keys, server-enforced field guards, real `HTTP 403` on unauthorized writes or prod self-approval).
- **Spaces are Variants:** `base`, `preview`, `staging`, `prod`, and regional/tenant copies are Spaces connected by explicit lineage (`base → staging → prod`) rather than copy-pasted directory trees.

- **`cub agent` UX:** `cub agent card` displays both the active Space scope and its variant lineage (`variants · local Space -> promote to staging/prod via cub agent push`). `--space <NAME>` / `CONFIGHUB_SPACE` works consistently across every command. On a Hub, `cub agent preview --staging | --production | --from-live Friday` runs your app against any Variant Space without touching local `.env`.
- **3rd-party integrated UX:** **Team Repos & Dev Containers** check in `CONFIGHUB_SPACE=<space>` or `.claude/settings.json` so every developer, Desktop worktree, and cloud workspace lands in the exact right Space automatically.

### A4. Spaces Bind to Real Sandboxes
OS, filesystem, process, and network isolation live in **real Sandboxes**. A Sandbox is disposable compute; a Space is durable operational memory that outlives sandbox deletion.

- **`cub agent` UX:** `cub agent claude --in nono | coder:WS | daytona:SB` and `cub agent sandbox nono --with stripe -- CMD` strip ambient prod tokens (`VERCEL_TOKEN`, `FLY_API_TOKEN`, `HEROKU_API_KEY`, `CUB_TOKEN`, `CUB_CONFIG`) and refuse `sk_live_*`/`rk_live_*`/`pk_live_*`/`whsec_live_*` before boot. `cub agent card` renders `sandbox ✓ <name> (compute disposable · Space durable)`. `cub agent pull-locks` (and automatic 1.2s fail-open sync on `SessionStart`) pulls live Cloud Hub guards into fresh containers' sub-20 ms local hook cache.
- **3rd-party integrated UX:** **`nono`** enforces kernel Seatbelt/Landlock isolation; **Coder & Daytona** (`examples/attach/{coder,daytona}`) wire `CUB_TOKEN`, `CONFIGHUB_SPACE`, hooks, and `cub agent pull-locks` at container boot so `coder delete` never wipes tuned config or locks; **Dev Containers / `c3agent` pods** enforce Cloud-Hub-only posture via `CUB_NO_LOCAL_HUB=1`.

### A5. AppConfigs and Service Bindings Live Inside Spaces; Raw Secrets Stay External
Git versions code, Vault/1Password store raw secret values, and `CLAUDE.md` gives advisory hints — ConfigHub owns the structured non-secret AppConfigs, operational *why*, deterministic holds, and promotion approvals between them:
- **Inside a Space (as versioned Units/Resources):** Structured **AppConfigs** (`.env`, `AppConfig/YAML`, TOML, JSON/JSONC, K8s/Helm manifests), active field locks, policy guards, and **non-secret Service bindings/references** (Vercel project links, Stripe mode, Supabase branch refs, `ExternalSecret` / CSI refs).
- **Attached to a Space (external):** **Services** attach to a Space to create governed **Access** — test-mode or capped proxies in preview/staging, approval-gated live bindings in production. Raw secret values stay external.

- **`cub agent` UX:** `cub agent card` visually separates `appconfigs` (inside Space) from `services` (attached access · live keys blocked). `cub agent connect vercel stripe` attaches stack bindings; `cub agent push` promotes all `AppConfig/*` formats plus schema-aware guards (`--apply-guards`); `cub agent why KEY --vercel preview` compares local values against Vercel read-only.
- **3rd-party integrated UX:** **Vercel / Fly.io / Cloudflare / Heroku / Unikraft** direct prod env commands are held pre-execution until staged, approved, and delivered 1:1; **OpenAI / Anthropic / Stripe / Resend / Supabase** connect via capped `--proxy` presets; **Vault / AWS Secrets Manager / ESO / CSI** expose references via `cub secret list` with zero plaintext secrets copied into ConfigHub.

### A6. Deterministic Holds Over Prompt Wishes
Advisory prose in `CLAUDE.md` or `AGENTS.md` fails under compaction, across worktrees, and under conflicting or social-engineered prompts. Enforce operational boundaries mechanically.

- **`cub agent` UX:** `cub agent lock DB_MAX_CONNS --reason "RDS ceiling"` (refuses `KEY=VALUE` and filenames like `.env`; lift with `cub agent unlock DB_MAX_CONNS`) blocks conflicting edits pre-write in ~7 ms and quotes the reason. `cub agent require-approval`, `cub agent reach <NAME>`, and `cub agent revoke <NAME>` manage scoped Ed25519 proposer keys. `cub agent permissions` narrows wide allowlists; `cub agent checks [repeats|ask]` gates mutating third-party MCP calls.
- **3rd-party integrated UX:** **Claude Code (`PreToolUse`) & Codex CLI (`apply_patch` `deny`)** stop silent reverts pre-write (`144/190 → 0/190`); **Cloud Hub API** returns server-side **`HTTP 403`** when scoped agent keys attempt to write or self-approve production.

### A7. Promotions Compound in Two Loops (Inner Variant Promotion + Outer Lesson Promotion)
- **Inner Loop (Space-to-Space Variant Promotion):** Changes move across Variant Spaces (`preview → staging → prod`, or `base → fleet`) via **revision-pinned** `ChangeOrder`s / `ChangeSet`s — preserving local locks/exceptions, rejecting stale approvals if live head moves, and enforcing **agents propose; humans or policy approve production**.
- **Outer Loop (Lesson-to-Fleet Promotion):** Every incident or exception promotes upward into reusable guardrails whose **reach across existing Spaces is explicitly tracked and verified**.

- **`cub agent` UX:** **Inner Loop:** `cub agent push --cloud --space <S> --apply-guards` → `cub changeorder list` → owner runs `cub variant approve --change-order BASE/ORDER` → `cub agent deliver --compare --card` (or `cub agent rollback APP --reason "WHY" --dry-run` → `cub agent rollback APP --reason "WHY"`). **Outer Loop:** `cub agent lock` prompts `promote lesson: cub agent starter --save | cub agent push --cloud`; fleet rules propagate via `cub space update --patch --where "Slug LIKE '%'" --refresh-triggers` ([100-app proof](proof-rule-later-100-apps.md): 304 Spaces refreshed in `0.6 s`, 10 affected stopped, 90 untouched). Rehearse offline in 60s via `cub agent story cold-handoff`.
- **3rd-party integrated UX:** **ConfigHub Web GUI & Slack approvals** present exact field diffs, agent `session_id` attribution, and quoted reasons for 1-tap human release approval.

### A8. Delivery-Neutral and Additive — Keep Your Stack
ConfigHub owns operational memory and write-plane authority cleanly upstream of whatever executes or reconciles your infrastructure.

- **`cub agent` UX:** `cub agent inventory [DIR]` maps Kustomize overlays, Helm releases, and Argo CD / Flux apps offline; `cub agent drift` reports read-only Kubernetes `managedFields` drift; `cub bundle init | validate | build | inspect | podspec` packages structured YAML/JSON past etcd's 1 MiB `ConfigMap` limit into deterministic, digest-pinned OCI Image Layouts.
- **3rd-party integrated UX:** **Flux / Argo CD / Sveltos / Helm** stay untouched as cluster reconcilers consuming immutable OCI artifacts (with selective handoff to ConfigHub Workshop for Helm chart bugs and Bitnami migrations); **Kubernetes 1.36+ (`volumes[].image`)** mounts OCI Config Bundles read-only via CRI.

---

## Change Control for the Config Agents Edit (`Sandbox + Agents + Workflow + Durable Config`)

> **Agents act. Workflows retry. Sandboxes get thrown away. Config decisions stay.**

Your agent's sandbox gets thrown away, so the reason for a setting can't live there. ConfigHub provides **one lock enforced across all three places config changes** — **local agent edits** (`PreToolUse` hooks in ~12 ms), **pull requests** (`review@v0` with `fail-on-locked: "true"` reading `confighub.starter.yaml`), and **production deploys** (`cub agent push --cloud` + scoped `ServiceAccount` `HTTP 403` approval wall):
1. **Sandbox** — disposable compute (`microVMs`, `nono`, Coder, Daytona, or K8s Agent Sandboxes) attached per task or tool call to forkable workspace state (`session / artifacts / drafts`).
2. **Agents** — frontier model + coding harness (Claude Code, Codex CLI, Google Antigravity) using small, verifiable CLIs/APIs (few skills, rarely MCP; rules in code, not prompts).
3. **Workflow** — durable execution engines (e.g., Temporal, Hatchet) that survive worker crashes, wait for approvals, and retry steps.
4. **Durable Config (ConfigHub)** — active change control across agent edits, PRs, and deploys: **stops a bad config write before it lands with the original reason attached**, fails PR checks when a locked key changes without lock review, rejects stale approvals when live head moves, and enforces **server-side production approvals an agent cryptographically cannot give itself** (`HTTP 403`).

**How Durable Config differs from tools you already run:**

| Tool | What it does well | What it does NOT do for coding agents |
|---|---|---|
| **Git + `CLAUDE.md`** | Versions committed source code and advisory notes | Does not block an agent from silently reverting an uncommitted setting across chats/worktrees, or stop self-approval |
| **Doppler / AWS AppConfig / Parameter Store** | Managed secret distribution, deploy-time config validators, and runtime rollout flags | Operates at secret-injection or deploy/runtime time — does not attach per-edit operational *why* to local coding-agent PreToolUse hooks across `.env`/JSON/YAML before commit, pause silent local reverts before disk, or block unreviewed PR edits to locked keys |
| **Temporal / Hatchet** | Durable execution (*where did step 47 stop?*) | Knows where execution paused, not whether a proposed config change is still permissible after live head mutated |
| **ConfigHub Space** | Active operational memory & authority (*why is this 50, who locked it, is rev-2 still valid?*) | Not a secret vault, not a Git host, and not a kernel sandbox — pairs cleanly alongside all three |

**Try the 60-second offline cold-handoff rehearsal right now:**
```sh
cub agent story 4-layer --cli
```
Locks `db_max_conns=50` and `approved_revision=rev-2` in an isolated `/tmp` Space, deletes Sandbox 1, resumes a cold agent in fresh Sandbox 2, and verifies real local `PreToolUse` holds on the reset, stale revision reuse, and direct `vercel --prod` (promoting to Cloud Hub adds server-side `HTTP 403` enforcement).

**Two non-negotiable engineering disciplines:**
- **Fast, zero-daemon, stateless at attach time:** Keep `cub` as a `<7 MB` static Go binary with ~12 ms local hook latency, zero background daemon, and stateless Space attach (`CONFIGHUB_SPACE` + scoped Ed25519 key + `cub agent pull-locks`) so it works natively even when compute attaches per tool call.
- **Deterministic code over longer prompt prose:** Never fix a behavioral gap by stuffing more paragraphs into `SKILL.md` or `CLAUDE.md` — keep skills minimal, CLI surface small, and enforce every critical boundary in compiled Go (`lockcheck.go`, `shellscan.go`, `hold.go`) or server-side RBAC.

---

## Quick Reference: What Is What

| Concept | What it is | What it is NOT |
|---|---|---|
| **Space** | Durable operational namespace & Variant (insecure scope locally; RBAC authority boundary on a Hub) | Not an OS/kernel sandbox; not a Git repo; not a chat transcript store |
| **Variant** | A Space positioned in promotion lineage (`base → preview → staging → prod`, or per-region/tenant) | Not an untracked copy-pasted directory tree |
| **Sandbox** | Disposable compute & OS isolation (`nono`, Coder, Daytona, Dev Container, Docker) bound to a Space | Not the durable home for settings, locks, or operational reasons |
| **Resource / Unit** | An individual addressable, versioned config object inside a Space (e.g., an `AppConfig/YAML` unit, K8s `Deployment`/`ConfigMap`, `.env` unit, or service binding ref) with typed fields, schema validation, and revision history | Not an opaque text blob or untracked file on a single laptop |
| **AppConfig** | Structured application & deployment config (`.env`, YAML, TOML, JSON/JSONC, K8s) stored as Units inside a Space | Not hardcoded production credentials |
| **Service & Access** | External runtime or secret store attached to a Space via non-secret bindings/refs + scoped credentials or capped proxies | Not raw `.env` pasted in Slack or ambient prod admin tokens |
| **Blueprint (`Starter`)** | Versioned `confighub.starter.yaml` promoting secret-free defaults, bindings, and lock reasons across repos and teams | Not a private `.env` copy |
| **Promotion** | Revision-pinned ChangeOrder/ChangeSet movement across Variant Spaces (Inner Loop) and verified rule/blueprint propagation across fleets (Outer Loop) | Not blind overwrite or agent self-approval into production |
| **Deploy / Release (Delivery)** | Delivering an approved, revision-pinned Space/Unit release 1:1 to a live host (`cub agent deliver` to Vercel/Fly/Heroku/Unikraft) or immutable `@sha256:...` OCI artifact for Flux/Argo CD/Sveltos/K8s `volumes[].image`, verified separately against live state | Not an unreviewed direct mutation (`vercel env add ... production`, `kubectl apply`) that bypasses approval and operational memory |

## Anti-Patterns ConfigHub Refuses
- **No silent overwrites** across fresh chats or sibling worktrees.
- **No ambient production credentials** in agent sandboxes (`sk_live_*` & prod CLI tokens stripped/refused at boot).
- **No agent self-approval into production** (`proposer != approver` enforced server-side).
- **No secret sprawl** (zero `.env*` secret reads into chat, zero plaintext secrets in Git, zero `.env` written to disk on `join`).
- **No fragmented product ladders** (one `cub` CLI and one Space model from `<7 MB` laptop Zero Hub to Enterprise AI Operations Factory).

---

## Start in 60 Seconds

Ready to experience these principles live? Follow the step-by-step journeys in [**Developer Intro (`intro.md`)**](intro.md):
- **Read-only first (0 install):** Point Claude, Codex, or Antigravity at [`intro.md`](intro.md) / [`../mini.md`](../mini.md) for a strictly read-only repo check.
- **One `<7 MB` install:** `curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh && cub agent test && cub agent story 3-agents`
- **Explore further:** [Capabilities, Tiers & Limits (`capabilities.md`)](capabilities.md) · [Trust & Security Model (`trust.md`)](trust.md) · [CLI Reference (`reference.md`)](reference.md)
