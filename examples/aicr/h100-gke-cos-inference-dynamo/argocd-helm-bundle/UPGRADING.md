# Before You Upgrade

This bundle was generated for the `argocd-helm` deployer. The steps below apply only
when this bundle is applied over an existing installation of an earlier version.
A fresh install can skip this file.

Each entry covers only the boundary this bundle's pinned version lands in. To
check your exact move, including any earlier boundary you would cross, run
`aicr upgrade-check` against the recipe you deployed from.

## agentgateway-crds: manual

This bundle pins `v1.7.0`. Applies when upgrading from `>=1.5.0 <1.7.0` into `1.7.0`.

The four agentgateway.dev CRDs keep v1alpha1. The AI transformations and finalTransformations lists become maps keyed by field, so an AgentgatewayPolicy (spec.backend.ai) or AgentgatewayBackend (spec.policies.ai, and each provider's policies.ai under spec.ai.groups) that repeats a field value is rejected on create and on server-side apply. The other validation rules change only in ways an object valid at 1.5.0 still passes, or test fields 1.7.0 adds. The schemas also stop persisting default values such as action Allow; the controller applies the same defaults at runtime. The chart ships the CRDs as templates, so helm upgrade and a GitOps sync both apply them. AICR creates no AgentgatewayPolicy or AgentgatewayBackend, so a default install needs only the apply.

**Before you start:** Know whether any AgentgatewayPolicy or AgentgatewayBackend repeats a field value in an ai.transformations or ai.finalTransformations list. If none does, the dedupe-transformations step does not apply.

**Steps for argocd-helm:**

1. `dedupe-transformations`: Only if an AgentgatewayPolicy or AgentgatewayBackend repeats a field value in an ai.transformations or ai.finalTransformations list: keep one entry per field, the one you want applied, in the source you apply it from, before applying.\
   *Why:* The 1.7.0 schema rejects the duplicate, so the object can no longer be updated until it is fixed.
2. `apply`: Apply the regenerated bundle with your deployer.\
   *Why:* Moves agentgateway-crds to 1.7.0.

**References:**

- https://github.com/agentgateway/agentgateway/releases/tag/v1.6.0
- https://github.com/agentgateway/agentgateway/releases/tag/v1.7.0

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

## agentgateway: manual

This bundle pins `v1.7.0`. Applies when upgrading from `>=1.5.0 <1.7.0` into `1.7.0`.

The controller now serves the AgentgatewayModel API, which AICR's values left off at 1.5.0, so existing AgentgatewayModel objects start routing, and a model spec.baseURL without a path now means /, where 1.5 appended /v1 for custom and Ollama providers. Configured LLM traffic also changes: prompt guards inspect tool output and reject when a streamed-response check fails, CEL lookups of a repeated header return a list, models attached directly to a Gateway or ListenerSet serve only exact LLM paths, Anthropic Messages requests convert through the Responses API (dropping extended-thinking history), a built-in model catalog prices requests to common public models so cost budgets and llm.cost expressions start counting them, and dynamic backends refuse loopback and link-local addresses. AICR creates no AgentgatewayModel, guard, policy or dynamic backend, so a default install needs only the apply.

**Before you start:** Know whether the cluster has AgentgatewayModel objects and how they attach (directly to a Gateway or ListenerSet, or through an HTTPRoute), whether an OpenAI provider points at a server other than the OpenAI API, whether any policy configures prompt guards, cost budgets or CEL expressions over request headers or llm.cost, and whether a dynamic backend targets a loopback or link-local address. If none does, only the apply step applies.

**Steps for argocd-helm:**

1. `review-models`: Only if AgentgatewayModel objects exist: confirm each one should serve traffic, and add the provider API path to any spec.baseURL that has none, for example https://api.openai.com/v1, before applying.\
   *Why:* From 1.7 the controller serves the kind by default, and a base URL without a path sends requests to /, which providers reject.
2. `route-prefixed-models`: Only if an AgentgatewayModel attached directly to a Gateway or ListenerSet serves a prefixed path such as /tenant-a/v1/messages: attach it through an HTTPRoute instead, before applying.\
   *Why:* Model routers attached directly to a Gateway or ListenerSet now serve only exact standard LLM paths, so a prefixed request is passed through without format conversion.
3. `fix-provider-formats`: Only if an OpenAI provider points at a server other than the OpenAI API: configure it as a custom provider that advertises only the formats that server supports, before applying.\
   *Why:* Anthropic Messages requests now always convert through the Responses format when a provider offers it, and the setting that preferred Chat Completions is removed, so a server without /v1/responses rejects them and extended-thinking history is dropped.
4. `keep-guard-scope`: Only if request prompt guards are configured and must not inspect tool output: give each guard under promptGuard.request that sets no scope the scope [SystemPrompt, Messages], before applying. Leave a guard that already sets a scope, and every promptGuard.response guard, as it is.\
   *Why:* 1.7 adds ToolOutput to the default request scope, which can reject or mask requests that passed before. An explicit scope is not affected, and overwriting it can drop inspection it chose, such as ToolInput. Response guards gain scope only in 1.7, and with streaming enabled they accept only Messages.
5. `check-header-expressions`: Only if CEL expressions read request headers that can repeat: make them accept a list value, before applying.\
   *Why:* A header that appears more than once now evaluates to a list.
6. `allow-dynamic-loopback`: Only if a dynamic backend must reach a loopback or link-local address: set config.backend.allowDynamicLoopback to true in the spec.rawConfig of an AgentgatewayParameters you manage; AICR re-creates its own system-proxy parameters on every upgrade.\
   *Why:* 1.7 rejects those destinations by default, including cloud metadata servers.
7. `review-cost-policies`: Only if USD budgets, cost-based rate limits or CEL expressions use llm.cost: review them against the built-in catalog's default pricing for common public models, before applying.\
   *Why:* 1.6 prices those requests without a configured catalog, so budgets and cost limits that saw no cost before start counting them.
8. `apply`: Apply the regenerated bundle with your deployer.\
   *Why:* Moves agentgateway to 1.7.0.
9. `set-guard-failure-mode`: Only if OpenAI Moderation, Bedrock Guardrails or Google Model Armor guards must keep the 1.5 behavior on streamed responses: set their failureMode to FailOpen once the new version runs.\
   *Why:* A guard failure while checking a streamed response now rejects the content, and the 1.5.0 schema has no failureMode on these guards.

**References:**

- https://github.com/agentgateway/agentgateway/releases/tag/v1.6.0
- https://github.com/agentgateway/agentgateway/releases/tag/v1.7.0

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

## k8s-aibom: manual

This bundle pins `1.7.0`. Applies when upgrading from `>=1.6.1 <1.7.0` into `=1.7.0`.

The 1.7.0 controller rewrites every AIBOM document with its properties renamed into the k8s-aibom: namespace (aibom.workload.kind becomes k8s-aibom:workload:kind), so anything that reads AIBOM documents by property name must switch to the new names; the AIBOM status summary fields do not change. On helmfile, terraform and fleet the 1.6.2 CRDs stay in place until applied by hand, and the controller stays Ready and not Degraded on them while the API server drops the fields 1.7.0 adds.

**Reversible:** yes. helm rollback to 1.6.2 with the 1.7.0 CRDs left in place was measured on Kind from both runs: Ready in 11s, not Degraded, the health check passing, and the fixture AIBOM rewritten in the 1.6.2 shape with its original inputHash. Leave the newer CRDs in place; 1.6.2 runs on them. The NamespacesOptedIn condition 1.7.0 adds stays on AIBOMControllerConfig/default after the rollback, no longer updated, because 1.6.2 does not manage it.

**Steps for argocd-helm:**

1. `apply`: Apply the regenerated bundle with your deployer.\
   *Why:* Moves k8s-aibom to the new version.
2. `verify-crd-update`: After the automated CRD update (flux's spec.upgrade.crds CreateReplace, helm's generated apply-crds.sh, or Argo CD applying the chart's crds/ as ordinary manifests each sync), confirm the new schema landed: kubectl get crd aibomcontrollerconfigs.aibom.k8saibom.dev -o jsonpath='{.spec.versions[?(@.name=="v1beta1")].schema.openAPIV3Schema.properties.status.properties.effectiveInferenceRuntimeImagePatterns.type}' and expect "array".\
   *Why:* Neither the storage version nor the controller's conditions distinguish the schemas: v1beta1 has been the storage version since 1.3.0, and the 1.7.0 controller stays Ready and not Degraded on the 1.6.2 schema. Only the schema itself does.
3. `verify-reconcile`: kubectl get aibomcontrollerconfig default -o yaml and confirm status.conditions reports Ready=True at the object's current observedGeneration, and status.effectiveInferenceRuntimeImagePatterns lists the patterns in use. If that list is missing, the controller started before the CRD update: apply the CRDs with the CRD-apply command under "Upgrading components that own CRDs" in docs/user/component-catalog.md, then kubectl -n k8s-aibom-system rollout restart deployment/k8s-aibom.\
   *Why:* The pattern list is the field the 1.6.2 schema drops, so it shows the controller is writing against the new schema.

**References:**

- https://github.com/NVIDIA/aicr/blob/main/docs/user/component-catalog.md#k8s-aibom-runtime-inventory
- https://github.com/GoogleCloudPlatform/k8s-aibom/releases/tag/v1.7.0
- https://github.com/GoogleCloudPlatform/k8s-aibom/blob/v1.7.0/CHANGELOG.md
- https://github.com/GoogleCloudPlatform/k8s-aibom/blob/v1.7.0/docs/cyclonedx-property-taxonomy.md
- https://github.com/GoogleCloudPlatform/k8s-aibom/blob/13d7f759821ab818f4d347f6abb621a8ee646e81/docs/evidence/v1.7.0-rc1-gke-interop-shape.md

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
