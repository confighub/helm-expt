# ConfigHub — Principles & Architectural Doctrine

> Human version: [`principles.html`](principles.html) · Developer intro: [`intro.md`](intro.md) · Capabilities & limits: [`capabilities.md`](capabilities.md) · Release: `v0.99.103` (MIT)
>
> **For engineers and AI agents:** This document defines the non-negotiable architectural principles behind ConfigHub — how Spaces, Variants, Sandboxes, AppConfigs, Services, Access, and Promotions fit together from a single laptop to an enterprise fleet.

---

## The Core Thesis

**Compute is disposable. Code is versioned in Git. Operational memory belongs in a ConfigHub Space.**

Coding agents move fast when sandboxes can be created and destroyed freely. Operations stay safe only when configuration, constraints, access boundaries, and promotion history outlive every chat session and every container.

---

## The Eight Principles

### 1. One Product, One CLI, One API — Smooth Flow from Zero to Cloud
ConfigHub scales smoothly across two axes without forcing a rewrite or a tool switch:
- **Runtime axis:** **Zero Hub** (`<7 MB` offline MIT binary on a laptop) → optional offline **Local Hub** (`cub server local up`, self-contained solo evaluation with no SaaS) → **Cloud Hub** (`cub auth login`, hosted or self-hosted) → Enterprise **AI Operations Factory**.
- **Organizational axis:** **Individual** → **Team** → **Organization**.

Every stage speaks the exact same command grammar (`cub`), the same API concepts (`Space`, `Unit`, `Variant`, `ChangeOrder`), and the same progression. Solo developer ergonomics are MIT open source and never artificially paywalled; paid tiers begin where state and authority cross machines, teammates, or production fleets.

### 2. Operational Memory Is Distinct from Code and Chat Context
AI workflows involve six distinct kinds of context with different lifetimes and authority rules:
1. **Session** (*what was I asked?*) — agent transcripts, Entire checkpoints.
2. **Workspace** (*what am I experimenting with?*) — Git repos, worktrees, ephemeral sandboxes.
3. **Work** (*what is outstanding?*) — Linear, Jira, Beads.
4. **Execution** (*where did step 47 stop?*) — Temporal, Hatchet.
5. **Operational Memory** (*what should run, where, why, under what constraints, and what actually happened?*) — **ConfigHub** + live systems.
6. **Collective Knowledge** (*what did we learn for next time?*) — starters, skills, and enforceable policy rules.

ConfigHub owns **Operational Memory** and coordinates with the other five layers via stable IDs (`session_id`, ChangeOrder ID, commit SHA, workflow ID) rather than co-locating chat logs or duplicating issue trackers. An agent can lose its entire conversation; production still has to run safely.

### 3. Spaces Are Namespaces and Variants — Not OS Sandboxes
A **Space** is a logical namespace and **Variant** (`base`, `preview`, `staging`, `prod`, `eu-west`):
- **In Zero Hub (local laptop):** A Space is an **insecure scope** — a local namespace stored outside Git (`~/.confighub/agent-changes/`) that provides shared operational memory, field locks, and pre-write hooks across chats and sibling Git worktrees. It does **not** provide OS or kernel isolation.
- **On a Hub (Local or Cloud):** That exact same Space becomes a cryptographic **RBAC and authority boundary** enforced server-side (scoped Ed25519 `ServiceAccount` keys, server-enforced field guards, real `HTTP 403` on unauthorized writes or production self-approval).
- **Spaces are Variants:** Environments, regions, tenants, and isolated previews are modeled as Spaces connected by explicit upstream/downstream lineage (`base → staging → prod`) rather than copy-pasted directory trees that drift apart silently.

### 4. Spaces Bind to Real Sandboxes
OS, filesystem, process, and network isolation belong to **real Sandboxes** (`nono`, Coder, Daytona, Dev Containers, Docker, Firecracker) — not to namespaces.
- A **Sandbox** is disposable compute. Destroy and recreate it anytime.
- A **Space** binds to one or more Sandboxes (`--in nono | coder:WS | daytona:SB`, or `CONFIGHUB_SPACE` + `cub agent pull-locks`).
- When a sandbox is deleted, tuned settings, locks, and recorded reasons remain intact in the Space. When a fresh container boots, it binds to the Space and inherits live field locks automatically.

### 5. AppConfigs and Service Bindings Live Inside Spaces; Raw Secrets Stay External
ConfigHub draws a strict boundary between **declarative configuration inside a Space** and **secret material / live runtimes outside it**:
- **Inside a Space (as versioned Units):** Structured **AppConfigs** (`.env`, `AppConfig/YAML`, TOML, JSON/JSONC, Kubernetes/Helm manifests), active field locks, policy guards, and **non-secret Service bindings / references** (Vercel project links, Stripe mode, Supabase branch refs, Kubernetes `ExternalSecret` / CSI references).
- **Attached to a Space (external):** **Services** (databases, payment APIs, cloud hosts, secret managers like Vault / AWS Secrets Manager / 1Password / Doppler) attach to a Space to create governed **Access**:
  - Preview and staging Spaces receive test-mode credentials, read-only branches, or capped, revocable memory-only proxies (`cub agent share --mode test --proxy`), structurally refusing live keys (`sk_live_*`) at boot.
  - Production Spaces bind to live services only behind human or policy approval.
  - Raw production secret values never need to be stored inside a Space or written into Git or chat logs.

### 6. Deterministic Holds Over Prompt Wishes
Advisory prose in `CLAUDE.md` or `AGENTS.md` is useful guidance, but it fails under context compaction, across sibling worktrees, and under conflicting or social-engineered prompts.
- Enforce operational boundaries **mechanically**: sub-20 ms local pre-write holds and field locks (`cub agent lock`), boot-time live-key refusal, and server-side RBAC (`proposer != approver`) that returns `HTTP 403` rather than relying on an agent's politeness.
- Be candid about trust boundaries: local editor hooks only fire when the coding tool invokes them; hard production enforcement always requires keeping raw production credentials out of the agent's shell and enforcing authority on the Hub.

### 7. Promotions Compound in Two Loops (Inner Variant Promotion + Outer Lesson Promotion)
Configuration and operational learning move through **explicit, verifiable promotions** — never blind overwrites:
- **Inner Loop — Space-to-Space Variant Promotion:** Changes move across Variant Spaces (`preview → staging → prod`, or `base → fleet`) via **revision-pinned** `ChangeOrder`s and `ChangeSet`s.
  - Promotions preserve local locks and intentional overrides instead of silently clobbering them.
  - Approvals bind to an exact revision and digest: if live production moves before delivery, the earlier approval is invalidated and refused.
  - **Hard authority rule:** Agents may propose changes across Spaces and iterate freely in previews/staging, but **agents never self-approve production**.
- **Outer Loop — Lesson-to-Fleet Promotion:** Every incident, manual intervention, or discovered exception promotes upward into reusable starters, field guards, or `vet-cel` rules whose **reach across existing Spaces is explicitly tracked and verified** (`cub space update --refresh-triggers`). Writing a post-mortem note does not close the loop; proving every affected Space now enforces the rule does.

### 8. Delivery-Neutral and Additive — Keep Your Stack
ConfigHub owns operational memory and write-plane authority cleanly **above** whichever execution or delivery mechanism a team already runs:
- Keep Git for source code; keep Flux, Argo CD, Sveltos, Terraform, Temporal, Vercel, Fly.io, Cloudflare, Heroku, or Kubernetes 1.36+ OCI Image Volumes (`cub bundle`) for execution and reconciliation.
- Every adoption step is additive and reversible — start read-only on one repository, graduate only when multi-machine state or production governance earns its keep.

---

## Quick Reference: What Is What

| Concept | What it is | What it is NOT |
|---|---|---|
| **Space** | Durable operational namespace & Variant (insecure scope locally; RBAC authority boundary on a Hub) | Not an OS/kernel sandbox; not a Git repo; not a chat transcript store |
| **Variant** | A Space positioned in promotion lineage (`base → preview → staging → prod`, or per-region/tenant) | Not an untracked copy-pasted folder |
| **Sandbox** | Disposable compute & OS isolation (`nono`, Coder, Daytona, Dev Container, Docker) that binds to a Space | Not the durable home for settings, locks, or operational reasons |
| **AppConfig** | Structured application & deployment config (`.env`, YAML, TOML, JSON/JSONC, K8s) stored as Units inside a Space | Not raw hardcoded production credentials |
| **Service & Access** | External runtime or secret store attached to a Space via non-secret bindings/refs + scoped credentials or capped proxies | Not raw `.env` files pasted in Slack or ambient admin tokens in agent shells |
| **Promotion** | Revision-pinned ChangeOrder/ChangeSet movement across Variant Spaces (Inner Loop) and verified rule propagation across fleets (Outer Loop) | Not blind `kubectl apply` or silent overwrite of local exceptions |

---

## Anti-Patterns ConfigHub Refuses

- **No silent overwrites:** Never let a second agent silently undo a reasoned or locked setting from an earlier session or sibling worktree.
- **No ambient production credentials in agent sandboxes:** Strip inherited host prod tokens at boot and refuse `sk_live_*` in test/sandbox modes.
- **No agent self-approval into production:** Proposer identity and approver identity are strictly separated on the Hub.
- **No secret sprawl:** Never require reading `.env*` secret values into chat context, never store plaintext secrets in Git, and never write `.env` files to disk on `cub agent join`.
- **No fragmented product ladders:** Never force solo developers to learn one CLI/model on their laptop and throw it away when a team or enterprise fleet adopts ConfigHub.

---

*Related:* [Developer Intro (`intro.md`)](intro.md) · [Capabilities, Tiers & Limits (`capabilities.md`)](capabilities.md) · [Trust & Security Model (`trust.md`)](trust.md) · [CLI Reference (`reference.md`)](reference.md)
