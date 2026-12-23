# Argo CD Helm Chart Deployment Bundle

This bundle is a Helm chart whose templates generate one Argo CD
Application per component plus a parent Application that manages
the chart deployment as a whole. The bundle's `repoURL` defaults
to the registry it was pushed to; override with `--set
repoURL=oci://mirror` when deploying from a different registry.

## Before You Upgrade

Upgrading an existing installation? The components below need action before
this bundle is applied over them. [UPGRADING.md](UPGRADING.md) has the steps
for the `argocd-helm` deployer. A fresh install can skip this.

| Component | Verdict | Applies when upgrading from |
|-----------|---------|-----------------------------|
| agentgateway-crds | manual | `>=1.5.0 <1.7.0` |
| nodewright-operator | manual | `<0.18.0` |
| aws-ebs-csi-driver | manual | `>=2.59.0 <2.68.0` |
| agentgateway | manual | `>=1.5.0 <1.7.0` |
| grove | manual | `>=0.1.0-alpha.13 <0.1.0-alpha.17` |
| kube-prometheus-stack | manual | `<84.5.0` |
| nfd | manual | `>=0.19.0 <0.20.1` |
| gpu-operator | manual | `>=26.7.2 <26.7.3` |
| kai-scheduler | manual | `>=0.17.1 <0.18.8` |
| dynamo-platform | manual | `>=1.5.0 <1.6.2` |
| nktp | manual | `<0.2.0` |
| nvsentinel | manual | `>=1.34.0 <1.36.0` |

## Deploy

`<your-registry>/<path>` below is the **parent namespace** you
publish into. The chart name (`aicr-bundle`) is appended by Helm at
push time and by the parent Application at sync time — do NOT
include the chart name in `--set repoURL` or it will be appended
twice and the parent Application will fail to resolve.

```bash
# 1. Publish to your chart registry (any HTTPS OCI / Helm chart repo).
helm package . --destination /tmp/
helm push /tmp/aicr-bundle-*.tgz oci://<your-registry>/<path>

# 2. Install from the published chart — supply repoURL (the
#    parent namespace, NOT including the chart name) and
#    targetRevision so the parent Application and path-based child
#    Applications can pull from the registry you pushed to.
helm install aicr-bundle oci://<your-registry>/<path>/aicr-bundle \
  --version <chart-version> -n argocd \
  --set repoURL=oci://<your-registry>/<path> \
  --set targetRevision=<chart-version>
```

`helm install` against this local directory works only when the
recipe contains pure-Helm components — child Applications whose
source is path-based (manifest-only, mixed `-post`) need Argo's
repo-server to fetch from a remote, so the chart must be published
first for those cases.

```bash
# Local install (pure-Helm-only recipes)
helm install aicr-bundle . -n argocd \
  --set repoURL=oci://<your-registry>/<path> \
  --set targetRevision=<chart-version>
```

## Deployer Options

Child Application deployer options are install-time overridable:

- `--set deployer.namePrefix=<prefix>` — prefix prepended to every
  child Application name (multi-tenant collision avoidance).
- `--set deployer.destinationServer=<url>` — target cluster API URL
  for child Applications (default in-cluster).
- `--set deployer.project=<project>` — Argo CD project for child
  Applications.
- `--set deployer.includeRootApp=false` — render children-only,
  omitting the parent app-of-apps Application. Use when an external
  root Application (e.g. created by a controller) already points at
  this chart; two roots owning the same children fight via automated
  prune/selfHeal.

`cascadeDelete` is bundle-time only (finalizers cannot round-trip as
a template expression): `aicr bundle --argocd-cascade-delete`. Child
sync retry is bundle-time only too: `aicr bundle --argocd-sync-retry-limit`.

## Memory Sizing

`--set deployer.sizing.nodeCount=<GPU nodes>` lowers the controller memory
of `gpu-operator` to the measured tier for that count (ADR-030). It defaults to 0, or to
the bundle's `--nodes` when the bundle was built with `--size-memory`
(here 0); 0, or a count above every tier, keeps the bundle's
values. Count the GPU nodes the cluster will reach before the next
upgrade: a count too low risks OOM kills. To install one bundle on
clusters of different sizes, build it without `--size-memory` and set
the count at each install. Each sized child Application carries
`aicr.run/sizing-node-count`, and `aicr.run/sizing-tier`
naming the selected tier when that tier lowers a value.

A component's own root-chart values still win, over the tier the
annotation names as well. The chart never compares
quantities, so a memory request set at install above the selected limit
is rejected by the API server when Argo CD syncs, not by `helm install`.
