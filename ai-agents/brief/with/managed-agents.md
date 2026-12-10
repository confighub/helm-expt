# Guide 07 — Cloud Managed Agents (Anthropic WAG / OIDC → ServiceAccount) [Preview Blueprint]

> Status: Scoped ServiceAccounts, HTTP 403 prod-approval refusal, `cub agent run --test`, and `cub agent revoke` are live today (`v0.99.61`). Native OIDC/SPIFFE/WAG JWT exchange is an active Cloud Hub preview blueprint.

## Trust Boundary

1. **Zero static production secrets on cloud runners:** Never inject `VERCEL_TOKEN`, `FLY_API_TOKEN`, `sk_live_*`, or owner `CUB_TOKEN` into cloud coding-agent containers.
2. **Scoped ServiceAccount per runner:** Agents write `preview`/`staging` freely and open provisional `ChangeSet`s / `ChangeOrder`s for `live`, receiving HTTP `403` if they attempt to self-approve.
3. **Attribution on every mutation:** Stamp `CONFIGHUB_AGENT` and `CONFIGHUB_SESSION_ID` automatically (via `cub agent run claude|codex|agy --test`).

## Commands Live Today (`v0.99.61`)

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
