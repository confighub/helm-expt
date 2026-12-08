# A run of the Scout Guide's commands on cub-scout v3.3.0, 2026-12-08

**UNOFFICIAL/EXPERIMENTAL**

The [Scout Guide](https://confighub.github.io/helm-expt/site/see-what-is-running.html)
pinned cub-scout v2.12.4. cub-scout v3.0 was a major release: it changed the Go
module path, removed deprecated flags and commands, and became a `cub` plugin.
This run checked that the Guide's read-only commands still work on v3.3.0.

This is a dated record of one run. It is not a Guide and it is not a receipt.
Every line that starts with `$` is a command that was run, and the text under it
is the output it printed. Colour codes are removed, and long output is
shortened where marked. Times are local wall-clock times.

## Versions and setting

- The client is cub v0.11.33 (commit 21d33d82), and cub-scout is v3.3.0, installed as the `scout` plugin.
- The cluster is a disposable local kind cluster (kind v0.31.0) with Argo CD, made with `cub cluster up --name workshop --no-k8sbot` against a throwaway local ConfigHub server at v0.11.33, as in the [run of the same day](https://github.com/confighub/helm-expt/blob/main/docs/user/live-walk-release-gate-cleanup-2026-12-08.md).
- One Catalog entry, `bitnami-nginx-24-0-2-http-clusterip`, was deployed to it through Argo CD and was `Synced` and `Healthy` before Scout ran.
- Scout read the cluster only. It did not use a ConfigHub login.

## What the run found

| Guide command | Result on v3.3.0 |
| --- | --- |
| `cub plugin install confighub/cub-scout@v3.3.0` | Installed the `scout` plugin. |
| `cub scout map` | Opens an interactive terminal map, which this run could not drive. `cub scout map list` printed the same inventory as plain text. |
| `cub scout doctor` | Worked. It reported 54 resources, 3 owned by Argo CD and 51 with no GitOps owner, all healthy. |
| `cub scout gitops status` | Worked. It found Argo CD, read both Applications as `Synced` and `Healthy`, and said Flux, Sveltos and the others were not found. |

Scout attributed three objects to Argo CD: the Application, the Deployment and
the Service. It did not attribute the NetworkPolicy, the PodDisruptionBudget or
the ServiceAccount that the same Application deployed. Read the owner column as
what Scout could prove, not as everything a controller manages.

## The run

```text
$ cub plugin install confighub/cub-scout@v3.3.0        (14:24:55)
Found release v3.3.0, asset cub-scout_3.3.0_darwin_arm64.tar.gz
Downloading https://github.com/confighub/cub-scout/releases/download/v3.3.0/cub-scout_3.3.0_darwin_arm64.tar.gz...
Installed plugin "scout" to $HOME/<work>/.confighub/plugins/scout

$ kubectl config current-context        (14:28:45)
kind-workshop

$ cub scout version        (14:28:45)
cub-scout version 3.3.0 (built 2026-12-05T20:19:30Z)
ConfigHub SDK v0.11.9

$ cub scout doctor        (14:28:46)
Cluster: default (namespace: all)
Resources: 54 total

Kubernetes context: kind-workshop (selection label; not a stable cluster ID)
Ownership:
  ArgoCD: 3 (5%)
  Native: 51 (94%)  <- 51 unmanaged

Health:
  Healthy: 54
  Warning: 0
  Error: 0

Rollouts: 12 workloads (12 PASS, 0 WATCH, 0 BLOCK, 0 INCONCLUSIVE)

Risks: 0 findings (0 CRITICAL, 0 WARNING, 0 INFO)
Drift: 0 resources drifted from declared state
(the rest is left out here)

$ cub scout gitops status        (14:28:58)

GITOPS STATUS
  Backend:   ARGOCD
  Transport: OCI
  Context:   kind-workshop (kubeconfig label; not a stable cluster ID)

CONTROLLER COVERAGE
  ○ Flux: not found (checked ArtifactGenerator, ExternalArtifact, FluxInstance, FluxReport, HelmRelease, +3 more)
  ✓ ArgoCD: found (2 observed; found Application)
  ○ ConfigHub: not found (checked ConfigHubTarget)
  ○ Sveltos: not found (checked ClusterConfiguration, ClusterHealthCheck, ClusterProfile, ClusterPromotion, ClusterReport, +6 more)
  ○ Modelplane: not found (checked EKSCluster, GKECluster, InferenceClass, InferenceCluster, InferenceGateway, +6 more)

DEPLOYERS
  ✓ Application/walk-nginx-dev
      Namespace: argocd
      Sync: Synced
      Health: Healthy (ArgoCD)
      Runtime evidence omitted: pods (destination_namespace_missing)

  ✓ Application/workshop-argo-apps
      Namespace: argocd
      Sync: Synced
      Health: Healthy (ArgoCD)
(the SOURCES section is left out here)

$ cub scout map list -q owner=ArgoCD        (14:29:08)
NAMESPACE  KIND         NAME            OWNER
argocd     Application  walk-nginx-dev  ArgoCD
nginx      Deployment   nginx           ArgoCD
nginx      Service      nginx           ArgoCD

Total: 3 resources
By Owner: ArgoCD(3)
```

The run then removed the deployment, the base and the cluster with the same
commands as that day's clean-up run, and the server with
`cub server local down --purge`.

## What this run did not cover

- It did not drive the interactive map.
- It did not run Scout's ConfigHub hub mode, which needs `cub auth login`.
- It did not check Flux or Sveltos clusters.
- It did not check the Commander pairing on the UIs page, which pins Scout v2.10.0 as Commander v0.3.0 documents.
