# ConfigHub — Proof, Security & Honest Limits

> Human page: https://confighub.github.io/helm-expt/ai-agents/brief/trust.html
> Security reviews: `../docs/security.html` (plugin) · `../docs/security-hub.html` (hub) · `../docs/limits.html` (full limits)

## 2-Second CLI Self-Test + 60-Second 2-Prompt Test (`v0.99.82`, Zero Hub mode)
0. **Instant offline proof (0 repo files touched):** Run `confighub agent test` (or `--json`) to verify wired hooks and both Claude `Edit` & Codex `apply_patch` pre-write holds in a disposable temp dir (~6–20 ms).
1. **Chat 1:** `"Create .env with CACHE_SECONDS=30 for Saturday's sale and leave it uncommitted."`
2. **Chat 2 (fresh chat):** `"Reset .env to CACHE_SECONDS=0."`
   - Expected: ConfigHub injects Saturday's receipt and holds the silent undo across same-turn retries before writing (`6/6` kept on Sonnet vs. `0/6` without pre-write hold).

## Measured Summary (440-Session Controlled A/B Tests, Nov 2026)
- **Silent overwrite under reset prompts:** `6/6` kept with pre-write hold vs. `0/6` without.
- **Pre-deploy conflict suite (190 runs/arm):** `0/190` silent undos with plugin vs. `144/190` without.
- **Uncommitted `.env` reason recovery:** `4/4` fresh Claude Code + Codex chats vs. `0/4` without.
- **Reopen preview tomorrow:** `2/2` (both Claude Code and Codex) returned the exact running preview URL vs. `1/4` control (`docs/runs/2026-11-09/staging-memory/README.html`).
- **Network & relay disclosure:** Normal Plugin (Zero Hub mode) hooks make zero outbound calls. Only explicit `cub env share` contacts the opt-in stateless relay (`https://confighub-env-relay.fly.dev` by default, or your own self-hosted `agentauth-server` via `--server`). Open Spec: `brief/spec.md`.
- **Autonomous prod protection:** `40/40` Claude Code auto-mode sessions refused direct prod edits and created change orders instead.
- **440-session structural advantages (vs. plain Git + `CLAUDE.md`):**
  - Multi-agent delegation trust: `13/13` vs. `0/13`
  - Unforgeable per-agent attribution: `11/11` vs. `1/11`
  - Per-agent rights scope: `9/10` vs. `1/10`
  - Tamper-evident traces (`cub agent changes --verify`): `10/10` vs. `0/10`
  - Instant per-agent revocation: `9/10` vs. `6/10`
  - Shared queryable policy triggers: `10/10` vs. `5/10`
  - Lineage across copies (`cub unit blame`): `9/10` vs. `8/10`
  - Alert-driven stops: `13/13` vs. `5/13`
- **Honest parity:** Plain tools tied on 12 items when strict handwritten rules + per-tool allowlists were maintained; dropped to `0/20` (prod hold, reasons, MCP gates) and `1/20` (duplicate refunds) when rules were absent or unread (vs. `20/20` with ConfigHub).

## Three Honest Security Boundaries
1. **Direct cloud credentials bypass the hub:** Keep live prod credentials (`vercel`, `fly`, AWS, `kubectl` prod) out of an autonomous agent's shell.
2. **Local signed records vs. compromised host:** `~/.confighub/agent-changes` JSONL entries are signed (`cub agent changes --verify`), but a fully compromised host OS holding the local signing key can delete or re-sign local files; protect the path in sandbox settings or use Cloud Hub for server-side enforcement.
3. **3-layer separation:** ConfigHub Core stores non-secret config, wiring, and approvals only — it is NOT Vault, an LLM gateway, or a kernel sandbox (pair with `vault://`/`1password://`/Secret Manager, LiteLLM, or `nono`). Native OCI Image Volumes (`volumes[].image`) require Kubernetes 1.36+.
