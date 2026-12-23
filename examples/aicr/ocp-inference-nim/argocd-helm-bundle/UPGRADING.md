# Before You Upgrade

This bundle was generated for the `argocd-helm` deployer. The steps below apply only
when this bundle is applied over an existing installation of an earlier version.
A fresh install can skip this file.

Each entry covers only the boundary this bundle's pinned version lands in. To
check your exact move, including any earlier boundary you would cross, run
`aicr upgrade-check` against the recipe you deployed from.

## k8s-nim-operator-ocp: manual

This bundle pins `3.1.4`. Applies when upgrading from `>=3.1.0 <3.1.4` into `3.1.4`.

From 3.1.3 the operator's OpenShift RBAC (SCC use, routes, clusterversions and proxies) renders only when openshift.enabled is true, and it defaults to false; AICR's OpenShift values set it, a replacement values file must too. The NIM CRDs also require value on every DRA attributeSelectors item, allow at most five autoscaling metrics, and accept minReplicas 0 only with an External or Object metric, so a NIMService or NIMPipeline outside those rules is rejected on its next update.

**Before you start:** Know whether you deploy with AICR's components/k8s-nim-operator-ocp values or your own, and whether any NIMService or NIMPipeline uses DRA claim creation with attributeSelectors, or autoscaling with more than five metrics. AICR ships none. The apply step relies on the chart default operator.upgradeCRD: true, which AICR does not override; if your values set it false, apply the 3.1.4 CRDs yourself first.

**Steps for argocd-helm:**

1. `keep-openshift-rbac`: Only if you replace AICR's OpenShift values: set openshift.enabled to true in yours.\
   *Why:* Without it the 3.1.4 operator loses SCC use on nonroot, anyuid and hostmount-anyuid and its route and cluster-version access, and cannot run NIM workloads on OpenShift.
2. `add-selector-values`: Only if a NIMService sets spec.draResources[].claimCreationSpec.devices[].attributeSelectors, or a NIMPipeline sets it under spec.services[].spec: give every selector item a value before upgrading.\
   *Why:* The 3.1.4 CRDs require value on each item, so a resource that omits it is rejected the next time it is updated, including by your own deployer.
3. `fit-autoscaling-rules`: Only if a NIMService sets spec.scale.hpa, or a NIMPipeline sets it under spec.services[].spec: keep metrics to five entries or fewer, and set minReplicas to 0 only alongside an External or Object metric.\
   *Why:* The 3.1.4 CRDs enforce both, so a resource outside them is rejected the next time it is updated.
4. `apply`: Apply the regenerated bundle with your deployer. The chart's pre-upgrade hook (operator.upgradeCRD, on by default) updates the CRDs before the operator rolls.\
   *Why:* Moves the operator to 3.1.4; the hook's CRD path flag is fixed in 3.1.1, so the 3.1.4 hook applies the new CRDs.

**References:**

- https://docs.nvidia.com/nim-operator/latest/release-notes.html
- https://github.com/NVIDIA/k8s-nim-operator/releases/tag/v3.1.3
