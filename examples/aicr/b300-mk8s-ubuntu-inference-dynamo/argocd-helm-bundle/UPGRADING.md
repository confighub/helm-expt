# Before You Upgrade

This bundle was generated for the `argocd-helm` deployer. The steps below apply only
when this bundle is applied over an existing installation of an earlier version.
A fresh install can skip this file.

Each entry covers only the boundary this bundle's pinned version lands in. To
check your exact move, including any earlier boundary you would cross, run
`aicr upgrade-check` against the recipe you deployed from.

## grove: manual

This bundle pins `v0.1.0-alpha.17`. Applies when upgrading from `>=0.1.0-alpha.13 <0.1.0-alpha.17` into `0.1.0-alpha.17`.

alpha.17 adds status.scalingProgress to the podcliquesets CRD, where the operator records the replica indices a scale-in or scale-out has selected. helm upgrade never applies changed crds/, so a plain chart bump keeps the old schema and the API server prunes that field: availability-aware scale-in then loses its persisted selection and can reuse a replica index before its resources are gone. From alpha.13 the jump also crosses alpha.14, whose CRDs drop the CEL rule that rejects every Anchor PodGangMap write from the new operator, and dynamo-platform 1.6 refuses to install or upgrade until a grove-operator at alpha.14 or later has finished rolling out. The operator ClusterRole gains get, list, watch and delete on resource.nvidia.com computedomains, cluster-wide and unconditionally: no chart value removes the rule, so the operator can delete any ComputeDomain in any namespace.

**Steps for argocd-helm:**

1. `apply`: Sync grove and wait for the grove-operator rollout to finish before syncing dynamo-platform.\
   *Why:* Argo CD applies the chart's CRDs as ordinary manifests on every sync, so the sync itself installs the alpha.17 schema.

**References:**

- https://github.com/ai-dynamo/grove/releases/tag/v0.1.0-alpha.15
- https://github.com/ai-dynamo/grove/releases/tag/v0.1.0-alpha.16
- https://github.com/ai-dynamo/grove/releases/tag/v0.1.0-alpha.17
- https://github.com/ai-dynamo/grove/pull/918
- https://github.com/NVIDIA/aicr/blob/main/docs/user/component-catalog.md#grove-v010-alpha13-or-v010-alpha14-to-v010-alpha17

## network-operator: manual

This bundle pins `25.7.0`. Applies when upgrading from `>=25.4.0 <25.7.0` into `=25.7.0`.

Only same-major or next-major upgrades are supported; earlier sources must advance through the intervening major releases first. Upgrading the operator does not update operand image versions in an existing NicClusterPolicy. Update that policy explicitly to the target release's supported operands; driver changes require a planned node drain.

**Before you start:** The existing NicClusterPolicy is ready. These version-based records describe the upstream operator lifecycle, not a migration between chart distributors; confirm distributor-specific instructions separately.

**Steps for argocd-helm:**

1. `save-and-plan`: Export the existing NicClusterPolicy, CRDs and release values. Compare operand versions with the target release's supported configuration. Plan disruption and drain capacity if DOCA/OFED changes, respecting workload disruption budgets.\
   *Why:* Driver replacement affects active RDMA workloads on each node.
2. `apply`: Apply the target operator and CRDs through the selected deployer.\
   *Why:* Moves network-operator to the new version.
3. `update-policy-and-verify`: Update operand versions in the desired NicClusterPolicy. Follow the documented driver upgrade procedure if applicable. Verify policy readiness, operand images and RDMA workload access.\
   *Why:* Operator reconciliation alone leaves existing operand pins intact.

**References:**

- https://docs.nvidia.com/networking/display/kubernetes2640/life-cycle-management.html
- https://docs.nvidia.com/networking/display/kubernetes2570/life-cycle-management.html

## gpu-operator: manual

This bundle pins `v26.7.3`. Applies when upgrading from `>=26.7.2 <26.7.3` into `=26.7.3`.

Patch release, but it moves dcgm-exporter from 4.8.4 to 4.9.0 and that bump is not safe. 4.9.0 treats a refused NVLink field watch as fatal: on EKS H100 (p5.48xlarge) DCGM refuses the watch, the exporter exits about a second after start, ClusterPolicy stays notReady on state-dcgm-exporter, and every metric that exporter serves disappears from the node (#4135). AICR pins the DCGM operands to the pair v26.7.2 shipped -- dcgm 4.6.1-1 and dcgm-exporter 4.6.1-4.8.4 -- for every recipe that uses the gpu-operator Helm component, so a bundle rendered from the current catalog carries both operands across this hop unchanged. The chart still stamps its version (helm.sh/chart) on every operand pod template, so the driver DaemonSet changes. Its install config digest does not, so with driver.upgradePolicy.autoUpgrade the operator cordons each node in turn and restarts the driver pod in place without draining or evicting GPU workloads; a node missing the digest or waiting for safe driver load takes the full, evicting flow.

**Steps for argocd-helm:**

1. `check-dcgm-operand-pins`: Confirm the bundle you are applying pins the DCGM operands. Check the rendered GPU Operator Helm values, not the recipe: dcgmExporter.version should be 4.6.1-4.8.4-distroless and dcgm.version should be 4.6.1-1-ubuntu24.04. The pins live in AICR's component values, so a generated recipe does not list them under componentRefs overrides. If either is absent or different, regenerate the bundle from the current catalog.\
   *Why:* A bundle rendered before this pin landed carries the chart default exporter 4.9.0, which crashloops wherever DCGM refuses the NVLink watch and takes all dcgm-exporter metrics on the node down with it. A saved recipe picks the pins up on re-render, so the artifact to check is the bundle. The upgrade verdict cannot tell the two apart: both are the same chart-version transition.
2. `apply`: Apply the regenerated bundle with your deployer.

**References:**

- https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/release-notes.html#v26-7-3
- https://github.com/NVIDIA/gpu-operator/compare/v26.7.2...v26.7.3
- https://github.com/NVIDIA/dcgm-exporter/releases/tag/4.9.0
- https://github.com/NVIDIA/dcgm-exporter/issues/777
- https://github.com/NVIDIA/gpu-operator/issues/3304
- https://github.com/NVIDIA/aicr/issues/4135

## kai-scheduler: manual

This bundle pins `v0.18.8`. Applies when upgrading from `>=0.17.1 <0.18.8` into `=0.18.8`.

0.18.0 changes the chart's GPU sharing default from off to NonMemoryEnforced, so a release that never set global.gpuSharingMode starts admitting fractional GPU requests the admission webhook used to reject. It also replaces the crd-upgrader hook image with helm-hooks.

**Before you start:** This guidance covers the 0.17.1 record's landing point through 0.18.7, assessed against the 0.18.0 through 0.18.8 release changes. CRD names and served versions are unchanged across the range.

**Steps for argocd-helm:**

1. `pin-gpu-sharing-mode`: Export the installed values. Set global.gpuSharingMode explicitly before applying the new bundle: Disabled keeps the pre-0.18 behavior, which AICR's values pin. Choose another mode only if fractional GPU sharing is intended.\
   *Why:* Leaving the value empty adopts NonMemoryEnforced and changes admission for every GPU workload without any other signal.
2. `mirror-hook-image`: On mirrored or air-gapped registries, mirror the helm-hooks image at the new tag before upgrading.\
   *Why:* The pre-upgrade hook that applies the CRDs runs from helm-hooks now, and a missing image stalls the upgrade before any CRD moves.
3. `apply`: Apply the generated bundle through the selected deployer.\
   *Why:* Moves kai-scheduler to the new version.
4. `verify-scheduling`: Verify webhook readiness and scheduling of representative queued and gang workloads before resuming normal submissions.\
   *Why:* Controller readiness alone does not show that queues and gang admission survived the upgrade.

**References:**

- https://github.com/kai-scheduler/KAI-Scheduler/releases/tag/v0.18.0
- https://github.com/kai-scheduler/KAI-Scheduler/releases/tag/v0.18.8

## dynamo-platform: manual

This bundle pins `1.6.2`. Applies when upgrading from `>=1.5.0 <1.6.2` into `=1.6.2`.

1.6 adds a pre-install and pre-upgrade hook that fails unless a grove-operator image at v0.1.0-alpha.14 or later has finished rolling out, and it needs kai-scheduler 0.17 or later. The operator no longer adopts objects it does not own, so a same-named object it did not create blocks reconciliation. Invalid DYN_REQUEST_PLANE or DYN_EVENT_PLANE values now fail workers at startup, and the NIXL Prometheus port moves from 19090 to 9090. An init container named runtime is now reserved. The hook runs from docker.io/library/python:3.12-slim.

**Before you start:** This guidance starts at the 1.5.0 record's landing point, assessed against the 1.6.0 through 1.6.2 release changes. 1.6.1 and 1.6.2 change only images and CA bundles.

**Steps for argocd-helm:**

1. `upgrade-dependencies-first`: Upgrade grove to v0.1.0-alpha.14 or later and kai-scheduler to 0.17 or later first, and wait for the grove-operator rollout to finish before applying the dynamo-platform upgrade.\
   *Why:* The preflight hook reads the running grove-operator image tag and rollout status once, with two retries, and fails the upgrade unless both qualify. deploy.sh waits for grove's release unless run with --no-wait. Argo CD sync waves do not wait for grove to become healthy, and Argo CD's default of 5 auto-sync retries at a 5s base backoff ends after about 2.5 minutes. So argocd and argocd-helm bundles that include grove retry the dynamo-platform sync 5 times starting 30s apart, about 10 minutes of waits. A sync retry set with --argocd-sync-retry-limit, or in a config file, replaces that default.
2. `mirror-preflight-image`: On mirrored or air-gapped registries, mirror docker.io/library/python:3.12-slim, then set dynamo-operator.grovePreflight.image to the mirrored reference, and dynamo-operator.grovePreflight.imagePullSecrets if the mirror needs credentials.\
   *Why:* The preflight hook cannot start without it, which stalls the upgrade before any Dynamo object changes.
3. `rename-runtime-init-container`: Rename any unrelated init container named runtime in Dynamo workloads. An intentional runtime sidecar must set an image and restartPolicy Always; give that image a semantic-version tag or set runtimeVersionOverride.\
   *Why:* 1.6.0 reserves the runtime init container name. Declaring an init container named runtime is enough to switch the component into native sidecar mode, and the runtime version then resolves from that container's image.
4. `check-workload-config`: Check Dynamo workloads for DYN_REQUEST_PLANE and DYN_EVENT_PLANE values the release rejects, for scrapes or network policies targeting NIXL metrics on port 19090, and for objects the operator would manage that already exist under the same name without its ownership.\
   *Why:* Each one now fails at startup or reconciliation instead of being tolerated.
5. `apply`: Apply the generated bundle through the selected deployer.\
   *Why:* Moves dynamo-platform to the new version.
6. `recover-failed-preflight`: If the dynamo-platform upgrade failed in its Grove preflight Job, wait for the grove-operator rollout to finish, then re-run the installer. On Argo CD, if the sync still fails after its automatic retries, wait for grove to be healthy and re-sync dynamo-platform manually. Under the AICR Operator the failure ends the rollout instead: once grove is healthy, request a retry with the operator.aicr.run/retry annotation on the ClusterRuntime. If the upgrade succeeded, there is nothing to do.\
   *Why:* Only a failed preflight needs this: it leaves the release failed until it is applied again with grove ready.
7. `verify-crds-and-webhooks`: Verify the Dynamo CRDs' storedVersions, webhook readiness and reconciliation of existing DynamoGraphDeployments.\
   *Why:* Operator readiness alone does not show that existing deployments reconcile under the new release.

**References:**

- https://github.com/ai-dynamo/dynamo/releases/tag/v1.6.0
- https://github.com/ai-dynamo/dynamo/releases/tag/v1.6.2
