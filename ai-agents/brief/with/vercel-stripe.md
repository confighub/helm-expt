# Vercel, Fly.io, Supabase & Stripe Apps — Agent Setup Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/vercel-stripe.html`
Built-in starters: `nextjs-vercel`, `vercel`, `rails-fly`, `stripe`, `supabase`, `openai`, `resend-mail`, `unikraft`
Target: Attach ConfigHub local guards, safe staging-to-production delivery, PR config review, and zero-key teammate env sharing to a web app repository.

## 1. Detect Existing Stack Signals

Inspect the repository root before proposing changes:
- Vercel: `.vercel/project.json`, `vercel.json`, `next.config.*`
- Fly.io: `fly.toml`
- Cloudflare / Netlify: `wrangler.toml`, `wrangler.json`, `wrangler.jsonc` (JSONC lock protection supported), `netlify.toml`
- Managed services in `.env` / `.env.example` / `.env.local` (inspect filenames only during Step 0 — never read secret values): `STRIPE_*`, `SUPABASE_*`, `OPENAI_*`, `RESEND_*`, `DATABASE_URL`

## 1b. Canonical Zero Hub Start (60 Seconds, Zero Account)

```bash
# Install <7 MB MIT cub + wire hooks (if not installed yet):
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh

# Rehearse a Vercel production hold safely in /tmp (never modifies your real repo):
cub agent story prod-hold --with vercel

# Or attach directly to your Vercel + Stripe repo:
cub agent starter vercel --space shop-staging --save   # saves confighub.starter.yaml for teammates
cub agent connect vercel stripe                        # durable stack connection in this Space
cub agent lock STRIPE_MODE --space shop-staging --reason "Keep staging on Stripe test mode"
cub agent claude --space shop-staging --in nono        # wraps Claude in nono + refuses sk_live_*/rk_live_*/pk_live_*
cub agent test                                         # 2-second offline hold self-test

# Optional (once `vercel link` is run): compare recorded reason against live Vercel prod read-only:
cub agent why STRIPE_MODE --vercel production
```

## 2. Production Command Holds (Enforced by Plugin `PreToolUse` Hook)

The following direct production mutations are held so a human approves once instead of letting an agent mutate prod directly:
- `vercel env add ... production`, `vercel env rm ... production`, `vercel --prod -e` / `vercel deploy --prod -e` (env/secret mutations; plain `vercel --prod` without env flags is not held)
- `fly secrets set`, `fly secrets import`, `fly deploy -e` (plain `fly deploy` without env flags is not held)
- `heroku config:set`
- Any write placing `sk_live_*`, `rk_live_*`, `pk_live_*`, `whsec_live_*`, or prod secret keys into test-mode commands

Approved staging → production path (Zero Hub → Hub):
1. Link your hosting project once (`vercel link` or `fly launch`).
2. Promote your local Space and locks into Cloud Hub (or optional Mac Local Hub via `cub server local up`):
   ```bash
   cub auth login
   cub agent push --cloud --space shop-staging --apply-guards --yes
   ```
3. In a Hub, each environment (`staging`, `production`) is a **variant**, and proposed promotions wait in a **ChangeOrder** until a human signs off once:
   ```bash
   cub changeorder list
   cub variant approve --change-order shop-base/order-1 --note "Verified in staging"
   ```
4. Once approved, compare and deliver the exact approved settings 1:1 to Vercel or Fly.io (`cub agent deliver <app> --compare` then `cub agent deliver <app>`) with an immutable audit trail.

## 3. Drop-In Repo Artifacts (Optional, Ask User Before Writing)

### A. Quiet PR Config Review Action (`.github/workflows/config-review.yml`)
```yaml
name: Configuration review
on: pull_request
permissions:
  contents: read
  pull-requests: write
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: confighubai/confighub-mini-plugin/review@v0
```

### B. 1-File Non-Secret Starter (`confighub.starter.yaml`)
```bash
cub agent starter --save --out confighub.starter.yaml
```
Automatically strips every detected credential while preserving non-secret settings and recorded reasons.

### C. Concise `AGENTS.md` Note
```markdown
## Config safety
- Non-secret defaults and reasons are exported in `confighub.starter.yaml` (never commit secrets or `.env`).
- Never reset working `.env` / `.env.local` values from `.env.example` or run direct production env/secret commands (`vercel env add ... production`, `vercel --prod -e`, `fly secrets set`, `heroku config:set`) without human approval.
```

## 4. Safe Teammate Env Handoff (Zero Raw Key Sharing)

```bash
# Owner creates a named, test-mode invite (live keys structurally refused; zero raw keys sent):
cub agent share <app> --for <teammate> --mode test --ttl 7200 --max-requests 50 \
  --proxy openai=OPENAI_API_KEY \
  --proxy stripe=STRIPE_SECRET_KEY \
  --approve-wait

# Teammate joins in memory (1-line <7 MB install if they don't have cub yet; zero .env written to disk):
cub agent join <invite-url> --as <teammate> -- npm run dev
```

## 5. Verification Checklist

1. `cub agent status --json` exits `0`.
2. `cub agent changes --export-md` outputs redacted diff summary with zero secret values.
3. Confirm no live keys (`sk_live_`, `whsec_live_`) exist in `.env.example` or `confighub.starter.yaml`.
