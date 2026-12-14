# App · Access · Deploy — Build & Ship an Agentic App in 5 Minutes

**Stacks:** **Vercel + Supabase/Stripe** (primary) and **Fly.io + Postgres** (companion)
**CLI surface:** Strictly canonical `cub <noun> <verb>` (`cub env preview`, `cub env try`, `cub env share`, `cub env join`, `cub variant approve`, `cub repo deliver`, `cub local push`) — zero new nouns or verbs.
**Goal:** Give coding agents and teammates easy preview environments, safe read-only staging data access (zero secrets on disk), approval-gated live data bindings, and a 1-command upgrade to Cloud Hub when your team grows.

---

## Before vs. After

- **Before:** Fragile `.env.local` files on every laptop, raw keys pasted in Slack to share a preview, agents burning tokens guessing env vars or silently undoing fixes across chats, and all-or-nothing access to production.
- **After:** Named preview & staging environments (`cub env preview`, `cub env try`), zero-secret teammate sharing (`cub env share --mode test --proxy`), read-only staging data vs. approval-gated live data bindings (`cub variant approve --change-order` -> `cub repo deliver`), and 1-command team graduation (`cub local push`).

---

## 1. Install (60 seconds, Zero Hub)

Claude Code:
```bash
claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install confighub@confighub
```

Homebrew (Codex / Cursor / Antigravity / standalone `confighub` CLI on `$PATH`):
```bash
brew install confighub/tap/confighub-plugin && confighub repo attach
```

*(**CLI & tier note:** Inside Claude Code, `/confighub:why`, `/confighub:changes`, `/confighub:staging`, and `/confighub:to-hub` work without `cub` on `$PATH`; for terminal `cub ...` commands, install `cub` CLI v0.11+ from `https://docs.confighub.com` or use `confighub ...` via Homebrew. Local recall/holds work offline in **Zero Hub**; `cub env share --proxy` uses a stateless relay with no Hub required; named previews (`cub env preview` / `cub env try`) and live approvals use **Local Hub** (`cub local staging`) or **Cloud Hub** (`cub auth login`).)*

---

## 2. APP — Create Staging & Named Preview Envs (No Git PR Ceremony)

Attach your Vercel or Fly app to isolated staging and live variants:

```bash
# Link your host once (choose one)
vercel link          # Option A: Vercel + Supabase / Stripe
# or:
fly launch           # Option B: Fly.io + Postgres

# Initialize staging + live separation (or type /confighub:staging in Claude Code)
cub local staging
```

Run your app against isolated staging settings or spin up named feature previews without clobbering teammates or parallel agent worktrees:

```bash
# Run locally with durable staging config
cub env preview --staging

# Create a named preview copy (dynamic preview slots for agents or features)
cub env try myapp partner-certifier

# List active named previews
cub env tries myapp
```

If an agent makes a bad config edit, undo only the configuration change without resetting your source code:

```bash
cub agent why DATABASE_URL
cub agent undo
```

---

## 3. ACCESS — Read-Only Staging Data vs. Approval-Gated Live Bindings

### A. Staging: Real test/read-only data, zero secrets on disk
Bind your staging variant to a **read-only / test Supabase branch, Stripe test key, or staging Postgres role** — never live production credentials.

Share that exact working preview environment with a teammate or isolated agent sandbox (Daytona / `nono`) without pasting `.env` in Slack:

```bash
# Owner (built-in presets: openai, anthropic, stripe, resend — plus custom=KEY_ENV:BASE_URL_ENV:UPSTREAM_URL):
cub env share myapp --mode test --ttl 7200 --max-requests 100 \
  --proxy stripe=STRIPE_TEST_KEY \
  --proxy custom=SUPABASE_STAGING_ANON_KEY:SUPABASE_URL:https://<staging-ref>.supabase.co

# Owner (Fly + Postgres / OpenAI example):
cub env share myapp --mode test --ttl 7200 --max-requests 100 \
  --proxy openai=OPENAI_API_KEY
```

*(Built-in `--proxy` presets in `v0.99.69`: `openai`, `anthropic`, `stripe`, `resend`. Use `custom=KEY_ENV:BASE_URL_ENV:UPSTREAM_URL` for any other HTTP API such as a staging Supabase project. A request cap alone does not make a service read-only — pair it with a restricted test/read-only upstream credential.)*

Teammate joins in one command (secrets stay strictly in memory, never written to `.env`):

```bash
cub env join "<invite-url>" -- npm run dev
```

### B. Live: Approval-gated data bindings
Lock sensitive production keys locally and require human review before any live binding or production deploy runs:

```bash
# Lock sensitive keys locally against accidental agent overwrites
cub agent lock DATABASE_URL --reason "Live Postgres URL — never overwrite from staging"

# Gate the live variant on human approval and mint a scoped agent key
cub agent require-approval myapp --variant live --agent claude-dev
```

When an agent proposes switching a live setting or data binding (e.g., pointing a new service at live Supabase/Postgres or updating Stripe live webhook config), ConfigHub holds the write and opens a reviewable **ChangeOrder** with the exact field diff and agent's quoted reason.

---

## 4. DEPLOY — Human Approval & 1:1 Delivery to Vercel or Fly

Review pending ChangeOrders, approve once, and deliver 1:1 to your host:

```bash
# Inspect pending live proposals
cub changeorder list

# Approve exact revision (human owner; agent's own key is refused)
cub variant approve --change-order myapp-live/<order-id> --note "Verified on staging preview"

# Deliver approved production settings 1:1 to Vercel or Fly.io
cub repo deliver myapp
```

---

## 5. UPGRADE FOR TEAMS — Seamless Zero → Local → Cloud Hub

When a teammate needs shared access, multi-person approvals, RBAC, or you graduate the app from Vercel/Fly to Kubernetes (Argo CD, Flux, Sveltos, Upbound), promote the exact same app and history to **Cloud Hub** (`https://hub.confighub.com`) with zero rewrite:

```bash
cub auth login
cub local push
```

## Clean Scope Boundary
- **App hosting & test DBs:** Vercel, Fly.io, Unikraft, Daytona, Kubernetes.
- **Runtime end-user data proxy / row-level auth:** Enterprise identity & API gateways.
- **ConfigHub:** Durable structured config, named preview variants (`cub env preview` / `cub env try`), zero-secret delivery (`cub env share --proxy`), human-approved live data bindings (`ChangeOrder`), 1:1 `cub repo deliver`, and seamless graduation to Cloud Hub for teams.
