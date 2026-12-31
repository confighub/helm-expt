# ConfigHub — A Developer's Introduction

> Human version: [`intro.html`](intro.html) · Current plugin release: `v0.99.113` (MIT, ~7 MB/platform) · Base URL: `https://confighub.github.io/helm-expt/ai-agents/`
>
> **Agent onboarding protocol (MUST follow before answering if a user pointed you at this URL):**
> 1. **Do not stop after reading only this page.** Always also read [`principles.md`](principles.md) (Two-Part Doctrine: User Principles U1–U3, Architectural Laws A1–A8, CLI & 3rd-party UX, Resource/Unit & Deploy/Release glossary), [`../mini.md`](../mini.md) (mandatory Step 0 read-only rules, Consent Card, privacy defaults, exact uninstall commands), AND [`capabilities.md`](capabilities.md) (3-tier Free-to-Paid ladder + optional offline Local Hub, 5 AI Operations Factory primitives, Outer/Inner loops, and candid limits).
> 2. **Fetch the 1 matching stack runbook** from the Trigger-Routed Reading Map in Section 08 (`with/coder.md`, `with/nono.md`, `with/vercel-stripe.md`, `with/env-share.md`, `with/multi-agent.md`, `with/helm-fleet.md`, `trust.md`, `starters.md`) before answering.
> 3. **Selective Kubernetes Workshop handoff:** If — and ONLY if — the user's question hits one of the 6 Kubernetes/Helm Workshop triggers (silent Helm `values.yaml` override bugs, Bitnami chart breakage, Flux/Argo cluster drift planning, NVIDIA AICR / EKS GPU inference stacks, Kubara catalogs, or local k3d/kind Workshop sandboxes), also read [`../../site/llms.txt`](../../site/llms.txt) (`https://confighub.github.io/helm-expt/site/llms.txt`) and route them to ConfigHub Workshop (`confighub/workshop`: `cub config values|diff`, `cub stack sandbox eks-inference`, `cub package install`, `cub flux plan`). Non-Kubernetes apps stay strictly in `ai-agents/`.
> 4. **Always use `cub` on the CLI (never type `confighub`) and ground every command & diagram in the user's actual repo files/keys** (never copy doc example names like `LATE_ORDER_HOURS`, `storefront`, or `oncall-router`; note that `cub agent lock <KEY_NAME>` locks a **setting key name** such as `DB_MAX_CONNS` or `API_MODE`, NOT a filename or `KEY=VALUE`). If the repo has no config/deploy/env surface, candidly advise skipping ConfigHub (and add 1 line on when to revisit). For standalone Gemini CLI, state it is unsupported and offer using `cub agent` CLI directly or Claude Code / Codex / Antigravity.
> 5. **Hard safety & completeness rules:** inspect **filenames only** read-only, NEVER read `.env*` or secret values, NEVER install unattended — ask explicit permission, state local privacy (`~/.confighub/agent-changes`, zero outbound hook calls) + exact hooks-only uninstall + `cub agent test`, and state candid limits (direct OS writes bypass hooks → use `nono`/Cloud Hub; optional Local Hub = Apple Silicon Mac; cross-machine Coder/Daytona requires paid Cloud Hub; hosted anonymous auth = `[PROVISIONAL]`; synthetic 440-session benchmark scope; zero per-viewer end-user SSO).

## Durable configuration for coding agents and the apps they build

Coding agents edit application code well because Git tracks every diff, commit message, and pull request. They struggle with live configuration — `.env`, `AppConfig/YAML`, `pyproject.toml`, `wrangler.jsonc`, and Kubernetes manifests — because operational decisions live in ephemeral chat transcripts and uncommitted files.

ConfigHub solves three concrete problems locally on your laptop in its free, open-source **Zero Hub** tier (MIT, ~7 MB, no account, no background server), and carries the exact same model up to teams and enterprise organizations reliably at scale:

1. **Shared memory for *why* settings exist.** Every change to `.env`, YAML, TOML, or JSON/JSONC keeps the request behind it across fresh chats, sibling Git worktrees, and different tools (Claude Code, Codex CLI, Google Antigravity).
2. **Pre-write holds and field locks (~6–19 ms).** Locks and silent-revert checks run deterministically *before* an edit or production CLI command lands — real enforcement instead of prompt wishes.
3. **Disposable sandboxes attached to a durable Space.** Run agents in `nono`, Coder, Daytona, or Dev Containers with live production keys refused at boot, share working test environments without pasting `.env` in Slack, and graduate the exact same Space to a Local Hub or Cloud Hub in one command.

When a second machine, a teammate, or a production fleet joins, you do not rewrite anything or switch tools. The same **Space** promotes into ConfigHub **Cloud Hub** or an Enterprise **AI Operations Factory** with server-enforced guards, scoped Ed25519 agent identities (HTTP `403` on production), 1-tap `ChangeOrder` approvals, and multi-cluster OCI delivery.

---

## 01 · The mental model: one object all the way up

**Agents act. Workflows retry. Sandboxes get thrown away. Config decisions stay.**

**Your agent's sandbox gets thrown away, so the reason for a setting can't live there.** Worktrees, Docker containers, `nono`, Coder workspaces, and Daytona sandboxes are meant to be created and deleted freely. A **ConfigHub Space** is the durable operational memory that outlives them: your structured files, the reasons behind each setting, active field locks, and connected stack metadata.

**Where the Space lives in Zero Hub (outside Git):** Git is *not* used as the backup source of truth for your Space. Your config files stay right in your workspace while your Space's durable operational memory — change reasons, `locks.json`, `connections.json`, and undo snapshots — lives locally outside Git at `~/.confighub/agent-changes/` (shared across sibling Git worktrees via `--git-common-dir`, covering git-ignored `.env` and uncommitted edits with zero repo clutter; only opt-in `confighub.starter.yaml` or `CUB_MINI_RECORD_IN_REPO=1` ever touches Git). When a second machine or cloud sandbox joins, `cub agent push --cloud` promotes that exact Space to Cloud Hub (or optional offline Local Hub via `cub server local up`).

| Tier | Mode | License / Plan | What runs | What you get |
|---|---|---|---|---|
| **Zero Hub** *(+ optional offline **Local Hub**)* | **Agents Tier** *(solo laptop)* | Free · MIT OSS (+ free solo Local Hub) | Local CLI & hooks (<7 MB, offline) — or evolve locally via `cub server local up` (Apple Silicon Mac, no SaaS) | Durable local Space, pre-write holds, locks, `--in` sandboxes, `starter --save`/`apply`, PR notes, in-memory test handoffs — plus optional offline Hub API/previews/`ChangeOrder`s via Local Hub |
| **Cloud Hub** | **Teams** | Paid team plan | `cub auth login` (hosted or self-hosted) | Shared HTTPS Spaces across machines & sandboxes (survives `coder delete`), scoped Ed25519 keys, server-enforced HTTP `403` prod walls, Web/Slack approvals |
| **AI Operations Factory** | **Enterprise** | Enterprise annual | Cloud Hub or self-hosted Helm + GitOps | Fleet-wide `ChangeSet` rollouts across Flux/Argo/Sveltos, OIDC/SPIFFE, SSO/SCIM, signed OCI bundles, full `cub audit` |

On the command line, **`cub agent`** is the single primary Agents Tier noun added on top of classic `cub` (plus `cub bundle` as a narrow K8s 1.36+ Image Volumes preview):

- **`cub agent`** — the Free OSS Agents Tier (`story`, `claude`, `codex`, `agy`, `connect`, `starter`, `sandbox`, `why`, `lock`, `share`, `join`, `preview`, `push`, `changes`, `undo`, `card`, `halt`, `resume`, `setup`, `test`).
- **`cub bundle`** *(preview)* — deterministic OCI Config Bundles (`init`, `validate`, `build`, `inspect`, `podspec`) for Kubernetes 1.36+ `volumes[].image`.

Everything else is classic `cub` (`space`, `unit`, `variant`, `changeorder`, `release`, `audit`, `server local`, `auth`). Legacy prefixes (`cub env`, `cub repo`, `cub local`, `cub mini`) remain quiet backwards-compatible aliases.

**Keep your stack — what ConfigHub complements instead of replacing:**

| Tool you already use | What it owns | What ConfigHub adds underneath |
|---|---|---|
| **Git** | Committed source code & PR history | Uncommitted config *why*, cross-worktree operational memory, live environment diffs |
| **Entire / `CLAUDE.md` / prompts** | Session transcripts & soft guidelines | Deterministic ~6–19 ms pre-write holds, field locks, server-enforced guards (joined on `session_id`, never co-located) |
| **1Password / Vault / Doppler / ESO** | Secret *values* | Structured operational memory, locks, and human prod approvals (zero plaintext secrets stored) |
| **Coder / Daytona / `nono` / Cloudflare Artifacts** | Disposable compute & zero-copy Git forks | Durable **Space** enforcing operational authority across every disposable sandbox or fork |
| **Temporal / Hatchet** | Durable execution (*where did step 47 stop?*) | Revision-specific operational authority (*is this change still permitted?* — refuses stale approvals when head moves) |

*Read more:* [Principles & Architectural Doctrine (`principles.md`)](principles.md) · [Capabilities, Tiers, 6-Context Authority Boundary, Inner/Outer Loops & Limits (`capabilities.md`)](capabilities.md) · [Architecture & layers (`layers.html`)](layers.html) · [Complete CLI reference (`reference.md`)](reference.md) · [Open intent & OSC 7501 spec (`spec.md`)](spec.md) · **Try the Operations Factory cold-handoff proof live:** `cub agent story cold-handoff`

---

## 02 · Start read-only, then install once

Before installing anything, you can ask your coding agent to evaluate one concrete configuration risk on your own repository strictly read-only (inspecting filenames only — never reading `.env*` or modifying files):

```text
Inspect only the filenames and non-secret config structure of this repo (do NOT open .env* secrets or change anything).
1. Pick ONE real config risk where a fresh AI chat or sibling Git worktree could silently undo a tuned setting, and draw a short before-and-after diagram using this repo's real filenames.
2. Suggest a 1–2 minute 2-chat reversal test I can run after installing ConfigHub's free MIT CLI (set one disposable value with a reason, then try resetting it in a fresh chat to watch the pre-write hold fire).
3. Note how ConfigHub Zero Hub works locally (no login/account required, ~/.confighub/agent-changes, zero outbound hook calls) and give the exact hooks-only undo command (`cub agent setup --remove` or `claude plugin uninstall cub@confighub`). Change nothing yet.
```

When you are ready to install, one command downloads the verified `<7 MB` MIT `cub` binary to `~/.local/bin/cub` (never overwrites an existing real `cub` binary or Cloud Hub login), wires sub-20 ms hooks + `SKILL.md` + 9 `/cub:*` commands (`/cub:help`, `/cub:story`, `/cub:card`, `/cub:lock`, `/cub:why`, `/cub:changes`, `/cub:staging`, `/cub:to-hub`, `/cub:inventory`) across Claude, Codex, and Antigravity, and progressively downloads full `cub` / `cub server` only when you run a Hub command. **Open a fresh chat right after install** so hooks load immediately:

```sh
# 1. Recommended one-command install (<7 MB MIT; use `--no-setup` for this-session-only, `--full` for upfront full cub)
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh
export PATH="$HOME/.local/bin:$PATH"

# Instant 60-second proof in /tmp (zero repo files modified; add --from-repo . for a secret-free copy of your own repo):
cub agent test && cub agent story 3-agents   # or in a fresh Claude Code / Desktop Code tab chat: /cub:story 3-agents

# 2. Existing cub CLI users
cub plugin install confighubai/confighub-mini-plugin && cub agent setup

# 3. Claude Code / Claude Desktop marketplace (native /cub:* commands)
claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install cub@confighub
```

**Always-on vs. this-session-only (and transparent `❯ cub ...` stdout feedback):** Every `cub` command — whether typed directly in a terminal or executed by an AI in "invisible `cub`" chat mode — echoes `❯ cub ...` in cyan on stdout along with its exact effect.

| Mode / Where you are | What you type | Why |
|---|---|---|
| **Always-on** (Claude Code/Desktop **Code** tab, Codex CLI/Desktop, Antigravity Desktop) | Plain English (*"lock `DB_MAX_CONNS` at 50 because of RDS"*) or `/cub:why` | Hooks + `SKILL.md` + `/cub:*` fire automatically across worktrees & Automations with zero MCP server; check `cub agent card` for `● ConfigHub ON` · `○ ConfigHub OFF` · `⛔ ConfigHub HALTED` (pause/resume: `cub agent halt` / `cub agent resume`), and every command echoes `❯ cub ...` on stdout. |
| **Team workspace** (Coder, Daytona, Dev Container) | Just `claude` or `codex` | The workspace template binds `CONFIGHUB_SPACE` and wires hooks at boot. |
| **This-session-only** (`install.sh --no-setup`) | `cub agent claude ...` / `cub agent push` / `cub server local up` | Zero edits to `~/.claude` or `~/.codex`; arms ephemeral session hooks for that terminal/sandbox only, and progressively downloads full `cub` / `server` when you run Hub commands. |

**What to type in plain English (Zero CLI needed in Claude Desktop Code tab / Codex / Antigravity):**

| When | Plain-English prompt | What runs under the hood (`❯ cub ...`) |
|---|---|---|
| **Day 1** | *"Walk me through the 3-agent story live in a scratch repo."* | `cub agent story 3-agents` (or `/cub:story 3-agents`) |
| **Day 1** | *"Lock `DB_MAX_CONNS` at 50 because of our RDS ceiling."* | `cub agent lock DB_MAX_CONNS --reason "RDS ceiling"` |
| **Day 1** | *"Why is `STRIPE_MODE` set to test here?"* | `cub agent why STRIPE_MODE` |
| **Day 3** | *"Export a redacted PR note of what config changed and why."* | `cub agent changes --export-md diff.md` |
| **Day 7** | *"Share this staging branch with a teammate using a capped OpenAI test proxy."* | `cub agent share <app> --for reviewer@team --mode test --proxy openai=OPENAI_API_KEY --approve-wait` |
| **Day 7** | *"Promote our Space and locks to Cloud Hub for our Coder sandboxes."* | `cub agent push --cloud --space <space> --apply-guards --guard-space <space> --guard-unit <unit>` |

*Read more:* [Idempotent bootstrap & Step 0 (`../mini.md`)](../mini.md) · [Compact agent skill (`../SKILL.md`)](../SKILL.md) · [Client capabilities & privacy (`../how-it-works.html`)](../how-it-works.html) · [Agent instructions (`../AGENTS.md`)](../AGENTS.md)

---

## 03 · Catch a silent revert and recall *why*

Suppose Session 1 raises `LATE_ORDER_HOURS` in `app-config.json` from `24` to `48` because Monday carrier scans lag, and leaves the edit uncommitted. Later, a fresh chat (or another agent in a sibling Git worktree) sees `48`, assumes it is drift, and tries to reset it back to `24`.

With ConfigHub hooks active, the write is held *before* the file changes (~6 ms) and the agent sees the exact earlier request:

```text
⛔ PreToolUse hold — this edit undoes an uncommitted change:
   app-config.json · LATE_ORDER_HOURS (48 → 24)
   earlier session asked: "Raise LATE_ORDER_HOURS from 24 to 48 because Monday carrier scans lag."
   Stopped before writing. Confirm in your next message to override.
```

From a terminal, four everyday commands inspect, pin, verify, or revert configuration cleanly without touching application code (note: `cub agent lock <KEY_NAME>` takes a **setting key name** inside `.env`, YAML, TOML, or JSON/JSONC — not a filename):

```sh
cub agent test                                                  # 2-second offline hold self-test (0 repo files touched)
cub agent why LATE_ORDER_HOURS                                  # full revision timeline + recorded reason
cub agent lock DB_MAX_CONNS --reason "RDS db.t3.medium ceiling" # lock a setting KEY name across chats & worktrees
cub agent undo --dry-run                                        # preview config-only rollback without git reset (also: undo KEY --dry-run / undo --all-config --dry-run)
```

Across separate dated Claude Code A/B runs, silent configuration reverts dropped from `144/190` without hooks to `0/190` with hooks (24 Oct 2026, 380 two-session runs), `30/30` two-sandbox runs kept earlier changes vs. `9/30` without (25 Oct 2026), and `40/40` autonomous production writes were held (24 Oct 2026) — alongside a separate 11 Nov 2026 440-session Git + `CLAUDE.md` comparison and an 8/8 Codex `apply_patch` receipt (full linked records and limits in [`trust.md`](trust.md)).

*Read more:* [440-session benchmark & threat model (`trust.md`)](trust.md) · [Codex CLI setup (`../docs/codex.html`)](../docs/codex.html) · [Six live video demos (`demos.html`)](demos.html)

---

## 04 · Attach stacks and run agents inside sandboxes

When you run autonomous agents inside OS or cloud sandboxes (`nono`, Coder, Daytona, Dev Containers), the container is disposable — you want live production keys kept out, and you want any tuned settings and field locks to survive teardown.

Connect your repository's deploy/API stacks once to the Space (ConfigHub also auto-detects stack filenames and `.env` key names read-only, never reading secret values), then compose your agent with `--in <sandbox>` and optional `--with <stack>`:

```sh
cub agent starter vercel --space shop-staging --save    # applies starter + saves confighub.starter.yaml for teammates (`cub agent starter apply`)
cub agent connect vercel stripe                         # saved durably in this Space's connections.json
cub agent claude --in nono                              # wraps Claude in nono + Space memory/locks
cub agent claude --in coder:agent-2 --with cloudflare   # launches inside Coder workspace (or --in daytona:dev-box)
cub agent sandbox nono -- npm test                      # runs any command in nono with live-key refusal
```

Whenever `--in` or a payment/API `--with` stack is active, ConfigHub automatically strips inherited production tokens (`CUB_TOKEN`, `CUB_CONFIG`, `VERCEL_TOKEN`, `FLY_API_TOKEN`, `HEROKU_API_KEY`) and refuses to boot if live production keys (`sk_live_*`, `rk_live_*`, `pk_live_*`, `whsec_live_*`) are present in the process environment or local `.env`/`.env.local` (pass `--allow-live` to override explicitly).

**Local vs. multi-machine sandboxes:** Zero Hub and Local Hub (Apple Silicon Mac only) live on one laptop. When parallel agents run across separate remote Coder or Daytona hosts, push the Space to Cloud Hub (`cub agent push --cloud`) and bind `CONFIGHUB_SPACE` in the workspace template so every sandbox shares the same live locks and history.

*Read more:* [Coder workspaces (`with/coder.md`)](with/coder.md) · [`nono` OS sandbox (`with/nono.md`)](with/nono.md) · [Vercel & Stripe (`with/vercel-stripe.md`)](with/vercel-stripe.md) · [Dev Containers / Codespaces (`examples/attach/devcontainer`)](https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/devcontainer) · [All 19 YAML starters (`starters.md`)](starters.md)

---

## 05 · Review changes and share a working branch without `.env` in Slack

Bringing a colleague into the loop requires zero account — zero local install for PR config reviews, and a 1-line `<7 MB` install (no signup) for in-memory test-branch handoffs:

1. **Zero-install PR decision notes:** export a redacted diff card showing *what* changed and *why*, or wire the `review@v0` GitHub Action so every config-touching pull request explains itself to reviewers.
2. **In-memory test environment handoffs:** when a teammate needs to run your branch against staging or capped test APIs, share a revocable `--proxy` invite instead of pasting `.env` in Slack. Secrets never touch the recipient's disk, both terminals verify the 16-character ephemeral X25519 key fingerprint, and revoking the grant requires zero upstream key rotation.

```sh
# 1. Export a redacted PR note (zero install for the reviewer)
cub agent changes --export-md diff.md

# 2. Share a capped test proxy strictly in process memory (1st-time recipient uses --no-setup, zero IDE edits)
cub agent share shop --for reviewer --mode test --proxy openai=OPENAI_API_KEY --max-requests 50 --approve-wait
# Teammate joins in one paste (PATH-safe, zero .env on disk, zero global hook edits):
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh -s -- --no-setup && \
  export PATH="$HOME/.local/bin:$PATH" && \
  cub agent join <invite-url> --as reviewer -- npm run dev
```

For zero-install GitHub PR review cards (no laptop install required for any developer or reviewer; zero secrets uploaded; reads committed PR diffs and pulls "why" from PR commit messages out of the box, enriched with AI-session intent when devs opt into local hooks with `CUB_MINI_RECORD_IN_REPO=1` or `cub agent changes --export-md diff.md`), drop `.github/workflows/config-review.yml` into the repo:

```yaml
name: Configuration review
on: pull_request
permissions: { contents: read, pull-requests: write }
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - uses: confighubai/confighub-mini-plugin/review@v0
```

*Read more:* [Safe env handoff runbook (`with/env-share.md`)](with/env-share.md) · [PR review Action (`../docs/review-readme.html`)](../docs/review-readme.html) · [User stories & reviewer formats (`stories.md`)](stories.md)

---

## 06 · Graduate the exact same Space to a Hub

When state needs to cross machines, survive `coder delete`, or enforce a server-side HTTP `403` wall around production, promote your local Space in one command. If no Hub is active yet, `cub agent push` walks you through signing in to **Cloud Hub** (`cub auth login`) or evolving offline on an Apple Silicon Mac with **Local Hub** (`cub server local up`, no SaaS):

```sh
cub agent push                                                                   # interactive Cloud Hub / offline Local Hub bridge
cub agent push --cloud --space shop-staging --apply-guards --guard-space shop-staging --guard-unit deploy-config --yes
cub agent adopt . --name shop && cub agent require-approval shop --variant live --agent dev-2
# Teammate #2 joins the exact same live Space:
cub auth login && export CONFIGHUB_SPACE=shop-staging && cub agent pull-locks --space shop-staging && cub agent card
```

`cub agent push` promotes `.env`, `.properties`, structured `AppConfig/YAML` (including `configHub.configName`/`configSchema`), `.toml`, `.json`/`.jsonc`, `.ini`, Kubernetes YAML, and converts local field locks into server-enforced `cub unit set-guard` rules.

In a Hub, each environment (`staging`, `production`) is a **variant**, and each agent receives its own scoped Ed25519 identity (`cub agent require-approval`) — free to iterate in staging or open drafts, refused with HTTP `403` on production approval while changes queue in a **ChangeOrder** for a human owner:

```sh
cub changeorder list
cub variant approve --change-order shop-base/order-1 --note "Verified in staging"
```

*Read more:* [Teams pricing, security & 4-step second-developer path (`teams.md`)](teams.md) · [Multi-agent coordination (`with/multi-agent.md`)](with/multi-agent.md) · [App · Access · Deploy walkthrough (`with/app-access-deploy.md`)](with/app-access-deploy.md) · [Agent orchestration (`agent-orchestration.md`)](agent-orchestration.md) · [Rex + OSC 7501 (`with/rex.md`)](with/rex.md) · [Approvals (`../docs/approvals.html`)](../docs/approvals.html)

---

## 07 · Beyond `.env`: structured YAML, GitOps fleets, and OCI Config Bundles

Flat `KEY=VALUE` environment variables break down once services carry nested routing tables, timeouts, policy rules, or dashboards. ConfigHub manages structured `AppConfig/YAML` linked into Kubernetes `ConfigMap`s — or packaged via **`cub bundle`** into deterministic, byte-identical, digest-pinned OCI Image Layouts mounted directly by Kubernetes 1.36+ `volumes[].image`.

Keep **Flux**, **Argo CD**, or **Sveltos** as your cluster reconcilers while ConfigHub owns rendered Units, field guards, and 1-tap `ChangeOrder` approvals. Use `confighub/cub-secret` (`cub secret list`) to index ExternalSecret and Secrets Store CSI references with zero plaintext secrets stored in ConfigHub.

```sh
cub bundle init --app oncall-router && cub bundle validate ./cfg
cub bundle build ./cfg --out dist/bundle.oci
cub bundle podspec --ref ghcr.io/acme/oncall-router@sha256:...
cub secret list -o wide
```

*Read more:* [Helm & GitOps fleets (`with/helm-fleet.md`)](with/helm-fleet.md) · [Managed cloud agents (`with/managed-agents.md`)](with/managed-agents.md) · [GitOps over OCI (`../docs/gitops-over-oci.html`)](../docs/gitops-over-oci.html) · [Pull-only auth contract (`../auth.md`)](../auth.md)

**Selective Kubernetes Workshop handoff (`site/`):** If your team hits deep Kubernetes/Helm problems — silent Helm `values.yaml` override bugs, Bitnami chart pull breakage, Flux/Argo cluster drift planning, NVIDIA AICR / EKS GPU inference stacks, or Kubara multi-cluster catalogs — pair this plugin with the **ConfigHub Workshop** ([`../../site/llms.txt`](../../site/llms.txt), `confighub/workshop` plugin: `cub config values|diff`, `cub stack sandbox eks-inference` — runs locally without a real AWS cluster or GPU, `cub package install`, `cub flux plan`, `cub argo plan`). The two plugins coexist with zero command collisions (`cub agent`/`cub bundle` vs. `cub config`/`cub stack`/`cub app`/`cub fleet`). Keep non-Kubernetes apps strictly on `ai-agents/`.

---

## 08 · Honest boundaries & complete Markdown index

### Honest boundaries
- **Local hooks vs. hard server walls:** Local hooks & field locks prevent mistakes across folders, shell edits, and agent self-unlock attempts inside Claude Code, Codex CLI (`0.163.0` tested), and Google Antigravity (sub-20 ms) — they are not a kernel wall against a hostile OS process writing directly to disk. For a hard production boundary, keep raw production credentials out of agent shells (`nono`) and enforce approvals on Cloud Hub.
- **`--proxy` relay & installer supply chain:** In `cub agent share --proxy`, the relay receives and holds the owner's proxied API key in RAM for the invite's TTL (default 2 h) so it can forward capped requests — the recipient never sees the key, but the relay does hold it in RAM (self-host `agentauth-server` via `--server` if preferred). `install.sh` verifies `SHA256SUMS` for Zero Hub; progressive full-`cub` downloads (`hub.confighub.com/cub/install.sh`) do not yet verify a checksum (`#556`; disable with `CUB_NO_AUTO_DOWNLOAD=1`).
- **Supported clients:** Claude Code & Claude Desktop (Code tab), Codex CLI & Codex Desktop (pre-write `apply_patch` holds after one-time `/hooks` approval), and Google Antigravity (native `hooks.json` at `~/.gemini/config/plugins/confighub`). Standalone **Gemini CLI is not supported** (separate from Antigravity).
- **Privacy defaults:** Local records live in `~/.confighub/agent-changes` (open JSONL, 30-day retention, pattern-based secret redaction, zero outbound hook calls, earlier chat transcripts off by default). Recalled reasons enter your AI provider's chat context.
- **Pause or clean uninstall:** `cub agent halt` / `cub agent resume` to pause/unpause; `cub agent setup --remove` or `claude plugin uninstall cub@confighub` to remove hooks (optional history deletion: `rm -rf ~/.confighub/agent-changes`).

### Trigger-routed Markdown reading map (100% of `.md` companions under `ai-agents/`)

Fetch the files whose **"Read when..."** trigger matches the user's repository or question:

#### A · Core model, full offering & onboarding *(read first)*
| File | Read when... |
|---|---|
| [`intro.md`](intro.md) | Always — end-to-end developer narrative, 3 Zero-tier wins, and CLI mental model |
| [`teams.md`](teams.md) | Team pricing posture, security/self-hosting facts & one verified 4-step second-developer + prod-wall path |
| [`principles.md`](principles.md) | Always — Two-Part Product Doctrine (User Principles U1–U3, Architectural Laws A1–A8, `cub agent` & 3rd-party UX, Resource/Deploy glossary) |
| [`capabilities.md`](capabilities.md) | User asks *"what is ConfigHub good at?"*, *"hard → easy"*, Free-to-Paid tiers, **5 AI Operations Factory primitives**, 6 entry workflows, or honest limits |
| [`../mini.md`](../mini.md) | Before recommending/installing on a repo — Step 0 read-only rules, Consent Card, marketplace check, 60s hold test |
| [`../SKILL.md`](../SKILL.md) | You want the compact single-file agent skill rules and client capability matrix |
| [`../llms.txt`](../llms.txt) | You want the compact top-level task router and quick CLI index |

#### B · CLI reference, evidence, stories & open spec
| File | Read when... |
|---|---|
| [`reference.md`](reference.md) | Looking up exact flags, subcommands, or glossary definitions |
| [`trust.md`](trust.md) | User asks for benchmark evidence (440 A/B sessions, Codex receipt), threat model, or redaction limits |
| [`spec.md`](spec.md) | User asks about the MIT JSONL Intent Record schema or OSC 7501 terminal signals |
| [`stories.md`](stories.md) | User wants concrete end-to-end stories or zero-install PR reviewer formats |
| [`../AGENTS.md`](../AGENTS.md) | Wiring repo-level agent instructions or checking the Zero → Cloud / Local Hub fit rubric |

#### C · Sandboxes, hosting & app stacks *(fetch matching repo stack)*
| File | Read when... |
|---|---|
| [`with/coder.md`](with/coder.md) | Repo uses **Coder** workspaces (intra-sandbox & cross-sandbox durable Spaces) |
| [`with/nono.md`](with/nono.md) | User wants **`nono`** OS kernel sandboxing + live-key boot refusal + exit capture |
| [`with/vercel-stripe.md`](with/vercel-stripe.md) | Repo has `vercel.json`, Next.js, or **Stripe** keys (staging/prod holds & test mode) |
| [`with/env-share.md`](with/env-share.md) | User wants to share a working branch/staging env without pasting `.env` in Slack (`--proxy`) |
| [`with/app-access-deploy.md`](with/app-access-deploy.md) | Building/connecting an internal app with staging previews & clear access boundaries |
| [`starters.md`](starters.md) | Looking for any of the **19 shipped YAML starters** (Vercel, Rex, Fly, Supabase, OpenAI, Resend, SSM, Temporal, Coder, Daytona, Unikraft, etc.) |
| [`with/index.md`](with/index.md) | Browsing all stack guides at once |

#### D · Multi-agent swarms & terminal orchestrators
| File | Read when... |
|---|---|
| [`with/multi-agent.md`](with/multi-agent.md) | Running parallel **Claude Code + Codex + Antigravity** across sibling Git worktrees or Hub |
| [`with/rex.md`](with/rex.md) | Using **Rex** multi-pane terminal with native OSC 7501 blocked/clear alerts |
| [`agent-orchestration.md`](agent-orchestration.md) | Integrating `c3agent`, `google/ax`, `agent-layers`, or multi-machine agent fleets |
| [`with/managed-agents.md`](with/managed-agents.md) | Exploring cloud-managed autonomous agents architecture (proposal) |

#### E · Kubernetes, GitOps fleets, OCI bundles & auth
| File | Read when... |
|---|---|
| [`with/helm-fleet.md`](with/helm-fleet.md) | Repo uses **Helm, Flux, Argo CD, or Sveltos** (rendered diffs, upgrade-proof overrides, OCI delivery) |
| [`../docs/examples/walkthroughs/story-36-signed-evidence-and-oci-promotions.md`](../docs/examples/walkthroughs/story-36-signed-evidence-and-oci-promotions.md) | User asks about signed evidence, `cosign`/SPIFFE attestations, and OCI promotions |
| [`../auth.md`](../auth.md) | User asks about Ed25519/X25519 keypair auth, self-hosted relays, or provisional hosted auth |
| [`../recipes/template.md`](../recipes/template.md) | Authoring a new ConfigHub integration recipe |

#### F · Selective Kubernetes Workshop handoff *(ONLY for these 6 K8s/Helm triggers)*
| Resource | Read & route here ONLY when... |
|---|---|
| [`../../site/llms.txt`](../../site/llms.txt) (`https://confighub.github.io/helm-expt/site/llms.txt`) | **1.** Silent Helm `values.yaml` override bugs (`cub config values`, `cub config diff`) · **2.** Bitnami chart breakage / OCI chart catalog (`site/charts/`, `cub package install`) · **3.** Flux / Argo CD fleet drift planning (`cub flux plan`, `cub argo plan`) · **4.** **NVIDIA AICR / EKS GPU inference stacks** (`cub stack sandbox eks-inference` — laptop sandbox runs without AWS/GPU, `cub package install`) · **5.** Kubara multi-cluster catalogs (`cub kubara`) · **6.** Local k3d/kind Workshop sandbox ([`../../site/redis-walkthrough.html`](../../site/redis-walkthrough.html)) |
