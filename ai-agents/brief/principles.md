# ConfigHub — Principles & Doctrine

> Human version: [`principles.html`](principles.html) · Developer intro: [`intro.md`](intro.md) · Capabilities & limits: [`capabilities.md`](capabilities.md) · Release: `v0.99.104` (MIT)
>
> **For engineers and AI agents:** ConfigHub's doctrine has two halves — **Part I: User Principles** (what builders actually want to accomplish across Apps, Access, Agents, Stories, and Starters) and **Part II: Architectural Principles** (the 8 system laws that guarantee those outcomes from Zero Hub to an Enterprise AI Operations Factory).

---

## The Core Thesis

**Compute is disposable. Code is versioned in Git. Durable operational memory belongs in a ConfigHub Space.**

Coding agents move fast when sandboxes can be created and destroyed freely. Operations stay safe only when configuration, constraints, access boundaries, and promotion history outlive every chat session and every container.

---

## Part I · User Principles (Apps · Access · Agents)

These three principles express what developers and teams actually want to *do* on Day 1 and Day 100 — and why `cub agent` exists:

### U1. Rehearse Safely Before Touching Live State
Every first step is read-only, isolated, or reversible:
- **Zero-risk evaluation:** Start with a read-only filename inspection (`mini.md` Step 0), run `cub agent test` (2s disposable self-test), or play any story live in an isolated `/tmp` Space (`cub agent story 3-agents`, or `--from-repo .` on a secret-free copy of your repo).
- **Safe experimentation:** Preview config changes before shipping (`cub agent preview --set ...`), pass `--dry-run` on destructive or hub-facing actions, and roll back uncommitted config mistakes without resetting code (`cub agent undo --dry-run`).

### U2. What Works Once Becomes a Reusable Blueprint and a Safe Handoff
Getting App #1 working should make App #2 and Teammate #2 dramatically faster and safer:
- **Portable blueprints (`Starters`):** Save a Space's secret-free defaults, stack bindings, and lock reasons into one versioned file (`cub agent starter --save` → `confighub.starter.yaml`) so any teammate or new repo restores the same guardrails in one command (`cub agent starter apply`).
- **Zero-secret handoffs (`Share` & `PR Notes`):** Share a working staging branch plus capped, revocable test API proxies in memory with zero `.env` files on disk (`cub agent share --mode test --proxy` → `cub agent join`), and attach redacted config diffs + *why* to PRs with zero install for reviewers (`cub agent changes --export-md` and `review@v0`).

### U3. Natural Language In, Deterministic `cub` Out — Zero Hidden Magic
Users should not have to memorize CLI flags to stay safe — nor surrender visibility to an opaque black box:
- **Speak plain English in chat** (Claude Code/Desktop, Codex CLI/Desktop, Google Antigravity) or type `cub agent ...` directly in a terminal.
- **Every action is visible and inspectable:** Underlying commands echo `❯ cub ...` in cyan on stdout with their exact effect, `cub agent card` displays explicit `● ConfigHub ON / ○ OFF / ⛔ HALTED` status plus every AppConfig, attached Service, bound Sandbox, and active lock, and `cub agent halt` stops every active agent session immediately.

---

## Part II · Architectural Principles (How the System Guarantees It)

### A1. One Product, One CLI, One API — Smooth Flow from Zero to Cloud
ConfigHub scales continuously across two axes without forcing a rewrite or a tool switch:
- **Runtime axis:** **Zero Hub** (`<7 MB` offline MIT binary on a laptop) → optional offline **Local Hub** (`cub server local up`, self-contained solo evaluation with no SaaS) → **Cloud Hub** (`cub auth login`, hosted or self-hosted) → Enterprise **AI Operations Factory**.
- **Organizational axis:** **Individual** → **Team** → **Organization**.

Every stage speaks one CLI (`cub`) and one conceptual API (`Space`, `Unit`, `Variant`, `ChangeOrder`). Developer ergonomics are MIT open source; commercial tiers begin where state and authority cross machines, teammates, or production fleets.

### A2. Operational Memory Is Distinct from Code and Chat Context
AI workflows involve six distinct kinds of context with different lifetimes and authority rules:
1. **Session** (*what was I asked?*) — agent transcripts, Entire checkpoints.
2. **Workspace** (*what am I experimenting with?*) — Git repos, worktrees, ephemeral sandboxes.
3. **Work** (*what is outstanding?*) — Linear, Jira, Beads.
4. **Execution** (*where did step 47 stop?*) — Temporal, Hatchet.
5. **Operational Memory** (*what should run, where, why, under what constraints, and what actually happened?*) — **ConfigHub** + live systems.
6. **Collective Knowledge** (*what did we learn for next time?*) — starters, skills, and enforceable policy rules.

ConfigHub owns **Operational Memory** and coordinates with the other layers via stable IDs (`session_id`, ChangeOrder ID, commit SHA, workflow ID) rather than co-locating chat logs or duplicating task trackers. An agent can forget its entire conversation; production still has to run safely.

### A3. Spaces Are Namespaces and Variants — Not OS Sandboxes
A **Space** is a logical namespace and **Variant** (`base`, `preview`, `staging`, `prod`, `eu-west`):
- **Locally in Zero Hub:** A Space is an **insecure scope** — a local namespace stored outside Git (`~/.confighub/agent-changes/`) providing shared operational memory, field locks, and pre-write hooks across fresh chats and sibling worktrees. It does **not** provide OS/kernel isolation.
- **On a Hub (Local or Cloud):** That exact same Space becomes a cryptographic **RBAC and authority boundary** enforced server-side (scoped Ed25519 `ServiceAccount` keys, server-enforced field guards, real `HTTP 403` on unauthorized writes or prod self-approval).
- **Spaces are Variants:** Environments, regions, tenants, and previews are modeled as Spaces connected by explicit lineage (`base → staging → prod`) rather than copy-pasted directories that drift silently.

### A4. Spaces Bind to Real Sandboxes
OS, filesystem, process, and network isolation belong to **real Sandboxes** (`nono`, Coder, Daytona, Dev Containers, Docker, Firecracker).
- A **Sandbox** is disposable compute. Destroy and recreate it anytime.
- A **Space** binds to one or more Sandboxes (`--in nono | coder:WS | daytona:SB`, or `CONFIGHUB_SPACE` + `cub agent pull-locks`). Tuned settings, locks, and recorded reasons survive sandbox deletion, and fresh containers inherit live Space locks at boot.

### A5. AppConfigs and Service Bindings Live Inside Spaces; Raw Secrets Stay External
- **Inside a Space (as versioned Units):** Structured **AppConfigs** (`.env`, `AppConfig/YAML`, TOML, JSON/JSONC, Kubernetes/Helm manifests), field locks, policy guards, and **non-secret Service bindings / references** (Vercel projects, Stripe mode, Supabase branch refs, Kubernetes `ExternalSecret` / CSI refs).
- **Attached to a Space (external):** **Services** (databases, payment APIs, cloud hosts, Vault, AWS Secrets Manager, 1Password, Doppler) attach to a Space to create governed **Access** — test-mode or read-only brokered proxies in preview/staging (refusing `sk_live_*` at boot), and approval-gated live bindings in production. Raw secret values stay external.

### A6. Deterministic Holds Over Prompt Wishes
Advisory prose in `CLAUDE.md` or `AGENTS.md` fails under context compaction, across sibling worktrees, and under conflicting prompts. ConfigHub enforces operational boundaries **mechanically**: sub-20 ms local pre-write holds and field locks (`cub agent lock`), boot-time live-key refusal, and server-side RBAC (`proposer != approver`) returning `HTTP 403`. Trust boundaries stay candid: hard production enforcement always pairs credential separation with Hub-side authority.

### A7. Promotions Compound in Two Loops (Inner Variant Promotion + Outer Lesson Promotion)
- **Inner Loop — Space-to-Space Variant Promotion:** Changes move across Variant Spaces (`preview → staging → prod`, or `base → fleet`) via **revision-pinned** `ChangeOrder`s and `ChangeSet`s. Promotions preserve local locks and overrides, reject stale approvals if live head moved, and enforce **agents propose; humans or policy approve production**.
- **Outer Loop — Lesson-to-Fleet Promotion:** Every incident, override, or discovered exception promotes upward — locally via `cub agent lock` and `cub agent starter --save`, and across fleets via `vet-cel` rules whose **reach across existing Spaces is explicitly tracked and verified** (`cub space update --refresh-triggers`).

### A8. Delivery-Neutral and Additive — Keep Your Stack
ConfigHub owns operational memory and write-plane authority cleanly **above** whichever reconciler or deployer you already use: Git, Flux, Argo CD, Sveltos, Terraform, Temporal, Vercel, Fly.io, Cloudflare, Heroku, or Kubernetes 1.36+ OCI Image Volumes (`cub bundle`). Every step is additive and reversible.

---

## Part III · Muscle-Memory Map: Principles → `cub agent`

| Principle | Enacted directly in `cub` (`v0.99.104`) |
|---|---|
| **U1 · Rehearse safely** | `cub agent test` · `cub agent story 3-agents [--from-repo .]` · `cub agent preview --set ...` · `cub agent undo --dry-run` |
| **U2 · Blueprints & handoffs** | `cub agent starter --save` / `apply` (`confighub.starter.yaml`) · `cub agent share --mode test --proxy` / `join` · `cub agent changes --export-md` · `review@v0` |
| **U3 · Plain English in, visible `cub` out** | Cyan `❯ cub ...` stdout echoes · `cub agent card` (`● ON / ○ OFF / ⛔ HALTED`) · `cub agent halt` / `resume` |
| **A1 · One CLI, Zero → Cloud** | Single `<7 MB` `install.sh` · `cub agent push --cloud` (or optional `--local`) · progressive full `cub` download |
| **A2 · Operational memory ≠ code/chat** | `cub agent why <KEY>` · `cub agent changes [--verify]` · stored outside Git at `~/.confighub/agent-changes/` |
| **A3 · Spaces = namespaces & variants** | `cub agent card` (`Space` + `variants` lineage) · `cub agent preview --staging\|--production` · Hub RBAC Spaces |
| **A4 · Spaces bind to real sandboxes** | `cub agent claude --in nono\|coder:WS\|daytona:SB` · `cub agent sandbox nono -- CMD` · `cub agent pull-locks` |
| **A5 · AppConfigs inside; Services attach** | `cub agent card` (`appconfigs` vs. `services` vs. `sandbox`) · `cub agent connect vercel stripe` · `cub secret list` |
| **A6 · Deterministic holds > prompt wishes** | `cub agent lock <KEY> --reason "..."` · `PreToolUse` (~7 ms) · `cub agent require-approval` (`HTTP 403`) |
| **A7 · Two-Loop Promotions** | **Inner:** `cub agent push` → `cub variant approve --change-order` → `cub agent deliver` · **Outer:** `cub agent lock` → `cub agent starter --save` → `cub space update --refresh-triggers` |
| **A8 · Keep your stack** | `cub agent inventory` · `cub agent drift` · `cub agent why KEY --vercel preview` · `cub bundle` |

---

## Quick Reference: What Is What

| Concept | What it is | What it is NOT |
|---|---|---|
| **Space** | Durable operational namespace & Variant (insecure scope locally; RBAC authority boundary on a Hub) | Not an OS/kernel sandbox; not a Git repo; not a chat transcript store |
| **Variant** | A Space positioned in promotion lineage (`base → preview → staging → prod`, or per-region/tenant) | Not an untracked copy-pasted folder |
| **Sandbox** | Disposable compute & OS isolation (`nono`, Coder, Daytona, Dev Container, Docker) bound to a Space | Not the durable home for settings, locks, or operational reasons |
| **AppConfig** | Structured application & deployment config (`.env`, YAML, TOML, JSON/JSONC, K8s) stored as Units inside a Space | Not raw hardcoded production credentials |
| **Service & Access** | External runtime or secret store attached to a Space via non-secret bindings/refs + scoped credentials or capped proxies | Not raw `.env` files pasted in Slack or ambient admin tokens in agent shells |
| **Blueprint (`Starter`)** | Versioned `confighub.starter.yaml` promoting secret-free defaults, stack bindings, and lock reasons across repos and teams | Not a private `.env` copy |
| **Promotion** | Revision-pinned ChangeOrder/ChangeSet movement across Variant Spaces (Inner Loop) and verified rule/blueprint propagation (Outer Loop) | Not blind `kubectl apply` or silent overwrite of local exceptions |

---

*Related:* [Developer Intro (`intro.md`)](intro.md) · [Capabilities, Tiers & Limits (`capabilities.md`)](capabilities.md) · [Trust & Security Model (`trust.md`)](trust.md) · [CLI Reference (`reference.md`)](reference.md)
