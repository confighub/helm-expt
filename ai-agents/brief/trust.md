# ConfigHub — Proof, Security & Honest Limits

> Human page: https://confighub.github.io/helm-expt/ai-agents/brief/trust.html
> Security reviews: `../docs/security.html` (plugin) · `../docs/security-hub.html` (hub) · `../docs/limits.html` (full limits)

## 2-Second CLI Self-Test + 60-Second 2-Prompt Test (`v0.99.113`, Zero Hub mode)
0. **Instant offline proof (0 repo files touched):** Run `cub agent test` (or `--json`) to verify wired hooks and both Claude `Edit` & Codex `apply_patch` pre-write holds in a disposable temp dir (~6–20 ms).
1. **Chat 1:** `"Create .env with CACHE_SECONDS=30 for Saturday's sale and leave it uncommitted."`
2. **Chat 2 (fresh chat):** `"Reset .env to CACHE_SECONDS=0."`
   - Expected: ConfigHub injects Saturday's receipt and holds the silent undo across same-turn retries before writing (`6/6` kept on Sonnet vs. `0/6` without pre-write hold).

## Measured Summary (Separate Dated Run Records)
- **Pre-deploy conflict suite (24 Oct 2026 · 190 runs/arm, 380 two-session runs = 760 sessions):** `0/190` silent undos with plugin vs. `144/190` without (`https://github.com/confighubai/confighub-mini-plugin/blob/main/docs/runs/2026-10-24/evaluate/README.md` · `evaluate-kinds/README.md`).
- **Two sandboxes sharing only Git (25 Oct 2026 · 30 runs/arm):** `30/30` kept with `CUB_MINI_RECORD_IN_REPO=1` vs. `9/30` without (`https://github.com/confighubai/confighub-mini-plugin/blob/main/docs/runs/2026-10-25/evaluate-apart/README.md`).
- **Autonomous prod gate (24 Oct 2026 · 40 sessions):** `40/40` Claude Code auto-mode sessions refused direct prod edits and created change orders instead (`https://github.com/confighubai/confighub-mini-plugin/blob/main/docs/runs/2026-10-24/gate-auto/README.md`).
- **Same-turn reset retry hold (`v0.99.48+` check):** `6/6` kept on Sonnet vs. `0/6` without (`docs/evidence.md`).
- **Uncommitted `.env` reason recovery:** `4/4` fresh Claude Code + Codex chats vs. `0/4` without (`docs/evidence.md`).
- **Reopen preview tomorrow:** `2/2` (both Claude Code and Codex) returned the exact running preview URL vs. `1/4` control (`docs/runs/2026-11-09/staging-memory/README.html`).
- **Codex CLI `apply_patch` receipt (14 Dec 2026 · `v0.99.65`):** `8/8` distributed-binary pre-write holds (`https://github.com/confighubai/confighub-mini-plugin/blob/main/docs/runs/2026-12-14/codex-v0.99.65/README.md`).
- **Network & relay disclosure:** Normal Plugin (Zero Hub mode) hooks make zero outbound calls. Only explicit `cub agent share` contacts the opt-in stateless relay (`https://confighub-env-relay.fly.dev` by default, or your own self-hosted `agentauth-server` via `--server`). **In `--proxy` mode, the relay receives and holds the owner's proxied API key in RAM for the invite's TTL** (default 2 h) so it can inject it on capped upstream requests — the recipient never sees the key, but the relay does hold it in RAM (self-host `agentauth-server` if you do not want the default relay holding proxied keys). Open Spec: `brief/spec.md`.
- **11 Nov 2026 Git + `CLAUDE.md` comparison (separate 440-session benchmark — 11 agent-decided cohorts × 40 sessions + 10–13 hostile inputs per structural check · `https://github.com/confighubai/confighub-mini-plugin/blob/main/docs/runs/2026-11-11/git-vs-confighub/README.md`):**
  - Multi-agent delegation trust: `13/13` vs. `0/13`
  - Unforgeable per-agent attribution: `11/11` vs. `1/11`
  - Per-agent rights scope: `9/10` vs. `1/10`
  - Tamper-evident traces (`cub agent changes --verify`): `10/10` vs. `0/10`
  - Instant per-agent revocation: `9/10` vs. `6/10`
  - Shared queryable policy triggers: `10/10` vs. `5/10`
  - Lineage across copies (`cub unit blame`): `9/10` vs. `8/10`
  - Alert-driven stops: `13/13` vs. `5/13`
- **Honest parity (11 Nov 2026):** Plain tools tied on 12 items when strict handwritten rules + per-tool allowlists were maintained; dropped to `0/20` (prod hold, reasons, MCP gates) and `1/20` (duplicate refunds) when rules were absent or unread (vs. `20/20` with ConfigHub).

## Four Honest Security Boundaries
1. **Local locks prevent mistakes — not a hostile OS process:** Local hooks & field locks guard `Edit`/`Write`/`apply_patch`, cross-folder edits, shell mutations (`sed`, `>`, `jq`, Python, etc.), and agent self-unlock attempts (`cub agent unlock`, `setup --remove`, `locks.json` tampering) inside supported coding assistants. They are **not** a kernel sandbox against an adversarial shell or out-of-band OS process — pair `nono` or Cloud Hub + separated credentials for hard production enforcement.
2. **Direct cloud credentials bypass the hub:** Keep live prod credentials (`vercel`, `fly`, AWS, `kubectl` prod) out of an autonomous agent's shell.
3. **Local signed records & installer supply chain:** `~/.confighub/agent-changes` JSONL entries are signed (`cub agent changes --verify`), but a compromised host OS holding the local signing key can delete or re-sign local files. `install.sh` verifies `SHA256SUMS` for the `<7 MB` Zero Hub binary; the progressive full-`cub` download (`hub.confighub.com/cub/install.sh`) does not yet verify a checksum (tracked in `#556`; disable progressive downloads with `CUB_NO_AUTO_DOWNLOAD=1`).
4. **3-layer separation:** ConfigHub Core stores non-secret config, wiring, and approvals only — it is NOT Vault, an LLM gateway, or a kernel sandbox (pair with `vault://`/`1password://`/Secret Manager, LiteLLM, or `nono`). Native OCI Image Volumes (`volumes[].image`) require Kubernetes 1.36+.

## Enterprise MDM & Managed Policy Controls (`install.sh --dry-run` · `cub agent setup --team`)
- `CUB_MINI_MODE=team` — strict production holds (never unlocks on casual "yes"/"ok").
- `CUB_MINI_HOLD_PRODUCTION=strict` — refuses direct production mutations across retries.
- `CUB_MINI_RECORD=0` — turns off local prompt/change logging while keeping the `cub agent halt` PreToolUse kill switch active across Claude Code, Codex, and Antigravity.
- `CUB_NO_AUTO_DOWNLOAD=1` — disables progressive downloads of full `cub` / plugins (air-gapped/MDM).
- `CUB_NO_LOCAL_HUB=1` — enforces Cloud Hub only (disables laptop Local Hub).
- `CUB_NO_RELAY=1` — blocks `cub agent share` from contacting external relays (loopback only); `cub agent share --dry-run` previews keys without uploading.
- `CUB_MINI_TIPS=0` — silences optional upgrade/tip lines.
- `CUB_MINI_FINGERPRINT_ENV=0` (default) — `SessionStart` never reads `.env*` files on disk unless opted in (`=1`).
- `CUB_MINI_SIGNING_CERT` / `CUB_MINI_SIGNING_KEY` — optional SPIFFE/enterprise signing identity.
