# Safe Teammate & Sandbox Env Handoff (`cub agent share` / `cub agent join`) — Agent Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/env-share.html`
Target: Share non-secret staging config + E2E-sealed test keys or request-capped brokered API proxies (`--proxy`) strictly in process memory — replacing Slack `.env` copy-paste.

## 0. One-Command Install (`cub` — `<7 MB` MIT)

```bash
# Recipient-only install (zero IDE hook edits — best for one-off `cub agent join`):
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh -s -- --no-setup

# Or full always-on install (wires hooks + /cub:* for Claude, Codex, Antigravity):
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh

# Or if you already have `cub` CLI v0.11+ installed:
cub plugin install confighubai/confighub-mini-plugin
```

## 1. Security Invariants (Enforced in Go, `v0.99.111`)

- `--mode test` is mandatory; live production patterns (`sk_live_*`, `rk_live_*`, `pk_live_*`, `whsec_live_*`, `prod_secret`, `production_key`, or keys containing `prod`) are structurally refused before leaving the owner's machine.
- **Stream isolation (`stdout` vs. `stderr`):** `cub agent share` writes **only** the recipient-safe invite card to `stdout` (safe to pipe or copy). Private owner controls (`X-Owner-Token`, proxy revoke URLs, and approval logs) go strictly to `stderr`.
- **Recipient label + key-fingerprint verification:** Passing `--for <recipient>` includes `--as <recipient>` in both printed `run` and `1st-run` join commands so copying the exact printed command works even when the recipient's local `$USER` differs. Any join request with a mismatched `--as` label is skipped automatically.
- **Explicit approve / decline:** Matching a self-reported label does not establish identity. Both sides print the 16-character ephemeral X25519 key fingerprint to `stderr`:
  - Recipient `stderr`: `Waiting for owner approval as "<label>" (key fingerprint: <fp>)...`
  - Owner `stderr`: `Approve join request <id> from "<label>" (key fingerprint: <fp>)? [y/N]: `
  - Answering **`y` / `yes`** seals and delivers settings/proxy tokens strictly into child-process memory (zero `.env` written to disk).
  - Answering **`n`** (or pressing Enter) sends `Action: "decline"` to the relay and verifies `status == "declined"`, immediately delivering an explicit `"was declined"` refusal to the recipient with zero credentials released and zero command execution.
  - Non-interactive `--approve-wait` refuses silent auto-approval unless `--yes` is explicitly passed for CI/scripts.
- **Tier-3 `--proxy` key handling (honest relay disclosure):** `--proxy` mints short-lived, request-capped `ch_proxy_...` tokens on the relay so **recipients and AI sandboxes never receive, see, or store the owner's real upstream API key**. However, **the relay itself receives and holds the owner's proxied API key in RAM for the invite's TTL** (default 2 h, never written to disk) so it can inject the key on forwarded upstream requests. If you do not want the default hosted relay (`https://confighub-env-relay.fly.dev`) holding a proxied key in RAM, self-host `cmd/agentauth-server` and pass `--server` (or `CONFIGHUB_AUTH_SERVER`).

## 2. Built-In `--proxy` Service Presets

| Service | Base URL env injected | Upstream URL | Auth header |
|---|---|---|---|
| `openai` | `OPENAI_BASE_URL` | `https://api.openai.com` | `Authorization: Bearer` |
| `anthropic` | `ANTHROPIC_BASE_URL` | `https://api.anthropic.com` | `x-api-key` |
| `stripe` | `STRIPE_API_BASE` | `https://api.stripe.com` | `Authorization: Bearer` |
| `resend` | `RESEND_BASE_URL` | `https://api.resend.com` | `Authorization: Bearer` |
| custom | `KEY_ENV:BASE_URL_ENV:UPSTREAM_URL` | user-supplied | `Authorization: Bearer` |

## 3. Canonical Commands (`cub agent share` / `cub agent join`)

```bash
# Owner shares non-secret staging env + capped OpenAI & Stripe test proxies for a named colleague
# (defaults to live stateless relay https://confighub-env-relay.fly.dev; override with --server or CONFIGHUB_ENV_RELAY):
cub agent share storefront --for reviewer@team --mode test --ttl 7200 --max-requests 50 \
  --proxy openai=OPENAI_API_KEY \
  --proxy stripe=STRIPE_SECRET_KEY \
  --approve-wait

# Teammate joins using the exact printed command (works even if their local $USER is "reviewer"):
cub agent join <invite-url> --as reviewer@team -- npm run dev

# Fresh machine (one-command install + PATH + join, zero .env on disk, zero IDE edits):
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh -s -- --no-setup && \
  export PATH="$HOME/.local/bin:$PATH" && \
  cub agent join <invite-url> --as reviewer@team -- npm run dev

# Or wrap a nono sandbox directly:
cub agent join <invite-url> --as reviewer@team -- nono run --allow-cwd -- claude -p "Run integration tests"
```

Compare the 16-char key fingerprint shown on both terminals (`stderr`), then type `y` to approve or `n` to decline immediately.

## 4. Self-Hosting the Stateless Relay (`cmd/agentauth-server`)

Ready-to-deploy files in `confighubai/confighub-mini`:
- `cmd/agentauth-server/Dockerfile`
- `cmd/agentauth-server/fly.toml`
- Health endpoint: `GET /healthz`
- Unfurlable invite preview page (with OpenGraph tags + 1st-run bootstrap command): `GET /env/{code}`

```bash
# Run locally for testing:
go run ./cmd/agentauth-server -listen 127.0.0.1:8787 -base-url http://127.0.0.1:8787

# Deploy to Fly.io:
fly deploy --config cmd/agentauth-server/fly.toml --dockerfile cmd/agentauth-server/Dockerfile
```

## 5. Verification Checklist

1. Verify live key refusal: `cub agent share app --mode test --include-test-key STRIPE_PROD_KEY` exits non-zero when value matches `sk_live_*`.
2. Verify stream isolation: `stdout` contains only the recipient invite card (no `X-Owner-Token` or `/revoke`); owner controls appear only on `stderr`.
3. Verify exact printed join command + fingerprint check: run with `--for reviewer@team --approve-wait` while recipient runs the exact printed `cub agent join <url> --as reviewer@team -- env` with a different `$USER`; confirm matching key fingerprints on both `stderr` streams, confirm `n` immediately returns `"was declined"` with zero output, and confirm `y` injects staging settings in memory with zero `.env` files created on disk.
