# Guide 07 — Cloud Managed Agents (Anthropic WAG / OIDC → ServiceAccount) [Preview Blueprint]

> Status: Scoped ServiceAccounts, HTTP 403 prod-approval refusal, `cub agent run --test`, and `cub agent revoke` are live today (`v0.99.63`). Native OIDC/SPIFFE/WAG JWT exchange is an active Cloud Hub preview blueprint.

## Trust Boundary

1. **Zero static production secrets on cloud runners:** Never inject `VERCEL_TOKEN`, `FLY_API_TOKEN`, `sk_live_*`, or owner `CUB_TOKEN` into cloud coding-agent containers.
2. **Scoped ServiceAccount per runner:** Agents write `preview`/`staging` freely and open provisional `ChangeSet`s / `ChangeOrder`s for `live`, receiving HTTP `403` if they attempt to self-approve.
3. **Attribution on every mutation:** Stamp `CONFIGHUB_AGENT` and `CONFIGHUB_SESSION_ID` automatically (via `cub agent run claude|codex|agy --test`).

## Commands Live Today (`v0.99.63`)

```bash
# 1. Require human approval on live and mint a scoped agent identity
cub agent require-approval billing --variant live --agent cloud-runner-1
cub agent reach cloud-runner-1

# 2. Launch an isolated session (strips owner/cloud prod tokens, refuses sk_live_* under --test)
cub agent run claude --agent cloud-runner-1 --test -- -p "Tune checkout retries in staging"

# 3. Owner reviews and approves exact revision once
cub changeorder list
cub variant approve --change-order billing-live/ORDER

# 4. Revoke an agent immediately if needed
cub agent revoke cloud-runner-1
```

## OIDC / WAG Federation Blueprint (Preview)

- Cloud runner obtains a short-lived workload JWT (Anthropic WAG, GitHub Actions OIDC, or K8s SPIFFE SVID).
- Exchanges JWT against Cloud Hub token-exchange endpoint bound to one target `Space` + role (`ProposeOnly` on `live`, `Write` on `staging`).
- Short TTL (15m) eliminates long-lived key files on ephemeral runners.

## Related Reading — Scope Map vs. Multi-Agent Systems Problems

Ref: Katelyn Lesse, *"The new set of problems for engineers to solve"* (`https://www.katelynlesse.com/blog/new-problems-for-engineers-to-solve`, Oct 2026):

1. **Agent runtimes (Complementary):** ConfigHub does not build compute runtimes; it provides the durable config plane underneath Daytona, Unikraft, `nono`, and K8s 1.36+ OCI volumes so intent survives teardown.
2. **Identity, consent & agent-to-agent trust (Direct fit for config & ops):** Scoped ServiceAccounts + auto `agent_id`/`session_id`, server-enforced human consent (`HTTP 403` on self-approval), and 0/13 bypassed on spoofed agent-to-agent handoffs (vs. 13/13 without gates). Native OIDC/WAG JWT exchange is the preview spike above.
3. **Security & isolation (Pairs with OS sandboxes):** OS sandboxes (`nono`, Daytona) confine the kernel; ConfigHub caps config blast radius so prompt-injected memory cannot unlock guarded fields, inject `sk_live_*`, or push prod, while atomic OCI rollouts patch CVEs / NIST PQC at fleet scale.
4. **Tamper-proof monitoring & halting (Direct fit for config & creds):** Server-side `cub audit` + Open Intent/OTel Spec (`brief/spec.md`) sit outside the agent's writable workspace; `cub agent halt` + `cub agent revoke` stop writes; OSC 7501 flags blocked loops. (Does not replace general LLM anomaly detection; immediate hosted-session revocation vs. token TTL is on the roadmap.)
