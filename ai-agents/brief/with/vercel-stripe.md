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

## 1b. Canonical Zero Hub Start (`v0.99.84`)

```bash
cub agent connect vercel stripe            # persist stack metadata durably in Space
cub agent claude --in nono                 # or plain `cub agent claude` (auto-refuses sk_live_*/rk_live_*/pk_live_*)
cub agent test                             # 2-second offline hold self-test
cub agent lock STRIPE_MODE --reason "Keep staging on Stripe test mode"   # lock a setting KEY name (not a filename)
```

## 2. Production Command Holds (Enforced by Plugin `PreToolUse` Hook)

The following direct production mutations are held so a human approves once instead of letting an agent mutate prod directly:
- `vercel env add ... production`, `vercel env rm ... production`, `vercel --prod -e` / `vercel deploy --prod -e` (env/secret mutations; plain `vercel --prod` without env flags is not held)
- `fly secrets set`, `fly secrets import`, `fly deploy -e` (plain `fly deploy` without env flags is not held)
- `heroku config:set`
- Any write placing `sk_live_*`, `rk_live_*`, `pk_live_*`, `whsec_live_*`, or prod secret keys into test-mode commands

Approved staging → production path:
1. Link host once (`vercel link` or `fly launch`).
2. Promote local Space & locks into a Hub (`cub agent push`, or `/confighub:staging` inside Claude Code).
3. Human approves once: `cub variant approve --change-order`.
4. Deliver approved settings (via Hub delivery target or legacy compatibility alias `cub repo deliver`).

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
cub repo starter-export --out confighub.starter.yaml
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
# Owner creates a test-mode invite (live keys structurally refused):
cub agent share <app> --mode test --ttl 7200 --max-requests 50 \
  --proxy openai=OPENAI_API_KEY \
  --proxy stripe=STRIPE_TEST_KEY

# Teammate runs in memory (never writes secrets to disk):
cub agent join <invite-url> -- npm run dev
```

## 5. Verification Checklist

1. `cub agent status --json` exits `0`.
2. `cub agent changes --export-md` outputs redacted diff summary with zero secret values.
3. Confirm no live keys (`sk_live_`, `whsec_live_`) exist in `.env.example` or `confighub.starter.yaml`.
