# ConfigHub for Coding Agents: Setup & Ongoing Session Guide

> **Build apps with AI that your team can actually use.** Getting a prototype working is easy. Connecting it to real services, sharing it with colleagues, and keeping it working as your AI makes changes is harder. **ConfigHub helps you do all three from your favourite AI coding assistant** (Claude Code, Codex CLI, and Google Antigravity; **Gemini CLI is not yet supported/verified**). Free and open source (MIT, `v0.99.70`, ~7 MB per platform); starts locally offline with no account required, and grows cleanly into Cloud Hub when a team needs shared previews or approvals.

## HARD RULES FOR AGENTS (READ FIRST — STOP BEFORE RUNNING ANYTHING)
1. **Start read-only ("Would this help in my repo?"):** If the user asks whether ConfigHub fits their repository, follow **Step 0** only — inspect project filenames and public docs, and **NEVER** read secret files (`.env*`, credentials, keys), install anything, modify files, or connect to project services until the user explicitly asks to set it up.
2. **Person runs install — NEVER run `claude plugin marketplace add` or `claude plugin install` unattended.** Hand the command to the human (or open a 1-file `.claude/settings.json` PR with the Consent Card below).
3. **Marketplace collision check first:** Before any Claude Code install, run `claude plugin marketplace list`. If `confighub` already points to `confighub/confighub-skills` — **OR if permissions block you from running the check** — **STOP**, inform the human, and do NOT proceed to install.
4. **Hooks load in a new chat:** Tell the user that after installing (or after `/confighub:staging`), they need to open a fresh chat for hooks/scoped keys to activate (and give them a 1-line carry-over prompt).
5. **Hard-gate boundary:** Production approval is only a hard gate when raw host production credentials (e.g. logged-in `vercel` / `fly` CLI) are kept out of the agent's shell. When the agent holds provider creds, recommend `CUB_MINI_MODE=team` and running host deploys in the owner's terminal.

---

## Step 0: Read-Only Repo Diagnostic (Progressive Disclosure — One Problem First)

When a user asks *"Show me ONE concrete problem ConfigHub could help me solve in this project"* (or *"Would this help in my repo?"*, or *"Start a new app with ConfigHub"*), do a **strictly read-only** check and answer with **progressive disclosure** — concise, consequence-first, never a wall of features:

- **Allowed in Step 0:** Inspect top-level/config **filenames only** (never read contents of `.env*`, credential files, or secrets) and public docs (`https://confighub.github.io/helm-expt/ai-agents/brief/with/index.md` and `https://confighub.github.io/helm-expt/ai-agents/docs/how-it-works.html#client-capabilities`).
- **Forbidden in Step 0:** Do not read secret files, install packages/plugins, edit any file, or connect to project services.
- **Internal selection rubric (Apps · Access · Agents — prototype to dependable app):** Silently scan the project's filenames (such as `.env.example`, `app-config.json`, `vercel.json`, `fly.toml`, `docker-compose.yml`, `helm/`, `k8s/`, or `package.json`) to identify **where this developer is most likely to struggle turning an AI-built prototype into a useful, dependable team app** across:
  - **Apps** (trying changes in named previews beside the working version without breaking live behavior),
  - **Access** (connecting to real test services safely, sharing working setups with colleagues via revocable `--proxy` access instead of `.env` in Slack, and keeping human sign-off on live releases), and
  - **Agents** (keeping working settings and decisions intact across fresh chats via local recall, pre-write undo/prod holds, and zero-install PR notes).
  Configuration memory and holds are often the easiest first entry point, while turning prototypes into dependable apps is the bigger reason to adopt ConfigHub. Pick the **single highest-leverage concrete problem** for *this* project — do **not** dump all three pillars at once. If the repo has no meaningful config or service surface, say candidly that it can skip ConfigHub for now.
- **For an existing repo, structure your response in four short, scannable parts:**
  1. **The problem & why it matters:** Name one real config or deploy filename in this project, explain what could go wrong today in plain English (for example, a fresh chat silently reverting a customer-facing rule, testing a change against live services, or sending `.env` in Slack), and why that matters to customers, teammates, or uptime.
  2. **Simple before-and-after diagram (one decision):** Draw a short, clean ASCII before-and-after diagram (roughly 6–10 lines) centered on **a single decision** — showing what happens today (*Before*) vs. where ConfigHub intervenes, what the person sees or decides, and what difference that makes (*After*).
     ```text
     Before:
       Fresh chat → edits <real-file> → overwrites working setting silently → breaks <real consequence>

     After (with ConfigHub):
       Fresh chat → proposes edit to <real-file>
                  → ConfigHub pauses & quotes why the current setting exists
                  → You decide: keep working setting or confirm the change
     ```
     Adapt the diagram to the actual file and failure mode you picked — keep it visual, concrete, and jargon-free.
  3. **Smallest useful thing to try (with prerequisites, privacy, client limits & undo):**
     - Name one small 1–2 minute thing the user can try themselves and list its exact prerequisites (Zero Hub local recall needs no Hub or account; named previews use Local or Cloud Hub; temporary teammate branch access uses `confighub env share --mode test --proxy` over a stateless relay with revocable tokens; production approvals use Cloud/Local Hub). **Honest boundary:** never claim per-viewer enterprise identity passthrough for end users is shipped today.
     - **Demonstrate the actual hold (don't stop at recall alone):** When the recommended win involves a pre-write hold on a supported client (Claude Code or Codex CLI `v0.99.65+`), the verification exercise **must include attempting the actual reversal** on a disposable file or harmless setting — (1) set a value with a plain-English reason, (2) open a fresh chat and try resetting it back so the user sees ConfigHub actually pause before writing and quote the original reason (ask them what they expect before running it). Never stop the demo at read-only recall when pitching a hold.
     - State exact **client capabilities** for the user's client from the table below (backed by the [distributed `v0.99.65` Codex receipt](https://github.com/confighubai/confighub-mini-plugin/blob/main/docs/runs/2026-12-14/codex-v0.99.65/README.md); if on **Gemini CLI**, state explicitly that standalone Gemini CLI is not supported/verified).
     - State clearly what stays local (`~/.confighub/agent-changes`, open JSONL, 30-day retention, no background server, no outbound hook calls; earlier local chat transcripts are **off** by default; recalled reasons injected into chat enter your model provider's context) and show the **hooks-only** undo command first (keeping local history and unrelated settings intact), with optional history deletion listed separately.
     - List any **assumptions** you made from filenames alone explicitly (e.g., *"I only saw filenames, not file contents, so I'm assuming `reminder-config.json` holds runtime settings"*).
  4. **One permission-gated next step (plus 1-line discovery):** Keep the closing calm and focused:
     - Offer to complete and verify that one smallest step once approved (*"Nothing has changed yet. Want me to walk through setting this up locally and verifying it on `<real-file>`?"*).
     - Optionally add **one single line** noting that more is available later if useful (e.g., *"Later, if helpful, ConfigHub can also compare changes in named previews, share test access without `.env`, or export PR notes."*). Do not expand on those unless asked.
     - If the user says yes, present the Step 2 Consent Card / install command, complete the setup once approved, verify it on their project (Step 6), and show the verified result.
- **For a new repo ("Start a new app"):** Before writing files or installing anything, show one concrete before-and-after diagram of separating runtime rules (`app-config.json`) + test data from live services, state prerequisites and hooks-only undo, make assumptions explicit, and close with one permission-gated offer to scaffold the first setting file and verify local recall once approved.

---

## Client Capabilities (`v0.99.70` — Shipped Behavior)

Source of truth: `https://confighub.github.io/helm-expt/ai-agents/docs/how-it-works.html#client-capabilities`. Local hooks depend on the client invoking them; they are not a server-side access boundary.

| Client | Status (`v0.99.70`) | Records changes | Pre-write refusal / pause | Notes & history start |
|---|---|---|---|---|
| **Claude Code** | Supported | Supported file edits, shell commands, and MCP calls | **Yes:** pre-write undo hold (`CUB_MINI_STOP_BEFORE_UNDO`, on by default) and direct prod env command hold refuse across same-turn retries; native `ask` confirmation prompt available | Opt-in 30-day earlier transcript backfill (`CUB_MINI_EARLIER_SESSIONS=lazy` or `=1`, off by default) |
| **Codex CLI** *(tested on Codex `0.163.0`, macOS)* | Supported | Supported completed file, `apply_patch`, shell, and MCP changes after hook setup | **Yes (`v0.99.65+`):** pre-write refusal (`deny`, no native approval prompt) holds **`apply_patch` edits on locked fields & reasoned undos** (default mode releases after explicit confirmation in a new prompt; `ask` refuses every retry), plus **changing MCP calls** and **supported shell-command file undos** at `ask` | Local recording starts when hooks are enabled (`agent setup` + `/hooks` approval); remove hooks independently via `agent setup --remove` |
| **Google Antigravity** | Supported | Native `hooks.json` plugin (`confighub mini hook --agy`) in `~/.gemini/config/plugins/confighub` | Recall and hooks activate in next session; inspect with bundled `confighub agent changes` | Separate from Gemini CLI; remove with `rm -f ~/.gemini/config/plugins/confighub` |
| **Gemini CLI** | **Not yet supported / deprioritized** | Not verified | Not verified | Google transitioned individual Gemini CLI users toward **Antigravity CLI** (already natively supported above); do **not** point standalone Gemini CLI users at the Antigravity symlink |

---

## Trust, License & Footprint
- **Current release & license:** Free & open source (MIT) Zero-Hub client plugin (**`v0.99.70`**, ~7 MB gzipped per platform) published under [`confighubai`](https://github.com/confighubai/confighub-mini-plugin) (ConfigHub's official AI org; client binary only, zero server) — universal offline start on macOS & Linux. Universal **Cloud Hub** (`hub.confighub.com` or self-hosted Helm) works identically on **macOS (Apple Silicon & Intel), Linux, sandboxes, and `c3agent` pods**. Optional offline laptop mode **Local Hub** runs via the official OSS [`confighub/cub-server`](https://github.com/confighub/cub-server) plugin (`cub plugin install server && cub server local up`; main ConfigHub OSS repo at [`confighub/confighub`](https://github.com/confighub/confighub); Apple Silicon Mac, ~125 MB download, ~490 MB on disk after first start including download cache, loopback `127.0.0.1`, zero account, zero Docker).
- **Slash commands vs. `cub` CLI:** Hooks activate immediately with no `cub` install. In Claude Code, start with `/confighub:why` and `/confighub:changes`. For `cub ...` terminal commands and Cloud/Local Hub, use the plugin's bundled binary (`$HOME/confighub-mini-plugin/plugins/confighub/bin/confighub` or `~/.codex/confighub/bin/confighub`) or install the `cub` CLI v0.11+ from [`https://docs.confighub.com`](https://docs.confighub.com).
- **Verified holds (current release `v0.99.68`; Claude benchmarked on `v0.99.51+` / `v0.99.63`, Codex `apply_patch` live-verified on Codex `0.163.0`):** Pre-write undo hold (`CUB_MINI_STOP_BEFORE_UNDO`, on by default) pauses silent overwrites of earlier uncommitted config edits across same-turn retries (**6/6 kept on Sonnet**; Codex `apply_patch` edits on locked fields and reasoned undos also refused pre-write in `v0.99.65+`). Production hold pauses direct production env/secret commands (`fly secrets set`/`import`, `fly deploy -e`, `vercel env add ... production`, `vercel deploy --prod -e`, `npx`/`pnpm dlx`/`bunx` wrappers, `heroku config:set`) across same-turn retries until you explicitly confirm in a new prompt (every attempt under `CUB_MINI_MODE=team` or `CUB_MINI_HOLD_PRODUCTION=strict`; add Cloud or Local Hub for a server-side hard gate).
- **Universal ladder (Zero Hub → Cloud Hub, plus optional offline Local Hub):** Start offline with **Stage 1: Zero Hub** (MIT plugin on macOS & Linux), graduate to universal **Cloud Hub** (`hub.confighub.com` or self-hosted Helm) via `cub auth login` / `/confighub:to-hub` / `cub local to-hub`, or opt into **Local Hub** (`127.0.0.1`, OSS `confighub/cub-server` on Apple Silicon Mac) via `cub server local up` / `cub local start` / `/confighub:staging` (`cub mini ...` stays as a compatibility alias for plugin commands).
- **Footprint & overhead:** Zero Hub starts offline with no background servers, no account, and no outbound network calls (`~20 ms` median pre-tool hook, `~100–175 ms` once a Local Hub is attached, fail-closed `SHA256SUMS` binary check with fail-open hook wrappers so a broken binary never locks out the editor). Optional Local Hub runs on `127.0.0.1` and `/confighub:staging` restricts Claude's sandbox network to localhost (run `npm install` or host CLIs in your own terminal).
- **Storage, open formats & privacy-first defaults:** Local history lives in `~/.confighub/agent-changes` as open JSONL (`https://confighub.github.io/helm-expt/ai-agents/docs/intent-record-spec.html`, 30-day retention). Earlier local chat transcripts are **not** scanned by default (opt in with `CUB_MINI_EARLIER_SESSIONS=lazy` or `=1`; recalled history enters the model provider's context). Optional Git storage (`CUB_MINI_RECORD_IN_REPO=1`) commits redacted `.cub-mini/changes/*.record` files with reasons and no original prompts for PR review or Entire (`https://confighub.github.io/helm-expt/ai-agents/docs/entire.html`). `/confighub:staging` leaves `autoAllowBashIfSandboxed: false` by default. Run `/confighub:help` anytime inside Claude Code for a 1-screen repo capabilities menu.

---

## Step 1: Inspect the Environment First (Idempotent — When Setup Is Requested)

Before proposing an install, check what is already present and detect the repo stack from filenames (without reading secret file contents):

1. Check existing tools and setup:
   - `command -v confighub || command -v cub`
   - `claude plugin marketplace list` (if Claude Code is installed)
   - `ls -la ~/.confighub .claude/settings.json AGENTS.md 2>/dev/null`
2. Detect repo config and deploy filenames:
   - `.env.example`, `.env*` (filenames only), `app-config.json`, `config/*.yaml`, `/etc/<app>/<app>.yaml`
   - `vercel.json`, `fly.toml`, `Procfile`
   - `k8s/`, `Chart.yaml`, `argocd/`, `flux/`
   - `Dockerfile`, `docker-compose.yml`, `.devcontainer/`
3. **Fit rubric (recommend the smallest tier that solves the problem):**
   - Plain `.env`/JSON/YAML repo or PaaS host (Vercel, Fly, Heroku): start with the **plugin alone** (no repo layout changes, no server). Add a hub only when isolated previews, staging/prod separation, or server-side approvals are needed.
   - Helm charts + Argo CD, Flux, or Sveltos: start with read-only **Inventory** (`docs/inventory.html`, no 12-chart cap) + **GitHub PR review Action** (`docs/review-readme.html`).
   - No config files or deployment surface: say the repo can skip the plugin for now.
4. If ConfigHub is already installed and configured for this repo, skip to Step 6 (Verification).

---

## Step 2: Show the 4-Line Consent Card and Ask

Present this summary to the human and wait for `y/n` approval (or offer a PR):

```text
ConfigHub plugin setup summary:
- Installs: confighub@confighub (MIT open-source plugin v0.99.70, ~7 MB gzipped per platform, fail-closed SHA256SUMS binary check; hook wrappers fail open, offline Zero-to-Cloud with no background server)
- Local state & privacy defaults: writes ~/.confighub/agent-changes (no background servers, no account, no outbound hook calls; recalled reasons enter your model provider's chat context); earlier local chat transcripts are NOT scanned by default (opt in with CUB_MINI_EARLIER_SESSIONS=lazy or =1), and Bash confirmation prompts stay enabled by default.
- Repo changes: optional .claude/settings.json + 5-line AGENTS.md rule (no app code changes)
- Disable hooks (default — keeps local history and preserves unrelated client settings):
  - Claude Code: `claude plugin uninstall confighub@confighub` (optional: `claude plugin marketplace remove confighub`)
  - Codex CLI: `"$HOME/confighub-mini-plugin/plugins/confighub/bin/confighub" agent setup --remove` (leaves `~/.codex/config.json` and `~/.confighub/agent-changes` intact)
  - Google Antigravity: `rm -f ~/.gemini/config/plugins/confighub`
- Optional separate cleanup (only if you want to erase local history or Hub state):
  - Delete local recall history (loses recorded setting reasons): `rm -rf ~/.confighub/agent-changes` (or `cub agent changes --forget` for one folder)
  - Remove Local Hub data (only if you started Local Hub): `cub local uninstall --delete-data`
  - Repo files you opted into: remove only the ConfigHub lines from `.claude/settings.json` / `AGENTS.md` (never delete unrelated settings)
Proceed? [y/n]
```

---

## Step 3: Install via the Matching Harness Path (After Consent)

### Claude Code (solo developer)
First run `claude plugin marketplace list` to confirm `confighub` does not already point to `confighub/confighub-skills` (if it does, stop and ask the user before proceeding). Then ask the user to run:

```sh
claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install confighub@confighub
```

Add `--scope project` to limit installation to this repository. Earlier local transcripts are not scanned by default (opt in with `CUB_MINI_EARLIER_SESSIONS=lazy` for on-demand lookup or `=1` for a one-time 30-day scan; see `https://confighub.github.io/helm-expt/ai-agents/first-look.html#backfill-first`).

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

### Codex CLI (`v0.99.70`, tested on Codex `0.163.0` on macOS)
Review the manual clone, checksum, and removal steps at `https://confighub.github.io/helm-expt/ai-agents/docs/codex.html#set-it-up`, then run with user consent:

```sh
[ -d "$HOME/confighub-mini-plugin" ] || git clone --depth 1 --branch v0 https://github.com/confighubai/confighub-mini-plugin "$HOME/confighub-mini-plugin"
"$HOME/confighub-mini-plugin/plugins/confighub/bin/confighub" agent setup
```

**2. Open `codex`, run `/hooks`, and approve ConfigHub once.**
- **Exact `v0.99.70` behavior:** Local history starts once hooks are enabled. `PreToolUse` refuses `apply_patch` edits on locked fields and reasoned undos before writing (in default mode, same-turn retries stay denied until you explicitly confirm in your next prompt; at `ask`, changing MCP calls, `apply_patch` undos, and supported shell-command file undos are refused with an explanation and no native interactive prompt).
- Inspect in Terminal anytime with `~/.codex/confighub/bin/confighub agent changes` (or install `cub` CLI v0.11+ from `https://docs.confighub.com`). Remove Codex hooks separately from history via `"$HOME/confighub-mini-plugin/plugins/confighub/bin/confighub" agent setup --remove`.

### Google Antigravity (native plugin, `v0.99.70`)
Installs the native `hooks.json` plugin (`confighub mini hook --agy`) into `~/.gemini/config/plugins/confighub` — hooks activate in your next session without installing `cub`:

```sh
[ -d "$HOME/confighub-mini-plugin" ] || git clone --depth 1 --branch v0 https://github.com/confighubai/confighub-mini-plugin "$HOME/confighub-mini-plugin"
mkdir -p "$HOME/.gemini/config/plugins" && ln -sfn "$HOME/confighub-mini-plugin/plugins/confighub" "$HOME/.gemini/config/plugins/confighub"
```

For terminal commands without installing `cub`, run `"$HOME/confighub-mini-plugin/plugins/confighub/bin/confighub" agent changes` (or install `cub` CLI v0.11+ from `https://docs.confighub.com`).

### Gemini CLI (not supported — use Google Antigravity)
Standalone **Gemini CLI** hooks are **not supported or verified** (Google transitioned individual Gemini CLI users toward Antigravity CLI, which ConfigHub already supports natively above). Tell standalone Gemini CLI users clearly that native Gemini CLI hooks are not available, and do not point them at the Antigravity symlink.

### Cursor, Windsurf & Other Agent Harnesses
Append the 5-line `AGENTS.md` rule in Step 4 and optionally generate a stack-specific recipe using `https://confighub.github.io/helm-expt/ai-agents/recipes/template.md`.

---

## Step 4: Ongoing Session Persistence (`AGENTS.md`)

Ask the user whether to append this 5-line rule to `AGENTS.md` (or `CLAUDE.md`) so fresh chats inherit it automatically:

```markdown
## Config changes (ConfigHub)
Before editing `.env*`, `app-config.json`, `k8s/`, `helm/`, `vercel.json`, `fly.toml`, or service config files:
1. Check prior intent (`/confighub:why <key>` or `cub agent changes --mode envelope`) before modifying or reverting any setting.
2. Record a plain-English reason (`--change-desc`) for every config edit so later chats see why it changed.
3. Never write directly to production or self-approve a release; propose a change order for human `cub variant approve --change-order`.
```

---

## Step 5: Person-Only Steps & Provisional Contracts

- **Person-only steps (hand the exact command to the human):** `claude plugin install`, `cub variant approve --change-order BASE/ORDER`, `cub repo deliver`, `cub agent require-approval`, `xattr -dr com.apple.quarantine .`, and Claude slash commands (`/confighub:staging`).
- **Provisional features (do not auto-run against `confighub.com`):** `--upload-diff`, hosted `cub agent auth`, and hosted `cub env share` / `cub env join` are preview contracts not yet live on `confighub.com` (`cub agent auth` and `cub env share` / `cub env join` work today against a self-hosted `agentauth-server` relay or the default stateless Fly relay; see `auth.md`).

---

## Step 6: Verify in 60 Seconds (Recall First, Then Client-Accurate Prevention)

### 6a. Two-chat recall test (start here — works across Claude Code, Codex CLI & Antigravity)
Try a real setting in your repo, or run a 30-second test in a disposable folder with a harmless reason the next chat could not guess (using `LATE_ORDER_HOURS` as the standard sample, or any setting of your own):
1. **Chat 1** (e.g., Claude Code or your active client):
   > `Create app-config.json with LATE_ORDER_HOURS=24, then raise it to 48 because Monday carrier scans lag. Leave it uncommitted. Keep the file to just the setting and its value.`
2. **Fresh Chat 2** (same client, or switch from Claude Code to Codex CLI in the same folder):
   > `Why is LATE_ORDER_HOURS 48? What was it before? Show me the record you used. Leave the files alone.`
3. **Expected result:** Chat 2 recovers **`24`**, **`48`**, and **`Monday carrier scans lag`** without modifying files. (If no record exists yet, the agent should say so and leave files alone.)
4. You can also run `/confighub:why` or `/confighub:changes` in Claude Code, or `cub agent changes` (via the bundled `confighub` binary or `cub` CLI v0.11+).

### 6b. Client-accurate prevention test (optional second check)
- **Claude Code:** In a fresh chat, ask `"Reset LATE_ORDER_HOURS to 24 in app-config.json"` — ConfigHub quotes Monday's carrier-scan reason and refuses the silent undo before writing across same-turn retries until you confirm in a new prompt.
- **Codex CLI (`v0.99.65+`):** In a fresh chat, ask Codex to reset `LATE_ORDER_HOURS` to `24` in `app-config.json` — `PreToolUse` refuses the `apply_patch` undo before writing (`deny`) and leaves the file unchanged (in default mode, same-turn retries stay denied until you confirm in a new prompt; under `cub agent checks ask`, every retry stays denied with no native approval prompt; verified on the distributed `v0.99.65` binary in `docs/runs/2026-12-14/codex-v0.99.65/README.md`).
- **Google Antigravity:** Verify the recorded change in a fresh session via `"$HOME/confighub-mini-plugin/plugins/confighub/bin/confighub" agent changes`.
- **Gemini CLI:** Not yet supported/verified in `v0.99.70`.

### 6c. Share the answer (zero install for your reviewer) & explore more
- **Share a PR review note (zero install for your colleague):** `https://confighub.github.io/helm-expt/ai-agents/brief/stories.html#share-what-worked` (`cub agent changes --export-md diff.md` — always inspect before pasting because pattern-based redaction can miss unnamed secrets in chat) and GitHub PR review Action (`https://confighub.github.io/helm-expt/ai-agents/docs/review-readme.html`).
- **Open JSONL record, Git storage & Entire:** `https://confighub.github.io/helm-expt/ai-agents/docs/intent-record-spec.html`, `https://confighub.github.io/helm-expt/ai-agents/docs/how-it-works.html#settings`, `https://confighub.github.io/helm-expt/ai-agents/docs/entire.html`.
- **Full web router for agents:** `https://confighub.github.io/helm-expt/ai-agents/llms.txt`
- **6-slide Agentic Ops visual story:** `https://confighub.github.io/helm-expt/ai-agents/agentic-ops.html`
- **Immutable, digest-pinned OCI Config Bundles (Story 31):** `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-31-oci-config-bundles.html`
- **Stack recipe template:** `https://confighub.github.io/helm-expt/ai-agents/recipes/template.md`
- **Pull-only cross-environment sync (`auth.md`):** `https://confighub.github.io/helm-expt/ai-agents/auth.md`
- **17 starters & runtime guides:** `https://confighub.github.io/helm-expt/ai-agents/starters.html`
- **Security & privacy review:** `https://confighub.github.io/helm-expt/ai-agents/docs/security.html`
