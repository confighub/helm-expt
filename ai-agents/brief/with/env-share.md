# Safe Teammate & Sandbox Env Handoff (`cub env share` / `join`) — Agent Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/env-share.html`
Target: Share non-secret staging config + E2E-sealed test keys or request-capped brokered API proxies (`--proxy`) strictly in process memory — replacing Slack `.env` copy-paste.

## 1. Security Invariants (Enforced in Go)

- `--mode test` is mandatory; live production patterns (`sk_live_*`, `rk_live_*`, `pk_live_*`, `whsec_live_*`, `prod_secret`, `production_key`, or keys containing `prod`) are structurally refused before leaving the owner's machine.
- E2E-sealed test keys use ephemeral X25519 keypairs (`agentauth.SealToPublicKey` / `OpenSealed`) and are decrypted strictly in child-process memory by `cub env join` (nothing written to `.env` on disk).
- Tier-3 `--proxy` grants mint short-lived, request-capped `ch_proxy_...` tokens on the relay so neither teammates nor sandboxes ever possess the owner's real upstream API key.

## 2. Built-In `--proxy` Service Presets

| Service | Base URL env injected | Upstream URL | Auth header |
|---|---|---|---|
| `openai` | `OPENAI_BASE_URL` | `https://api.openai.com` | `Authorization: Bearer` |
| `anthropic` | `ANTHROPIC_BASE_URL` | `https://api.anthropic.com` | `x-api-key` |
| `stripe` | `STRIPE_API_BASE` | `https://api.stripe.com` | `Authorization: Bearer` |
| `resend` | `RESEND_BASE_URL` | `https://api.resend.com` | `Authorization: Bearer` |
| custom | `KEY_ENV:BASE_URL_ENV:UPSTREAM_URL` | user-supplied | `Authorization: Bearer` |

## 3. Commands

```bash
# Owner shares non-secret staging env + capped OpenAI & Stripe test proxies
# (defaults to live stateless relay https://confighub-env-relay.fly.dev; override with --server or CONFIGHUB_ENV_RELAY):
cub env share <app> --mode test --ttl 7200 --max-requests 50 \
  --proxy openai=OPENAI_API_KEY \
  --proxy stripe=STRIPE_TEST_KEY \
  --approve-wait

# Teammate or sandbox joins strictly in memory:
cub env join <invite-url> -- npm run dev

# Or wrap nono sandbox directly:
cub env join <invite-url> -- nono run --allow-cwd -- claude -p "Run integration tests"
```

## 4. Self-Hosting the Stateless Relay (`cmd/agentauth-server`)

Ready-to-deploy files in `confighubai/confighub-mini`:
- `cmd/agentauth-server/Dockerfile`
- `cmd/agentauth-server/fly.toml`
- Health endpoint: `GET /healthz`
- Unfurlable Vo invite preview page (with OpenGraph tags + 1st-run bootstrap command): `GET /env/{code}`

```bash
# Run locally for testing:
go run ./cmd/agentauth-server --listen :8787 --base-url http://127.0.0.1:8787

# Deploy to Fly.io:
fly deploy --config cmd/agentauth-server/fly.toml --dockerfile cmd/agentauth-server/Dockerfile
```

## 5. Verification Checklist

1. Verify live key refusal: `cub env share app --mode test --include-test-key STRIPE_PROD_KEY` exits non-zero when value matches `sk_live_*`.
2. Verify `/env/{code}` returns HTTP `200` with `og:title` and `1st-run` install+join command.
3. Verify `cub env join <url> -- env` injects staging settings in memory and creates zero `.env` files on disk.
