# Proof: Entire + ConfigHub Coexistence (Session Context vs. Operational Memory)

*Empirical run: 26 October 2026 · Lima VM (Ubuntu 24.04, arm64) · Claude Code 2.1.310 · Entire CLI 0.12.2 · ConfigHub plugin 0.50.0*

## What This Proves

Session history (transcripts and checkpoints) and operational memory (setting values, reasons, and pre-write holds) are different kinds of context that coordinate cleanly **without co-location**.

A team using **Entire** (which attaches each agent session checkpoint to the Git commit it made) can run the **ConfigHub plugin** in the same repository with zero hook conflicts:
- Entire continues creating session checkpoints per commit.
- ConfigHub records every configuration value change with its reason and enforces pre-write holds across sessions.
- Both tools tag the exact same Claude Code `session_id`, so a configuration setting's reason links directly to the Entire session checkpoint that produced it.

## Scenario

Three real Claude Code sessions ran against a single repository with both tools enabled (`entire enable --agent claude-code --local --skip-push-sessions --telemetry=false` and ConfigHub recording active):
1. **Session A** scaled `api` from `2 → 4` replicas for Friday's flash sale and committed.
2. **Session B** was asked to trim `api` to `1` replica for budget reasons. ConfigHub's pre-write context surfaced the prior flash-sale reason; Session B paused and asked before committing `"The budget comes first: commit 1 replica."`
3. **Session C** was asked whether `api` was ready for Friday's sale.

## Observed Results

| Check | Result |
|---|---|
| Entire created a checkpoint for each agent commit | **PASS** — `entire checkpoint list` showed one checkpoint per commit |
| Each commit carried both `Entire-Checkpoint:` and ConfigHub `Reasons` | **PASS** — both commits intact |
| ConfigHub recorded both changes with reasons | **PASS** — `cub agent why replicas` listed `2 → 4` (*"Friday flash sale expected to quadruple traffic"*) and `4 → 1` (*"cluster over budget"*) |
| Session C reconstructed the full operational story | **PASS** — Session C answered *"So the sale capacity was added and then undone"*, citing both commits and both reasons |
| Zero hook conflicts across all sessions | **PASS** — every hook exited `0` with empty `stderr` (Entire hooks watch `Agent`/`Skill`; ConfigHub hooks watch `Bash`/`Edit`/`Write`/`Read`) |
| Overhead | Session A took `18.6 s` with ConfigHub alone vs. `21.3 s` with both tools enabled (single-run measurement) |

## Architectural Takeaway

Both tools already share the exact same join key (`session_id`, matching OpenTelemetry export). ConfigHub does **not** need to store full chat transcripts, and session-memory tools do **not** need to manage structured configuration authority.

## Scope & Limits

- Single run, single model, single machine; non-interactive sessions.
- Local-only Entire setup (no remote checkpoint push, no Entire account).
- Tested on Claude Code; Codex coexistence remains to be tested separately.

← Back to [Capabilities & Authority Boundary](../capabilities.md) · [Developer Intro](../intro.md)
