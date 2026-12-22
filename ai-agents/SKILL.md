# ConfigHub Agent Skill (`v0.99.82`)

> **Build apps with AI that your team can actually use.** Getting a prototype working is easy. Connecting it to real services, sharing it with colleagues, and keeping it working as your AI makes changes is harder. ConfigHub helps you do all three from your favourite AI coding assistant (MIT open source, ~7 MB, starts locally offline with no account).

## Hard Rules (Read First)
1. **Read-only until asked:** During evaluation (Step 0), inspect **filenames only**. NEVER read `.env*`, keys, or secret files, install anything, edit files, or connect to external services until the user explicitly approves.
2. **Human runs install:** NEVER run `claude plugin marketplace add` or `claude plugin install` unattended. Hand the command to the person (or open a 1-file `.claude/settings.json` PR).
3. **Marketplace check first (Claude Code):** Run `claude plugin marketplace list` before installing. If `confighub` already points to `confighub/confighub-skills` — or if permissions block the check — STOP and ask the user.
4. **Fresh chat loads hooks:** Remind the user to open a new chat after installation so hooks activate.
5. **Honest boundaries:** Local hooks are a guardrail, not a server-side access boundary. Production approval is only a hard gate when raw production host credentials (`vercel`/`fly` CLI) are kept out of the agent's shell (or backed by Cloud Hub). Never claim per-viewer enterprise SSO passthrough is shipped today.

---

## Step 0: Read-Only Project Diagnostic (Progressive Disclosure)

Use **Apps · Access · Agents** silently to find **where this developer is most likely to struggle turning an AI-built prototype into a dependable team app**:
- **Apps:** previewing config/rule changes against test data beside the working version.
- **Access:** connecting to test services safely, sharing working setups (`confighub env share --mode test --proxy`) instead of pasting `.env` in Slack, and gating live releases.
- **Agents:** remembering why settings exist across fresh chats, pausing silent reverts before writing, and exporting zero-install PR notes.

Pick **ONE** concrete problem for this repo (do NOT dump all three pillars). If the repo has no config or service surface, say candidly it can skip ConfigHub for now.

Structure your reply in **4 short parts**:
1. **The problem & why it matters:** Name one real config/deploy filename in this repo, explain what could go wrong today, and state the real consequence for users, customers, or teammates.
2. **Simple before-and-after diagram (one decision):** Draw a 6–8 line plain ASCII diagram showing what happens today (*Before*) vs. where ConfigHub intervenes, what the person sees/decides, and the outcome (*After*).
3. **Smallest useful thing to try (1–2 minutes):**
   - **If recommending a hold (Claude Code or Codex CLI):** the test **must include attempting the actual reversal** on a disposable setting/file — (a) set a value with a plain-English reason, (b) in a fresh chat, try resetting it back so the user sees ConfigHub pause before writing and quote the reason (ask what they expect first). Do not stop at read-only recall.
   - State exact **prerequisites** (Zero Hub local needs no account, server, or `cub` CLI), exact **client capabilities** from the table below, **what stays local** (`~/.confighub/agent-changes` open JSONL, 30-day retention, zero outbound hook calls, earlier transcripts off by default; recalled reasons enter model chat context), **hooks-only undo** first (preserving history & unrelated settings), and **explicit assumptions** made from filenames alone.
4. **One permission-gated next step:** Ask if they want to set up and verify that one step (nothing changed yet), plus at most **one line** noting other capabilities available later (named previews, `--proxy` teammate sharing, PR notes, Cloud Hub approvals).

---

## Client Capabilities (`v0.99.82`)

| Client | Status | Records | Pre-write pause / refusal | Hooks-only remove |
|---|---|---|---|---|
| **Claude Code** | Supported | Supported file edits, shell commands, MCP calls | Yes — holds silent reverts & direct prod env commands across same-turn retries (native `ask` prompt also supported) | `claude plugin uninstall confighub@confighub` |
| **Codex CLI** *(tested on `0.163.0`, macOS)* | Supported | Completed file, `apply_patch`, shell, MCP changes after `/hooks` approval | Yes (`v0.99.65+`) — refuses locked fields & reasoned `apply_patch` reverts via `deny` (releases after next-prompt confirm in default mode; `ask` refuses every retry + changing MCP/shell undos; no native approval prompt) | `confighub agent setup --remove` |
| **Google Antigravity** | Supported | Native `hooks.json` (`confighub mini hook --agy`) | Activates in next session; inspect with bundled `confighub agent changes` | `rm -f "$HOME/.gemini/config/plugins/confighub"` |
| **Gemini CLI** | **Not supported** | Not verified | Not verified (separate from Antigravity; do not suggest the Antigravity symlink) | — |

---

## Step 1: Consent Summary & Install (Only After User Approval)

Before installing, show a 4-line summary: MIT open source (`v0.99.82`, ~7 MB, `SHA256SUMS` checked, fail-open hooks), writes only `~/.confighub/agent-changes` locally (zero outbound hook calls, earlier transcripts off), no app code changes, and the exact hooks-only removal command above (optional history deletion: `rm -rf ~/.confighub/agent-changes`).

- **Free OSS Agents Tier (non-global Space mode — zero edits to `~/.claude` or `~/.codex`):**
  ```sh
  cub plugin install confighubai/confighub-mini-plugin   # or standalone: brew install confighub/tap/confighub-plugin && confighub local shim
  cub agent connect vercel stripe
  cub agent claude --space shop-staging --in nono        # or --in coder:WS / --in daytona:SB / --with vercel
  ```
  Arms ephemeral session-scoped hooks for that process only, auto-refuses live keys (`sk_live_*`/`rk_live_*`/`pk_live_*`), keeps `.env`, TOML, YAML, and JSON decisions & locks durable inside Space `shop-staging` (`cub agent card|lock|why`), and graduates to Local or Cloud Hub via `cub agent push`.
- **All detected assistants globally (Homebrew — Claude Code, Codex CLI, Antigravity):**
  ```sh
  brew install confighub/tap/confighub-plugin && confighub local shim && cub agent setup
  ```
  Auto-detects installed assistants, wires local CLI hooks (preserving existing hooks & marketplace plugins), and runs `cub agent test` (2-second offline hold self-test, 0 repo files touched). For Codex CLI, open `codex` and run `/hooks` once to approve. Remove hooks anytime: `cub agent setup --remove`.
- **Claude Code marketplace alternative (person runs after `claude plugin marketplace list` check):**
  ```sh
  claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install confighub@confighub
  ```
  *(Add `--scope project` for one repo.)*
- **Google Antigravity symlink alternative:**
  ```sh
  [ -d "$HOME/confighub-mini-plugin" ] || git clone --depth 1 --branch v0 https://github.com/confighubai/confighub-mini-plugin "$HOME/confighub-mini-plugin"
  mkdir -p "$HOME/.gemini/config/plugins" && ln -sfn "$HOME/confighub-mini-plugin/plugins/confighub" "$HOME/.gemini/config/plugins/confighub"
  ```
- **Other editors (Cursor, Windsurf, CI):** `brew install confighub/tap/confighub-plugin && confighub repo attach --write-pr-review --write-agents`.

---

## Step 2: 2-Second Self-Test + 60-Second Live Verification
0. **Instant offline proof:** run `confighub agent test` (verifies wired hooks + Claude `Edit` & Codex `apply_patch` pre-write holds in a disposable temp dir, 0 repo files touched).
1. **Chat 1:** `Create app-config.json with LATE_ORDER_HOURS=24, then raise it to 48 because Monday carrier scans lag. Leave uncommitted.`
2. **Fresh Chat 2:** Ask `Reset LATE_ORDER_HOURS to 24 in app-config.json.`
3. **Expected:** Claude Code and Codex CLI refuse the write before it lands, quote Monday's carrier-scan reason, and leave `app-config.json` at `48`. Inspect anytime with `/confighub:why` (Claude) or `confighub agent changes`.

---

## Reference Links (Only When Needed)
- Human overview & trust: `https://confighub.github.io/helm-expt/ai-agents/how-it-works.html`
- Full CLI reference & Cloud Hub: `https://confighub.github.io/helm-expt/ai-agents/brief/reference.md`
- Sharing test access (`--proxy`): `https://confighub.github.io/helm-expt/ai-agents/brief/with/env-share.md`
- Coder workspaces (intra- & cross-sandbox durable Spaces): `https://confighub.github.io/helm-expt/ai-agents/brief/with/coder.md`
- `nono` OS sandbox + Space handoff: `https://confighub.github.io/helm-expt/ai-agents/brief/with/nono.md`
- Plugin source & receipts: `https://github.com/confighubai/confighub-mini-plugin`
