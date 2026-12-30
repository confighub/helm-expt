# Multi-Agent Coordination (Claude + Codex + Antigravity) — Agent Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/multi-agent.html`
Target: Keep live task coordination on your swarm board or chat (**chat moves the work; ConfigHub keeps the decisions**) while ConfigHub provides durable config memory, cross-worktree locks, automatic per-session attribution, ChangeSet ordering, and server-enforced production approval.
Scope: Zero Hub defaults to one machine (`--git-common-dir` across sibling worktrees); crossing machines requires Cloud Hub or opt-in `CUB_MINI_RECORD_IN_REPO=1`.
Measured evidence (sequential runs): `144/190 → 0/190` silent reverts across worktrees (24 Oct 2026, `docs/evidence.md`) and `30/30` vs. `9/30` across two sandboxes sharing only Git (25 Oct 2026, `docs/runs/2026-10-25/evaluate-apart/README.md`). Live 3+ concurrent-agent testing is tracked separately.

## 1. Automatic 3-Harness Identity (`v0.99.63+`)

No ConfigHub prompt boilerplate is required. On `SessionStart`, `UserPromptSubmit`, and `PreToolUse`, the plugin writes a `0600` marker per project:

```text
$CUB_CONFIG/active-session/<project-key>.json   # default: ~/.confighub/active-session/<project-key>.json
```

Schema:
```json
{
  "schema_version": 1,
  "harness": "claude|codex|agy",
  "agent_id": "codex-mac-9b1c",
  "session_id": "9b1c8888-...",
  "project_dir": "/abs/path/to/repo",
  "updated_at": "2026-12-09T10:07:00Z"
}
```

- Claude Code also exports `CONFIGHUB_AGENT=<agent_id>` via `$CLAUDE_ENV_FILE`.
- Read-only status check (safe to run anytime, zero side effects):

```bash
cub agent status --json
```

## 2. Shared Cross-Worktree & Space Locks (`v0.99.112`) & Upgrade to Cloud Hub

- **Always-on Desktop & Worktree visibility (zero wrapper CLI, zero MCP server):** Claude Desktop (**Code** tab), Codex Desktop, and Antigravity Desktop automatically fire the wired `Always-on` hooks across sibling Git worktrees without needing `cub agent claude` or an MCP server. Check status at a glance anywhere via `cub agent card` (or `cub agent status --json`) and `SessionStart` banners:
  - `● ConfigHub ON` — hooks wired & active (green on color TTYs)
  - `○ ConfigHub OFF` — hooks not wired yet (run `cub agent setup` or launch via `cub agent claude`)
  - `⛔ ConfigHub HALTED` — local halt marker active (`cub agent halt` pauses immediately; `cub agent resume` clears it)
  - Every CLI or in-chat command also echoes `❯ cub ...` in cyan on stdout so you see what ran. *(Codex CLI `0.163.0` requires approving ConfigHub once via `/hooks`; Codex Desktop shares the same `~/.codex` hooks.)*
- **This-session-only durable Space (zero edits to `~/.claude` or `~/.codex`):** Launch separate harnesses against one named Space (`cub agent claude --space shop-staging --test` and `cub agent codex --space shop-staging --test`) so `.env`, `pyproject.toml`, `config.toml`, `wrangler.jsonc`, and `AppConfig/YAML` decisions and locks stay durable across sibling worktrees and containers.
- **Local 3-worktree autonomous adaptation (zero server, offline):** Field locks set in one Git worktree (`cub agent lock db.max_connections --space shop-staging --reason "..."`) automatically protect sibling worktrees across Claude Code, Codex `apply_patch`, and Antigravity hooks. When a blocked agent reads the lock reason, it can adapt autonomously without human interruption.
- **Promote local history (`.env`, `.toml`, `AppConfig/YAML` incl. `configHub.configSchema`/`configName`, `.json`/`.jsonc`, `.ini`, K8s YAML) & locks into real server-enforced Hub guards:**

```bash
# Existing cub user? Add the plugin in one line:
cub plugin install confighubai/confighub-mini-plugin

# Authenticate once (human or scoped ServiceAccount)
cub auth login

# Upload local Space journal + AppConfig files + materialize local locks as verified server-side Hub guards
cub agent push --cloud --space shop-staging --apply-guards --guard-space <space> --guard-unit <unit> --yes

# Or push a full Local Hub app into Cloud Hub
cub agent push
```

## 3. Scoped Agent Permissions (Never Give Agents Prod Approval)

- Pre-allowed agent actions (no noisy terminal prompts): read-only status/list/diff/blame (`cub agent status`, `cub unit list`, `cub unit blame`, `cub agent changes`), staging edits, and opening/proposing ChangeSets or drafts (`cub draft create/diff/propose`).
- Blocked for agents (human-only): `cub variant approve`, `cub agent deliver`, `fly secrets set`, `vercel env add ... production`, `heroku config:set`, `kubectl apply` on prod.
- Server-side enforcement: give remote/CI agents a scoped `ServiceAccount` token that lacks production approval permissions (returns HTTP `403` if an agent attempts self-approval).

## 4. Parallel Worktree Safety Rules

1. Never reconstruct `.env` from `.env.example` without preserving existing tuned values recorded in the plugin ledger or Cloud Hub.
2. When a `PreToolUse` hold quotes a prior `chose` + `weighed` decision, preserve that value and apply only the new keys requested by the current task.
3. For multi-service changes, group edits in one ChangeSet (`cub changeset create`) or draft (`cub draft create`) so incompatible concurrent changes do not interleave.
4. For human sign-off, hand the ChangeOrder / Web GUI link to the human owner to approve once.

## 5. Verification Checklist

```bash
# Confirm harness + session_id resolution
cub agent status --json

# Confirm current config changes & reasons (redacted Markdown PR card)
cub agent changes --export-md diff.md

# Confirm Cloud Hub connectivity (if linked)
cub unit list
```

## 6. Play David's 3-Agent Story Live (60s) & Cloud Sandbox Integrations

- **Interactive 3-worktree story (`v0.99.112`):** `cub agent story 3-agents` (or `--setup-only` to drive `wt-claude`, `wt-codex`, and `wt-antigravity` in 3 panes; `--cli` for scripted offline Codex + Antigravity pre-write hook proof; or `/cub:story 3-agents` in chat). Composes with `--in nono|coder:WS|daytona:SB` and `--with STACK`.
- **Scripted 3-worktree offline hook proof (not live LLM sessions):** `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/multi-agent-worktrees` (`python3 examples/multi-agent-worktrees/run-demo.py` — sends deterministic hook JSON events sequentially to verify cross-worktree locks)
- **Coder workspaces (intra- & cross-sandbox durable Spaces):** `https://confighub.github.io/helm-expt/ai-agents/brief/with/coder.md` · `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/coder`
- **Daytona sandboxes (safe boot, diff capture & durable Spaces):** `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/daytona`
- `confighubai/agent-layers` (`roles/sandbox-space` vendored at `v0.99.112` with 30s `SessionStart` timeout)
- `c3agent`: `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-33-c3agent-durable-config.html`
- `google/ax`: `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-34-google-ax-durable-config.html`
- Swarm topology overview: `https://confighub.github.io/helm-expt/ai-agents/swarms.html`
