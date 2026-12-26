# ConfigHub — Agent Orchestration (Multi-Agent Topology & Blueprints)

> Human page: https://confighub.github.io/helm-expt/ai-agents/brief/agent-orchestration.html
> Plugin version: `v0.99.100` (MIT, offline ~20 ms hooks, works across Claude Code, Codex CLI, and Google Antigravity)
> Play David's 3-agent story live (60s, isolated `/tmp` worktrees): `cub agent story 3-agents` (`--setup-only` for 3 real panes, `--cli` for offline hook proof, or `/cub:story 3-agents` in chat)

## Architecture: Three Layers
1. **Layer 3 — Agent Boards & Orchestrators (`c3agent`, Claude Squad, Conductor, Rex):** coordinate work in flight and isolate code branches.
2. **Layer 2 — Sandboxes & Worktrees (`google/ax`, Daytona, `nono`, git worktrees):** isolate OS processes, filesystems, and execution.
3. **Layer 1 — ConfigHub (Durable Config Plane):** single structured source of truth for non-secret settings, plain-English reasons, cross-worktree pre-write undo holds, schema checks, and human production approval gates.

## 4-Phase Multi-Agent Flow
1. **Write with intent:** Agent A (e.g., Claude Code in Worktree 1) updates `timeout: 15s -> 30s` with reason `"checkout peak load"` and automatic `CONFIGHUB_AGENT` return address.
2. **Sync every agent:** Codex CLI (Worktree 2) and Google Antigravity (remote sandbox/CI) immediately see rev `#14` and its reason; silent resets are paused before writing.
3. **Push to dev & staging:** Dev/Preview auto-syncs; Staging delivers validated config via CLI or immutable OCI bundle.
4. **Approve & roll to prod:** Production waits at the Human Gate (Web GUI or `cub changeorder list` / `cub variant approve --change-order`).

## Blueprints
- **`c3agent` Slack workstreams** (`../docs/examples/walkthroughs/story-33-c3agent-durable-config.html`): drop `.claude/settings.json` + MIT Linux plugin into existing Docker image so Thursday's workstream never silently reverts Monday's config fix; optionally gate prod via `cub variant approve --change-order`.
- **`google/ax` cloud sandboxes** (`../docs/examples/walkthroughs/story-34-google-ax-durable-config.html`): pre-warm hooks across `suspend`/`resume`, inject Hub tokens via `Gateway` (never on sandbox disk), capture tuned config on `SIGTERM`, and govern AX YAML as a ConfigHub Component.
- **`agent-layers` sandbox role**: vendored at `confighubai/agent-layers` (`roles/sandbox-space/`, `v0.99.100`).
- **Cross-console swarms** (`../docs/examples/walkthroughs/story-35-cross-console-swarms.html`): shared `--git-common-dir` journal across worktrees, OSC 7501 pane alerts (`with/rex.md`), and global `cub agent halt`.

## 30-Second Install (One Command Across All 3 Harnesses)
- **Claude Code, Codex CLI & Google Antigravity:**
  `curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh`
  *(SHA-256-verified <7 MB MIT binary at `~/.local/bin/cub`; auto-wires detected clients — Codex users run `/hooks` once inside `codex` to approve. Preview first with `--dry-run`, or install binary only with `--no-setup`.)*
- **Optional Claude Code Marketplace install:** `claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install cub@confighub`
