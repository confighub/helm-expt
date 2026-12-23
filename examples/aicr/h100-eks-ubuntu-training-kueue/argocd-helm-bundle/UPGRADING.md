# Before You Upgrade

This bundle was generated for the `argocd-helm` deployer. The steps below apply only
when this bundle is applied over an existing installation of an earlier version.
A fresh install can skip this file.

Each entry covers only the boundary this bundle's pinned version lands in. To
check your exact move, including any earlier boundary you would cross, run
`aicr upgrade-check` against the recipe you deployed from.

## nodewright-operator: manual

This bundle pins `v0.22.0`. Applies when upgrading from `<0.18.0` into `>=0.18.0 <=0.22.0`.

v0.18.0 renames skyhook.nvidia.com/v1alpha1 Skyhook to nodewright.nvidia.com/v1alpha1 NodeWright, moves DeploymentPolicy to the same group, and shifts the on-node annotation, label and finalizer prefix. An operator-side mirror migrates the objects for you, but completion status is then written only on the new kind and the attempt to mirror it back to the legacy object fails in a reconcile conflict loop, so Skyhook.status stays empty forever on a cluster where tuning has genuinely finished. Anything still reading the legacy status waits on a value that never arrives. The legacy object also goes read-only: the post-rename admission webhook rejects any spec, pause or disable change to it, so the first attempt to alter tuning after the upgrade fails rather than the cluster merely reporting the wrong status. Deletions and identical re-applies are still accepted, which is why a steady-state sync keeps working and the break only surfaces on a real edit.

**Before you start:** Every Skyhook is complete with no nodes in progress. Upstream makes this a requirement rather than a recommendation: the migration relabels the operator's package and per-node ConfigMaps so the post-rename operator adopts them instead of recreating them, and that flow assumes no in-flight package work to disrupt. Check with `kubectl get skyhooks.skyhook.nvidia.com -o custom-columns=NAME:.metadata.name,STATUS:.status.status,INPROGRESS:.status.nodesInProgress` and proceed only when nothing is actively rolling out. paused and disabled objects are fine to leave as they are — the mirror carries that state onto the NodeWright — but do not unpause or enable one until its pre-upgrade package pods are gone.

**Reversible:** no.

**Steps for argocd-helm:**

1. `expect-operator-downtime-during-the-hook`: The chart runs a selector-migration pre-upgrade hook that DELETES the operator Deployment before it is recreated, because spec.selector is immutable and the rename changes it. If that hook fails, the sync can stop with the Deployment already gone and no operator running. Re-sync to recover.\
   *Why:* Verified on the helm path, where a hook Job that tripped its deadline left the namespace with zero operator pods and the release in `failed`. The deletion itself is correct: it avoids a release wedged on "Pending termination" when the running operator predates label-based webhook discovery. The hook ships in the chart rather than the deployer, so any path that runs the chart's hooks carries the same gap between delete and recreate; the failure was not reproduced on argocd, flux, or fleet specifically.
2. `apply`: Bump the operator's chart version in its own Application, HelmRelease, or Fleet bundle and sync it, before touching any CR.\
   *Why:* The chart ships both groups' CRDs and RBAC, and the mirror imports each Skyhook into a NodeWright. Per-node state is copied to the nodewright.nvidia.com/* prefix, so packages are not re-run. The new objects are outside the reconciler's inventory at this point, so it neither prunes nor flags them.
3. `rename-crs-in-one-commit`: In a single git commit, remove each Skyhook manifest and add the NodeWright equivalent: apiVersion skyhook.nvidia.com/v1alpha1 becomes nodewright.nvidia.com/v1alpha1, kind Skyhook becomes NodeWright, metadata.name is unchanged. DeploymentPolicy changes apiVersion only. Then sync or reconcile.\
   *Why:* The reconciler adopts the mirror-created NodeWright and prunes the Skyhook in one pass. Leaving both in git opens a window where the mirror and the reconciler both write the NodeWright and a stale Skyhook re-import stomps the git edit; do not reach for kubectl here, since anything applied by hand is reverted on the next reconcile. Rewrite apiVersion and kind only: a blanket substitution also rewrites nodeSelectors and podNonInterruptLabels, which name your labels rather than the operator's, and pointing them at keys nothing carries makes the CR match no node.
4. `verify-migration`: kubectl get nodewrights.nodewright.nvidia.com lists a NodeWright for each former Skyhook, node annotations are present under the nodewright.nvidia.com/ prefix, and no package re-ran.\
   *Why:* Confirms the mirror adopted live lifecycle position rather than handing the new object a fresh rollout.

**References:**

- https://github.com/NVIDIA/nodewright/blob/main/docs/getting-started/migration.md
- https://github.com/NVIDIA/nodewright/blob/main/docs/getting-started/migration.md#prerequisite-all-skyhooks-must-be-complete
- https://github.com/NVIDIA/aicr/blob/main/docs/user/component-catalog.md#nodewright-operator-v0180-renames-skyhook-to-nodewright
- https://github.com/NVIDIA/aicr/issues/2593
- https://github.com/NVIDIA/aicr/issues/2594

## aws-ebs-csi-driver: manual

This bundle pins `2.68.1`. Applies when upgrading from `>=2.59.0 <2.68.0` into `>=2.68.0 <=2.68.1`.

Three changes in this span can break a customized install. Driver 1.63 stops publishing -fips images, so a values override pointing at one fails to pull. Driver 1.67 rejects StorageClass topologies that name no valid zone or zone ID. Chart 2.68 adds a ValidatingAdmissionPolicy, on by default on Kubernetes 1.30 and later, that lets the node service account update only its own Node, identified by the node-name claim in its token, so a node pod without that claim cannot clear its agent-not-ready taint.

**Before you start:** Know whether your values override the driver image with a -fips tag, whether any StorageClass for ebs.csi.aws.com sets allowedTopologies, and whether node service-account tokens carry the authentication.kubernetes.io/node-name claim (the default since Kubernetes 1.30). AICR's values set no image override and its default StorageClass names no topology.

**Steps for argocd-helm:**

1. `drop-fips-image`: Only if your values set a -fips image tag: remove the override and set the chart's fips value to true instead.\
   *Why:* The -fips images are no longer published from 1.63; FIPS mode is now a runtime switch on the single image.
2. `check-storageclass-topology`: For each StorageClass with provisioner ebs.csi.aws.com and allowedTopologies, confirm every value names an availability zone or zone ID that exists in the region.\
   *Why:* From 1.67 the driver rejects create and clone requests whose topology names neither, which it used to accept.
3. `apply`: Apply the regenerated bundle with your deployer.\
   *Why:* Moves aws-ebs-csi-driver to the new version.
4. `verify-taint`: Wait for every ebs-csi-node pod to be ready and its Node to drop the ebs.csi.aws.com/agent-not-ready taint. Only if a ready pod's ebs-plugin container keeps logging "Failed to remove agent-not-ready taint" with an error naming the ValidatingAdmissionPolicy ebs-csi-node, set node.validatingAdmissionPolicy.enabled to false and re-apply.\
   *Why:* Upstream recommends that taint on every node while it starts, so its presence alone is not a failure. The policy denies its removal only when the token lacks the node-name claim, which would leave the node unschedulable for EBS volumes.

**References:**

- https://github.com/kubernetes-sigs/aws-ebs-csi-driver/blob/master/CHANGELOG.md
- https://github.com/kubernetes-sigs/aws-ebs-csi-driver/pull/3092
- https://github.com/kubernetes-sigs/aws-ebs-csi-driver/blob/v1.68.0/docs/install.md

## kube-prometheus-stack: manual

This bundle pins `88.6.5`. Applies when upgrading from `<84.5.0` into `>=84.5.0 <=88.6.5`.

The upgrade deletes Grafana, Alertmanager, node-exporter, kube-state-metrics, the default rules and the dashboards. Prometheus stops loading PrometheusRules, Probes and ScrapeConfigs, keeps only the series AICR components query, and moves from its PVC to an emptyDir, so its history is lost. A target of 85.0.0 or later also moves Prometheus to a distroless image: a private registry that mirrors the stack's images needs the -distroless Prometheus tag, and the container has no shell for kubectl exec.

**Before you start:** Anything that reads this release's Grafana, Alertmanager or Prometheus history has another source, such as nktp.

**Reversible:** yes. Redeploy the previous bundle. Remove nktp first: its node-exporter and this chart's both bind host port 9100.

**Steps for argocd-helm:**

1. `export`: Export any Grafana dashboards, Alertmanager configuration, and PrometheusRules you still need.\
   *Why:* The upgrade deletes them.
2. `apply`: Sync or reconcile the new bundle, upgrading this release before nktp.\
   *Why:* nktp's node-exporter can't start while the old one holds host port 9100. The operator recreates Prometheus on an emptyDir, so prometheus-adapter's metrics are unavailable for about 30 seconds.
3. `clean-up`: Delete what the release leaves behind: kubectl delete pvc --ignore-not-found -n monitoring prometheus-kube-prometheus-prometheus-db-prometheus-kube-prometheus-prometheus-0; kubectl delete secret --ignore-not-found -n monitoring kube-prometheus-admission; kubectl delete service --ignore-not-found -n kube-system kube-prometheus-kubelet.\
   *Why:* The deployer doesn't own them: the StatefulSet created the PVC, a hook Job created the Secret, and the operator created the Service.

**References:**

- https://github.com/NVIDIA/aicr/blob/main/docs/design/026-nktp-telemetry-collection.md
- https://github.com/NVIDIA/aicr/blob/main/docs/user/component-catalog.md#kube-prometheus-stack-8450-keeps-only-the-runtime-prometheus

## nfd: manual

This bundle pins `0.20.1`. Applies when upgrading from `>=0.19.0 <0.20.1` into `0.20.1`.

0.20.0 moves nfd-topology-updater to server-side apply, so its ClusterRole needs create and patch on noderesourcetopologies instead of get and update. The chart ships that rule, so chart-managed RBAC (AICR's default) needs nothing; RBAC managed outside the chart without patch crash-loops every 0.20.x topology-updater pod on its first NodeResourceTopology update.

**Before you start:** Know who manages the topology-updater RBAC. The steps that change it apply only when your nfd override sets topologyUpdater.rbac.create=false (check the bundle's nfd values.yaml and any --set nfd: flags). Without that override the chart manages the rule and those steps do not apply.

**Reversible:** yes. Rolling back to 0.19.0 works while the topology-updater rule still grants get and update: a chart rollback re-applies the 0.19.0 rule, and a rule you manage keeps them until narrow-nrt-rbac.

**Steps for argocd-helm:**

1. `widen-nrt-rbac`: Only with topologyUpdater.rbac.create=false: before the nfd release moves to 0.20.1, add create and patch to the noderesourcetopologies (topology.node.k8s.io) rule of the ClusterRole bound to the topology-updater service account, keeping get and update.\
   *Why:* 0.20.x pods write NodeResourceTopology with server-side apply and crash-loop without patch. 0.19.0 pods still running during the DaemonSet rollout, or after a rollback, need get and update.
2. `apply`: Sync or reconcile the nfd release.\
   *Why:* Moves nfd to 0.20.1.
3. `narrow-nrt-rbac`: Only if you ran widen-nrt-rbac: once every topology-updater pod runs 0.20.x and you no longer need a rollback path, drop get and update from that rule.\
   *Why:* 0.20.x needs only create and patch, which is all the chart's own rule grants.

**References:**

- https://github.com/kubernetes-sigs/node-feature-discovery/releases/tag/v0.20.0
- https://github.com/kubernetes-sigs/node-feature-discovery/releases/tag/v0.20.1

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

## nktp: manual

This bundle pins `0.2.0`. Applies when upgrading from `<0.2.0` into `0.2.0`.

0.2.0 renames every Collector's OTLP exporter from otlp to otlp_grpc. An override under <collector>.otelcol.config.exporters.otlp, such as a backend endpoint or tls block, no longer reaches the exporter in use, so telemetry goes to the bundled otel-lgtm instead, or the bundle fails CheckNKTPExportersHaveBackend when otel-lgtm is disabled. The chart also moves from oci://ghcr.io/dsx-ai-factory/nvke/charts to the NGC Helm repository.

**Steps for argocd-helm:**

1. `rename-exporter-overrides`: Before regenerating the bundle, rename every nktp override path containing otelcol.config.exporters.otlp. to otelcol.config.exporters.otlp_grpc., in --set flags and in any recipe overlay.\
   *Why:* The old key defines an otlp exporter no pipeline uses, so the override is accepted and silently ignored.
2. `mirror-chart-and-images`: Only when the cluster installs from a mirror: mirror chart nktp 0.2.0 from https://helm.ngc.nvidia.com/nvidia, and the images otel/opentelemetry-collector-k8s:0.164.0, grafana/otel-lgtm:0.38.0, and registry.k8s.io/kubectl:v1.35.10, before upgrading.\
   *Why:* The bundle now names the NGC repository, and the collectors, the evaluation backend, and the chart's hook Jobs pull these images. Without them the release fails to fetch or its pods stay in ImagePullBackOff.
3. `apply`: Apply the regenerated bundle with your deployer.\
   *Why:* Moves nktp to the new version.

**References:**

- https://github.com/NVIDIA/aicr/blob/main/docs/user/component-catalog.md#nktp-telemetry-pipeline
- https://github.com/dsx-ai-factory/nvke-telemetry-pipeline/tree/main/nktp

## nvsentinel: manual

This bundle pins `v1.36.0`. Applies when upgrading from `>=1.34.0 <1.36.0` into `1.36.0`.

NVSentinel no longer runs GPU health monitoring on nodes labeled for DCGM 3.x. Upgrading with stale Helm defaults can enable the NVHV subchart without its required image and fail rendering.

**Before you start:** Before applying v1.36.0, complete the DCGM migration for your mode and verify that each monitored GPU node has nvsentinel.dgxc.nvidia.com/dcgm.version=4.x.

**Steps for argocd-helm:**

1. `migrate-dcgm`: Find GPU nodes labeled nvsentinel.dgxc.nvidia.com/dcgm.version=3.x and follow the NVSentinel guide "GPU Health Monitor: DCGM 3.x Support Removal" for your global.dcgm.mode. Find the guide in the References section of the regenerated bundle's UPGRADING.md. In operator-service mode, follow the guide's GPU Driver and GPU Operator Upgrades runbook before restarting DCGM pods to avoid unintended quarantine. Preserve existing NVSentinel opt-outs, move the GPU Operator to DCGM 4.x, and let nvidia-labeler update the label. In external-hostengine mode, remove the 3.x label, confirm no GPU Health Monitor pod remains on the node, upgrade the hostengine to DCGM 4.x, then label the node 4.x. In embedded-mode, relabel the node 4.x to select the monitor image that includes DCGM 4.x. Verify the 4.x label on every monitored GPU node before upgrading NVSentinel.\
   *Why:* The DCGM 3.x DaemonSet is gone. An old monitor left running during an external hostengine upgrade can report a fatal connection failure and quarantine the node.
2. `apply`: Regenerate the bundle with the new pin and apply its values. Do not reuse old chart defaults. If applying a direct Helm upgrade with existing user overrides, use helm upgrade --reset-then-reuse-values (Helm 3.14 or later).\
   *Why:* The new defaults disable the optional NVHV monitor; retaining the old defaults can enable it without an image.
3. `check-health`: After applying the bundle, verify gpu-health-monitor-dcgm-4.x is ready on every monitored GPU node and initializes DCGM in the configured mode. If a repaired GPU remains quarantined, check the recovery event's entities against the original fault before returning its node to service.\
   *Why:* DaemonSet readiness alone does not prove that the monitor initialized DCGM. Recovery now requires the healthy event's entities to be a subset of the fault's, so some faults recorded before the upgrade can persist after repair.

**References:**

- https://github.com/NVIDIA/NVSentinel/releases/tag/v1.35.0
- https://github.com/NVIDIA/NVSentinel/releases/tag/v1.36.0
- https://github.com/NVIDIA/NVSentinel/blob/v1.36.0/docs/deprecations/gpu-health-monitor-dcgm-3-support-removal.md

## kueue: manual

This bundle pins `0.19.14`. Applies when upgrading from `>=0.19.13 <0.19.14` into `0.19.14`.

0.19.14 enables the Beta feature gate WorkloadPriorityClassWatchesWorkloads by default, so a priority set directly on a Workload that references a WorkloadPriorityClass is put back to the class value; with the gate off, kueue keeps such a priority only until the class is reconciled again, which happens whenever the controller starts, this upgrade included. 0.19.14 also rejects, at startup, a resources.deviceClassMappings entry with two counter or capacity sources for the same driver and name, so such a configuration crash-loops after the upgrade.

**Before you start:** Know whether any Workload whose spec.priorityClassRef names a WorkloadPriorityClass, other than a MultiKueue remote Workload (label kueue.x-k8s.io/multikueue-origin), carries a spec.priority that differs from the class value and must keep it; if none does, the keep-direct-priority, record-direct-priorities and reapply-direct-priorities steps do not apply. Know whether your kueue override sets resources.deviceClassMappings in managerConfig.controllerManagerConfigYaml; if not, the fix-device-class-mappings step does not apply. A type Pod LimitRange max in a namespace that submits to kueue, or a ResourceFlavor you created with an empty nodeLabels value, needs no step but changes which Workloads are admitted.

**Steps for argocd-helm:**

1. `keep-direct-priority`: Only if Workload priorities are set directly and must be kept: turn the gate off where your kueue override already sets feature gates, in the same commit that moves the kueue release to 0.19.14. In the Helm value controllerManager.featureGates, or there if the override sets none, add the list entry {name: WorkloadPriorityClassWatchesWorkloads, enabled: false}. In the featureGates map of managerConfig.controllerManagerConfigYaml, add the key WorkloadPriorityClassWatchesWorkloads: false. Releases before 0.19.14 reject the gate name, so it cannot land before the bump.\
   *Why:* With the gate on, kueue resets such a priority to the WorkloadPriorityClass value on its next reconcile. With it off, the priority holds only until the class is reconciled again, which the controller restart in this upgrade does, so the record-direct-priorities and reapply-direct-priorities steps are still needed. kueue refuses to start when feature gates are set in both places.
2. `fix-device-class-mappings`: Only if your override sets resources.deviceClassMappings: make sure no entry names two counter or capacity sources for the same driver and name, in the same commit that moves the kueue release to 0.19.14.\
   *Why:* 0.19.14 rejects such an entry at configuration validation and does not start.
3. `record-direct-priorities`: Only if such priorities must be kept: before applying, record the namespace, name, metadata.uid, spec.priorityClassRef.name and spec.priority of every Workload whose spec.priorityClassRef has kind WorkloadPriorityClass, whose spec.priority differs from that class's value, and which does not carry the kueue.x-k8s.io/multikueue-origin label, and mark the ones whose priority must be kept.\
   *Why:* Reconciling the class overwrites spec.priority with the class value and nothing else keeps the old one, so the reapply-direct-priorities step needs this record; the Workloads not kept tell that step when the reset has finished. The reconciler skips Workloads with the MultiKueue origin label, so a remote Workload keeps its priority and needs no step.
4. `apply`: Sync or reconcile the kueue release.\
   *Why:* Moves kueue to 0.19.14.
5. `reapply-direct-priorities`: Only if such priorities must be kept: wait until no recorded Workload that still has its recorded metadata.uid and spec.priorityClassRef shows its recorded spec.priority, unless that value is now its class's value; one moved to another class, or showing any other value, was reset or changed on purpose during the rollout and does not hold the wait. Then, for each Workload marked to keep whose metadata.uid and spec.priorityClassRef still match the record and whose spec.priority equals its class value, set the recorded priority again. A minute after each restore, check the Workload: one that no longer has its recorded metadata.uid and spec.priorityClassRef is done and left alone; one that still has them and is back at its class value was reset by a retried pass for its class, so set the recorded priority again; one that holds is done once kueue's controller log shows no "Failed to update workload priority" for its class in the last 20 minutes; one showing any other value was changed on purpose and is done and left alone. Check the rest again a minute later until each is done. If that log line keeps naming the same Workload, the wait and these checks for its class cannot finish until the error it logs is fixed and kueue can update that Workload.\
   *Why:* The controller reconciles every WorkloadPriorityClass when it starts and puts each Workload that references one, other than a MultiKueue remote Workload, back to the class value, with the gate on or off. kueue reports Ready before the new pod holds the leader lease, which AICR's values turn on, and a failed update requeues the class for a pass that resets restored priorities too, so the restore waits until every recorded Workload has left its recorded value. A Workload that was not recorded never holds the wait. kueue retries a failed pass after 5 milliseconds and doubles the delay with each failure in a row, up to 1000 seconds, and logs each failure as "Failed to update workload priority" with the Workload it could not update, so a class with no such failure in the last 20 minutes has no retry pending. Checking metadata.uid, spec.priorityClassRef and the current priority leaves alone a Workload recreated under the same name, moved to another class or reprioritized after kueue's reset pass; one reprioritized before that pass is reset by it and gets the recorded priority back.

**References:**

- https://github.com/kubernetes-sigs/kueue/releases/tag/v0.19.14
- https://github.com/kubernetes-sigs/kueue/blob/v0.19.14/CHANGELOG/CHANGELOG-0.19.md
- https://github.com/kubernetes-sigs/kueue/blob/v0.19.14/pkg/controller/core/workloadpriorityclass_controller.go
- https://github.com/kubernetes-sigs/kueue/blob/v0.19.14/cmd/kueue/main.go
