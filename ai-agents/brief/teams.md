# ConfigHub for Teams — Pricing, Security & Second-Developer Path

> Human version: [`teams.html`](teams.html) · Plugin release: `v0.99.112` · Base URL: `https://confighub.github.io/helm-expt/ai-agents/`

Zero Hub is free and MIT open source forever on a single laptop. When a second developer, a remote sandbox (Coder / Daytona / CI), or a production approval wall joins, you promote the exact same local **Space** to **Cloud Hub** with no rewrite.

---

## 1. Tiers, Trial & Pricing Posture

| Tier | Who it is for | What runs | Pricing & access |
|---|---|---|---|
| **Zero Hub** *(+ optional offline Local Hub)* | Individual developers | `<7 MB` MIT local CLI & hooks (`~12 ms`) — or offline Apple Silicon Local Hub (`cub server local up`) | **Free forever (MIT OSS)** — zero account, zero login |
| **Cloud Hub (Teams)** | Multi-developer teams & cross-host sandboxes (Coder, Daytona, CI) | Hosted (`hub.confighub.com`) or self-hosted Helm Cloud Hub | Paid team plan · **Self-serve trial & current pricing at [confighub.com](https://confighub.com)** (or `hello@confighub.com`) |
| **Enterprise / AI Operations Factory** | Multi-cluster fleets & regulated orgs | Hosted or self-hosted Helm + GitOps (`Flux` / `Argo CD` / `Sveltos`) | Annual enterprise license · SSO/SCIM, OIDC/SPIFFE, fleet `ChangeSet`s, `cub audit` |

---

## 2. Security & Compliance Posture (Honest Facts)

- **Zero outbound hook calls in Zero Hub:** Local `PreToolUse` / `PostToolUse` hooks run strictly offline in `~12 ms` and store redacted history at `~/.confighub/agent-changes` (30-day retention).
- **Scoped agent credentials on Cloud Hub:** Agents receive scoped Ed25519 `ServiceAccount` keys (write staging, open `ChangeOrder` proposals, **HTTP `403`** on production approval). Never inject a personal owner token into a remote sandbox.
- **Zero plaintext secret storage:** ConfigHub stores structured non-secret AppConfigs, locks, and external secret *references* (Vault, AWS Secrets Manager, ESO, CSI via `cub secret list`). In `cub agent share --proxy`, the relay holds the proxied key in RAM for the invite TTL (default 2 h; recipient never sees it — self-host `agentauth-server` via `--server` if required).
- **Installer verification:** `install.sh` verifies `SHA256SUMS` for the `<7 MB` Zero Hub binary. Progressive full-`cub` download (`hub.confighub.com/cub/install.sh`) does not yet verify a checksum — disable automatic download with `CUB_NO_AUTO_DOWNLOAD=1` and install classic `cub` through your internal package mirror if required.
- **Compliance & data residency:** Teams with strict data-residency or audit requirements can run **self-hosted Cloud Hub via Helm** inside their own VPC/cluster today. For current SOC 2 status and security questionnaire packages, contact [confighub.com](https://confighub.com) (`hello@confighub.com`).

---

## 3. One Verified Path: Add Developer #2 + Production Approval Wall

Every command below is in the exact execution order matching the live `cub` binary:

### Step 1 — Owner signs in and adopts the app (creates base, staging & live Units)

Adopt the app folder once so ConfigHub creates the app's base, staging, and approval-gated `live` Spaces and config Units:

```sh
cub auth login
cub agent adopt . --name shop
```

### Step 2 — Owner promotes local Space decisions & locks as server-enforced guards

Omit `--yes` to preview what would be promoted without writing, then re-run with `--yes` to promote `.env`, `AppConfig/YAML`, JSON/TOML decisions, and attach server-enforced guards to the created unit (`--guard-unit` matches your config unit slug, e.g. `deploy-config` for `deploy-config.yaml`):

```sh
# Preview first (omit --yes):
cub agent push --cloud --space shop-staging \
  --apply-guards --guard-space shop-staging --guard-unit deploy-config
# Apply once reviewed:
cub agent push --cloud --space shop-staging \
  --apply-guards --guard-space shop-staging --guard-unit deploy-config --yes
```

### Step 3 — Owner mints a scoped proposer key & token for Developer #2 / sandboxes

Gate production on human approval and mint a scoped Ed25519 proposer identity (`staging = write`, `live = HTTP 403` from ConfigHub):

```sh
cub agent require-approval shop --variant live --agent dev-2
```

- **Important local side-effect:** `require-approval --agent` scopes that repo folder's agent config so coding-agent sessions opened inside that folder run as the restricted agent (`dev-2`). The human owner approves production from their own owner terminal/context (`cub variant approve --change-order ...`).
- **Local or Dev Container runs:** `require-approval` writes a scoped key (`~/.confighub/keys/dev-2.jwk`) and scoped `cub` context — pass `CUB_CONFIG` / `CUB_CONTEXT` directly.
- **Remote Coder / Daytona containers (env-var only):** Print a scoped bearer token from the agent's own context (`CUB_CONFIG=<agent-config> CUB_CONTEXT=<agent-context> cub auth get-token`, valid up to 24 h) and inject it as `CUB_TOKEN` alongside `CONFIGHUB_SPACE=shop-staging` (never inject a personal owner token; note that `cub serviceaccount token` tokens are OCI-registry-only, not Hub API tokens).
- **Important production wall boundary:** That HTTP `403` is enforced by **ConfigHub** (stopping agents from approving or mutating the `live` Space), **not** by Vercel or Fly.io. Keep raw `VERCEL_TOKEN` / `FLY_API_TOKEN` out of agent sandboxes (which `--in` strips automatically) so only the human owner or approved CI delivers approved changes to the host.

### Step 4 — Developer #2 (or fresh Coder / Daytona container) joins & owner approves 1:1

Developer #2 signs in (or a Coder/Daytona template injects `CUB_TOKEN` + `CONFIGHUB_SPACE=shop-staging`) and pulls live Cloud Hub locks into their local `<12 ms` hook cache:

```sh
cub auth login
export CONFIGHUB_SPACE=shop-staging
cub agent pull-locks --space shop-staging
cub agent card
```

`cub agent card` shows `(Cloud Hub locks synced · YYYY-MM-DD HH:MM UTC)` along with who set each lock — or warns honestly (`⚠ ConfigHub local hooks ON · Cloud Hub locks NOT synced`) if sync failed.

When an agent or teammate proposes a production change, the human owner approves and delivers 1:1 from their own owner terminal (`cub variant approve` approves on Cloud Hub followed by `cub agent deliver`; on Local Hub `cub mini approve` approves & delivers in one step):

```sh
cub changeorder list
cub variant approve --change-order shop-base/order-1 --note "Verified in staging"
cub agent deliver shop --compare
cub agent deliver shop
```

*(Want the exact same locks enforced on Pull Requests too? Add `confighubai/confighub-mini-plugin/review@v0` with `fail-on-locked: "true"` to GitHub Actions — it reads `confighub.starter.yaml` from the PR's base commit and fails the PR check if any locked key changes.)*

---

## 4. Answering "Who Changed It, Who Approved It, Where Did It Apply?"

- **Single service / laptop (Zero Hub):** `cub agent why <KEY>` and `cub agent changes --verify` (signed local trace).
- **Team Space / Cloud Hub:** `cub changeorder list --space <space>` (proposer, diff, approver, revision), `cub unit list --space <space>` (which units carry which revision and active guards), and `cub audit` (organization-wide audit log on Enterprise).
- **Emergency stop / key revocation:** `cub agent halt` stops local sessions immediately; `cub agent reach <NAME>` inspects every right held by a scoped key and `cub agent revoke <NAME>` revokes it on the Hub.

---

*Related:* [Developer Intro (`intro.md`)](intro.md) · [Principles & Doctrine (`principles.md`)](principles.md) · [Coder & Daytona Runbook (`with/coder.md`)](with/coder.md) · [Threat Model & Limits (`trust.md`)](trust.md)
