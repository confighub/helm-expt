# Helm CVEs, 50-Cluster Rightsizing & AI Operations Factory — Agent Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/helm-fleet.html`
Full 8-slide narrative: `https://confighub.github.io/helm-expt/ai-agents/brief/factory-deck.html`
Target: Execute post-install operational writes (CVE remediation, CPU/memory rightsizing, policy-gated multi-cluster rollouts) through ConfigHub's API & ChangeSets while keeping production approvals strictly human.

## 1. Core Architectural Rule

- **Install vs. Operate:** Helm and Git install and package applications; ConfigHub owns post-install operational writes, protected field overrides, and cross-fleet promotion.
- **Write Plane:** Always write via the ConfigHub API / `cub` CLI (`cub function set`, `cub draft`, `cub changeset`) — never pull/push Git locally to make operational edits.
- **Human Gate:** Agent credentials (`ServiceAccount`) can query, draft, dry-run, and open ChangeSets/ChangeOrders, and receive HTTP `403` on production approvals.

## 2. Fleet Query + Atomic CVE Remediation / Rightsizing

```bash
# 1. Query affected workloads across Spaces/clusters
cub unit list --where "Data.image LIKE '%nginx:1.25%'"

# 2. Open a provisional ChangeSet (does not block other Releases of the Space)
cub changeset create --space <base-space> <slug> \
  --description "<concise operational reason + evidence>"

cub variant changeset open <base-space> <base-space>/<slug> --where "Slug = 'deployment'"

# 3. Apply a structured ConfigHub function (preserves unrelated fields & comments)
cub function set --space <base-space> --changeset <base-space>/<slug> \
  --unit deployment set-container-resources web all "" 1Gi 1

# 4. Preview exact mutations across every downstream cluster/variant before closing
cub variant promote --where-space "ComponentID = '<component-id>'" --dry-run -o mutations
```

## 3. Concurrent Drafting Without Locking Live Spaces (`cub draft`)

When multiple agents or engineers edit the same Space concurrently:

```bash
cub draft create <space> <draft-name> --where "Slug = 'deployment'"
cub function set --space <space>-draft-<draft-name> --unit deployment \
  set-container-resources web all "" 1Gi 1
cub draft diff <space>/<draft-name>
cub draft propose <space>/<draft-name> --request-review <human-owner>
```

## 4. Field Overrides That Survive Upstream Helm Upgrades

- Lock tuned operational fields (e.g., `resources.limits.memory`, `replicas`, CVE image pins) with explicit guards + rationale so subsequent upstream Helm chart upgrades merge cleanly without reverting fleet tuning.
- Keep AI context (`AGENTS.md`, runbooks, incident notes) alongside structured YAML in the same Space using ConfigHub's `.md`/`.txt` frontmatter support.

## 5. Verification & Handoff to Human Owner

1. Confirm dry-run output (`--dry-run -o mutations`) matches only intended resources and clusters.
2. Confirm `cub agent status --json` attributes the session (`agent_id` + `session_id`).
3. Present the exact diff, affected cluster count, and ChangeOrder/Web GUI link to the human owner for 1-tap production approval (`cub variant approve --change-order <space>/<slug>`).
4. Delivery happens automatically via OCI to Argo CD, Flux, or `cub` targets once approved.
