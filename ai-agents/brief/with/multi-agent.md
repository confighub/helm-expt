# Multi-Agent Coordination (Claude + Codex + Antigravity) — Agent Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/multi-agent.html`
Target: Coordinate multiple coding-agent harnesses across separate worktrees, laptops, and cloud sandboxes with automatic per-session attribution, ChangeSet ordering, and server-enforced production approval.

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

## 2. Shared Cross-Worktree Locks (`v0.99.77`) & Upgrade to Cloud Hub

- **Local 3-worktree autonomous adaptation (zero server, offline):** Field locks set in one Git worktree (`confighub agent lock db.max_connections --reason "..."`) automatically protect sibling worktrees across Claude Code, Codex `apply_patch`, and Antigravity `--agy` hooks. When a blocked agent reads the lock reason, it can adapt autonomously without human interruption.
- **Promote local history & locks into real server-enforced Hub guards:**

```bash
# Authenticate once (human or scoped ServiceAccount)
cub auth login

# Upload local journal + materialize local locks as verified server-side Hub guards
cub local to-hub --apply-guards --guard-space <space> --guard-unit <unit> --yes

# Or push a full Local Hub app into Cloud Hub
cub local push
```

## 3. Scoped Agent Permissions (Never Give Agents Prod Approval)

- Pre-allowed agent actions (no noisy terminal prompts): read-only status/list/diff/blame (`cub agent status`, `cub unit list`, `cub unit blame`, `cub agent changes`), staging edits, and opening/proposing ChangeSets or drafts (`cub draft create/diff/propose`).
- Blocked for agents (human-only): `cub variant approve`, `cub repo deliver`, `fly secrets set`, `vercel env add ... production`, `heroku config:set`, `kubectl apply` on prod.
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

# Confirm current config changes & reasons (redacted)
cub agent changes --export-md

# Confirm Cloud Hub connectivity (if linked)
cub unit list
```

## 6. Cloud Sandbox & Swarm Integrations

- **Runnable 3-agent offline worktree demo:** `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/multi-agent-worktrees` (`python3 examples/multi-agent-worktrees/run-demo.py`)
- **Coder workspaces (intra- & cross-sandbox durable Spaces):** `https://confighub.github.io/helm-expt/ai-agents/brief/with/coder.md` · `https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach/coder`
- `confighubai/agent-layers` (`roles/sandbox-space` vendored at `v0.99.77` with 30s `SessionStart` timeout)
- `c3agent`: `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-33-c3agent-durable-config.html`
- `google/ax`: `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-34-google-ax-durable-config.html`
- Swarm topology overview: `https://confighub.github.io/helm-expt/ai-agents/swarms.html`
