# Helm CVEs, 50-Cluster Rightsizing & AI Operations Factory — Agent Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/helm-fleet.html`
Full 8-slide narrative: `https://confighub.github.io/helm-expt/ai-agents/brief/factory-deck.html`
Target: Execute post-install operational writes (CVE remediation, CPU/memory rightsizing, policy-gated multi-cluster rollouts) through ConfigHub's API & ChangeSets while keeping production approvals strictly human.

## 0. Selective Handoff: When to Use ConfigHub Workshop (`site/llms.txt`)

Stay in `ai-agents/` (`confighubai/confighub-mini-plugin`: `cub agent`, `cub bundle`) for local agent memory/holds, Space-scoped sandboxes, and Hub ChangeSets. **Switch to or pair with the ConfigHub Workshop** ([`../../../site/llms.txt`](../../../site/llms.txt) · `https://confighub.github.io/helm-expt/site/llms.txt`, `confighub/workshop` plugin — zero command collisions with `cub agent`/`cub bundle`) whenever the repo hits any of these Kubernetes/Helm triggers:

- **Three clean `cub` plugins (zero command collisions):**
  | Plugin install command | Verbs owned | When to add |
  |---|---|---|
  | `cub plugin install confighubai/confighub-mini-plugin` | `cub agent`, `cub bundle` | Always-on/Space agent memory, holds, sandboxes, OCI Config Bundles |
  | `cub plugin install confighub/cub-secret` | `cub secret` | Indexing ESO `ExternalSecret` / CSI secret references (zero plaintext secrets) |
  | `cub plugin install confighub/workshop` | `cub config`, `cub stack`, `cub flux`, `cub argo`, `cub package` | Silent Helm values bugs, Bitnami chart replacements, Flux/Argo drift plans, AICR/GPU stacks |
- **Silent Helm `values.yaml` override bugs or template drift:** `cub config values` and `cub config diff` inspect which values actually took effect vs. were silently ignored.
- **Bitnami chart deprecation / broken image pulls:** browse vetted OCI alternatives in `site/charts/` (`https://confighub.github.io/helm-expt/site/charts/index.html`) and install via `cub package install`.
- **Flux or Argo CD cluster drift planning:** `cub flux plan` / `cub argo plan`.
- **NVIDIA AICR / EKS GPU inference stacks (local laptop sandbox or cluster):** `cub stack sandbox eks-inference` (runs locally without requiring a real AWS cluster or GPU) and `cub package install`.
- **Kubara multi-cluster catalogs or local k3d/kind Workshop sandboxes:** `cub kubara`, `site/redis-walkthrough.html`.

## 1. 60-Second Zero Hub Win (Read-Only, Zero Cluster Credentials Required)

Before connecting a Hub or touching any cluster, map every Helm/Kustomize/Argo/Flux workload in your GitOps repo offline:

```bash
# Install <7 MB MIT cub + wire hooks (or: cub plugin install confighubai/confighub-mini-plugin if you already have cub):
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh

# Zero-cluster-call offline inventory of Kustomize/Helm/Argo/Flux configs in this repo:
cub agent inventory                    # verify zero repo writes: git status --short

# Read-only K8s managedFields drift check (when kubeconfig is present):
cub agent drift

# Safe 60s GitOps fleet rehearsal in /tmp (never modifies your real repo):
cub agent story gitops-fleet
```

- **Start locally in a GitOps repo (Zero Hub → Hub):** Launch an agent non-globally inside a durable Space (`cub agent claude --space fleet-staging --with flux`), lock tuned setting **key names** inside `values.yaml` / `AppConfig/YAML` / K8s manifests (`cub agent lock <KEY_NAME> --reason "..."` — pass a setting key name like `replicas`, NOT a filename), and graduate local edits + schema-aware guards directly into a Hub Space via `cub agent push --cloud --space fleet-staging --apply-guards --guard-space fleet-staging --guard-unit <unit> --yes`.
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

cub variant changeset open --where-space "ComponentID = '<component-id>'" --changeset <base-space>/<slug>

# 3. Apply a structured ConfigHub function (preserves unrelated fields & comments)
cub function set --space <base-space> --changeset <base-space>/<slug> \
  --unit deployment set-container-resources web all "" 1Gi 1

# 4. Preview exact mutations across every downstream cluster/variant before closing
cub variant promote --where-space "ComponentID = '<component-id>'" --dry-run -o mutations
cub variant changeset close --where-space "ComponentID = '<component-id>'" --changeset <base-space>/<slug>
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
- **Zero-Plaintext Secret Refs (Ops Factory Primitive — ESO & CSI visibility):** install the official `confighub/cub-secret` plugin to index `ExternalSecret` and `SecretProviderClass` references across Spaces and clusters with **zero plaintext secrets stored in ConfigHub** and zero cluster credentials:
  ```bash
  cub plugin install confighub/cub-secret
  cub secret list -o wide
  ```

## 4b. Beyond Env Vars: Structured `AppConfig/YAML` & K8s 1.36+ OCI Config Bundles (`cub bundle`)

When app config grows past flat `KEY=VALUE` environment variables (nested YAML files, Grafana dashboard JSONs, routing policies):
- **Local offline authoring & validation (Zero Hub — on disk, no registry needed):**
  ```bash
  cub bundle init --app <service>
  cub bundle validate ./cfg
  cub bundle build ./cfg --out dist/bundle.oci
  cub bundle inspect dist/bundle.oci
  cub bundle podspec --ref ghcr.io/<org>/<service>@sha256:...
  ```
- **Hub / OCI registry delivery (Cloud Hub / Ops Factory — requires authenticated Hub or registry):**
  - Promote structured `AppConfig/YAML` units (`config/service.yaml`, dashboards) into Hub Spaces with `cub agent push` (linked to `ConfigMap`s or packaged into immutable OCI artifacts).
  - Push digest-pinned OCI Config Bundles (`cub bundle push` / Hub OCI server) and mount them read-only via Kubernetes 1.36+ native `volumes[].image` so pods get immutable, versioned config bundles without cramming Grafana JSONs into ConfigMaps.

## 5. Verification & Handoff to Human Owner

1. Confirm dry-run output (`--dry-run -o mutations`) matches only intended resources and clusters.
2. Confirm `cub agent status --json` attributes the session (`agent_id` + `session_id`).
3. Present the exact diff, affected cluster count, and ChangeOrder/Web GUI link to the human owner for 1-tap production approval (`cub variant approve --change-order <space>/<slug>`).
4. Delivery happens automatically via OCI to Argo CD, Flux, or `cub` targets once approved.

## 6. Fleet Blitz Example: Post-Quantum Cryptography (NIST `ML-KEM` / `ML-DSA`) via OCI

- Interactive storyboard: `https://confighub.github.io/helm-expt/ai-agents/storyboards.html#pqc-fleet`
- Slide 6 architecture diagram: `https://confighub.github.io/helm-expt/ai-agents/agentic-ops.html#slide-6`
- 64s silent demo video: `https://github.com/confighub/helm-expt/releases/download/demo-videos-v1/05-slide6-pqc-fleet-blitz-oci.mp4`
- Workflow: query legacy `TLSv1.2`/`RSA-2048` workloads via `cub unit list --where`, patch the shared base once to `TLSv1.3` + `X25519MLKEM768` + `ML-DSA-65` with a fail-closed Policy Trigger, rehearse in isolated sandboxes via `cub bundle`, approve once (`cub variant approve --change-order`), and prove fleet compliance via `cub audit`.
- Related runnable walkthrough (**Signed Agent Evidence (`cosign` / `SPIFFE`) & Policy-Gated OCI Promotions**): `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-36-signed-evidence-and-oci-promotions.html`
