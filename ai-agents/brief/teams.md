# ConfigHub for Teams — Pricing, Security & Second-Developer Path

> Human version: [`teams.html`](teams.html) · Plugin release: `v0.99.109` · Base URL: `https://confighub.github.io/helm-expt/ai-agents/`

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

Every flag below matches the live `cub` binary verbatim:

### Step 1 — Owner signs in and promotes the local Space + locks

Omit `--yes` to preview what would be promoted without writing, then re-run with `--yes` to promote `.env`, `AppConfig/YAML`, JSON/TOML decisions, and convert local locks into server-enforced guards (`--guard-unit` is the unit slug matching your config file, e.g. `deploy-config` for `deploy-config.yaml`):

```sh
cub auth login
# Preview first (omit --yes):
cub agent push --cloud --space shop-staging \
  --apply-guards --guard-space shop-staging --guard-unit deploy-config
# Apply once reviewed:
cub agent push --cloud --space shop-staging \
  --apply-guards --guard-space shop-staging --guard-unit deploy-config --yes
```

### Step 2 — Owner adopts the app and mints a scoped proposer key

Adopt the app folder once (creating base, staging, and approval-gated `live` variants), then mint a scoped Ed25519 key for Developer #2, CI, or a sandbox (`staging = write`, `live = HTTP 403` from ConfigHub):

```sh
cub agent adopt . --name shop
cub agent require-approval shop --variant live --agent dev-2
```

- **Local or Dev Container runs:** `require-approval` writes a scoped key (`~/.confighub/keys/dev-2.jwk`) and scoped `cub` context — pass `CUB_CONFIG` / `CUB_CONTEXT` directly.
- **Remote Coder / Daytona containers (env-var only):** Mint a scoped `ServiceAccount` bearer token with classic `cub` (`cub serviceaccount token create <service-account> --space shop-staging`) and inject it as `CUB_TOKEN` alongside `CONFIGHUB_SPACE=shop-staging` (never inject a personal owner token).
- **Important production wall boundary:** That HTTP `403` is enforced by **ConfigHub** (stopping agents from approving or mutating the `live` Space), **not** by Vercel or Fly.io. Keep raw `VERCEL_TOKEN` / `FLY_API_TOKEN` out of agent sandboxes (which `--in` strips automatically) so only the human owner or approved CI delivers approved changes to the host.

### Step 3 — Developer #2 (or fresh Coder / Daytona container) joins the Space

Developer #2 signs in (or a Coder/Daytona template injects `CUB_TOKEN` + `CONFIGHUB_SPACE=shop-staging`) and syncs Cloud Hub locks into their local `<12 ms` hook cache:

```sh
cub auth login
export CONFIGHUB_SPACE=shop-staging
cub agent pull-locks --space shop-staging
cub agent card
```

If `CUB_TOKEN` or network sync fails inside a container, both `SessionStart` and `cub agent card` warn honestly (`⚠ ConfigHub local hooks ON · Cloud Hub locks NOT synced`) instead of pretending Cloud Hub locks are active.

### Step 4 — Human owner reviews, approves, and delivers production 1:1

When an agent or teammate proposes a production change, their key receives HTTP `403` on direct approval. The owner approves from their own terminal and delivers 1:1:

```sh
cub changeorder list
cub variant approve --change-order shop-base/order-1 --note "Verified in staging"
cub agent deliver shop --compare
cub agent deliver shop
```

---

## 4. Answering "Who Changed It, Who Approved It, Where Did It Apply?"

- **Single service / laptop (Zero Hub):** `cub agent why <KEY>` and `cub agent changes --verify` (signed local trace).
- **Team Space / Cloud Hub:** `cub changeorder list --space <space>` (proposer, diff, approver, revision), `cub unit list --space <space>` (which units carry which revision and active guards), and `cub audit` (organization-wide audit log on Enterprise).
- **Emergency stop / key revocation:** `cub agent halt` stops local sessions immediately; `cub agent reach <NAME>` inspects every right held by a scoped key and `cub agent revoke <NAME>` revokes it on the Hub.

---

*Related:* [Developer Intro (`intro.md`)](intro.md) · [Principles & Doctrine (`principles.md`)](principles.md) · [Coder & Daytona Runbook (`with/coder.md`)](with/coder.md) · [Threat Model & Limits (`trust.md`)](trust.md)
