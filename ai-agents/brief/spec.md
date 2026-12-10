# Agent Config Intent Record & OTel Interop Spec (v1 · MIT)

Vendor-neutral open formats shipped by `confighub-plugin` (`v0.99.62+`). Any coding-agent harness, OS sandbox, CI check, or OSC 7501 terminal can read, emit, or verify these records with zero ConfigHub server.

## 1. Session Intent Record (`entries.jsonl`)
Path: `$HOME/.confighub/agent-changes/<project-key>/<session>/entries.jsonl` (or `.cub-mini/changes/<session>.record` when `CUB_MINI_RECORD_IN_REPO=1`).
- One UTF-8 JSON object per line (`at`, `what`, `file`, `kind`, `agent`, `session`, `values[]`, `usage`, `revisions`).
- Secrets are redacted before disk (`"hidden": true`, never storing `old`/`new`).

## 2. Personal Field Locks (`locks.json`)
Path: `$HOME/.confighub/agent-changes/<project-key>/locks.json`.
- Map of `key -> { key, reason, locked_at }`.
- Promoted idempotently to a hub via `cub local to-hub` (and optionally materialized as server guards via `--apply-guards`).

## 3. OSC 7501 Terminal Signals
Emitted directly to `/dev/tty` (opt-out: `CUB_MINI_OSC7501=0`):
- Hold active: `ESC ] 7501 ; app=confighub ; state=blocked ; msg=<summary> BEL`
- Hold cleared: `ESC ] 7501 ; app=confighub ; state=clear BEL`

## 4. OpenTelemetry Semantic Conventions (`confighub.config.*`)
- `confighub.config.file` (string): repo-relative config file path
- `confighub.config.key` (string): key or structured field path
- `confighub.config.reason` (string): scrubbed reason for the change
- `confighub.config.decision` (string): `allow` | `hold_undo` | `hold_lock` | `hold_prod` | `approved`
- `confighub.agent.id` (string): harness or ServiceAccount identifier
- `confighub.agent.session_id` (string): session identifier
- `confighub.hub.revision` (int): hub revision number when connected

## 5. Attestation & Universal `--json` CLI
- Machine-readable JSON on `cub agent status --json`, `cub agent why KEY --json`, `cub repo attach --json`, `cub changeorder list -o json`.
- Offline cryptographic journal verification via `cub agent changes --verify` (in-toto + DSSE / `cosign`).
