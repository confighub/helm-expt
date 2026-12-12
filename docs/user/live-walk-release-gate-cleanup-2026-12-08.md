# A run of the clean-up and roll-back steps on ConfigHub v0.11.33, 2026-12-08

**UNOFFICIAL/EXPERIMENTAL**

ConfigHub v0.11.27 changed how a released Unit is deleted. Publishing a Release
now puts a `Released` delete gate on each Unit it deploys, and a plain delete of
that Unit or its Space is refused until a Release removes what it deployed. This
run checked what the [deploy-one-thing Guide](https://confighub.github.io/helm-expt/site/deploy-one-thing.html)
should print to remove what it deployed. It also checked `cub unit revert`, which
the ConfigHub guides now put first for taking back a change.

It deployed the same entry as the [run of 2026-11-27](./live-walk-entry-deploy-promote-2026-11-27.md),
`bitnami-nginx-24-0-2-http-clusterip`, with the same names. Then it made a change,
reverted it, and removed everything.

This is a dated record of one run. It is not a Guide and it is not a receipt for
the entry. Every line that starts with `$` is a command that was run, and the
text under it is the output it printed, shortened where marked. The run's scratch
directory is written `$HOME/<work>`. Times are local wall-clock times.

## Versions and setting

- The client is cub v0.11.33 (commit 21d33d82).
- The server is a throwaway local ConfigHub server at v0.11.33 (commit 65faa454), started with `cub server local up` from the `server` plugin v0.5.1, in a home directory of its own. It was removed with its data after the run.
- The installer plugin is 0.6.1.
- The cluster tools are kind v0.31.0, kubectl client v1.36.0 and OrbStack 29.8.2 as the Docker runtime.
- As in the run of 2026-11-27, a `docker` wrapper first on the PATH answered "Docker Desktop" to the runtime question, so cub pointed Argo CD at `host.docker.internal` and the cluster could reach a server that listens on 127.0.0.1 only.
- Other kind clusters, unrelated to this run, were running on the same machine.
- A first `cub cluster up` was stopped before it created anything, because the `docker` wrapper called itself. The run fixed the wrapper and ran it again.
- The Argo CD admin password that `cub cluster up` prints is left out.

## What the run found

| Check | Result |
| --- | --- |
| The old clean-up, `cub unit delete` of the Application Unit | Refused with exit status 6. The Unit had the `Released` delete gate. |
| `cub space delete --recursive` of the dev Space | Refused with exit status 6, even as a dry run: 6 Units still had delete gates. |
| `cub variant delete` of the dev Space | Refused without `--force`, and named the gated Units. |
| `cub variant delete --force` of the dev Space | Emptied the Application Unit, published the apps Space, waited for Argo CD, and deleted the Application with everything it deployed. The `nginx` Namespace was gone too. The command took 8 seconds. |
| `cub variant delete` of the base | Worked without `--force`. The base was never published. |
| `cub unit revert` | Took back a one-field change as a new revision. After a publish the Deployment went back from 2 replicas to 1. |

## Deploy

```text
$ cub package install oci://europe-west1-docker.pkg.dev/nth-fort-499605-q5/helm-expt/bitnami-nginx:24.0.2@sha256:7cf08c0348a32d577ffa0e16069ec6c2510ce773b372008d25b938f9546c5f67 --base http-clusterip --space walk-nginx --namespace nginx --non-interactive        (08:59:46)
```

It created the six rendered objects and the hidden `installer` Unit, as in the
run of 2026-11-27.

```text
$ cub cluster up --name workshop --no-k8sbot        (10:30:23)
```

It ended with exit status 0. Then:

```text
$ cub variant create dev walk-nginx --target workshop/target --space-pattern "template:walk-nginx-dev"        (10:31:58)
Created variant space walk-nginx-dev (ID: 1ea5889a-f948-4c57-895d-67c386827035)
Creating Argo CD Application Unit "walk-nginx-dev" in apps space "workshop-argo-apps"...
Publishing apps space "workshop-argo-apps" Release...
Argo CD Application "walk-nginx-dev" created; Argo syncs it on its next reconcile.
Awaiting triggers...

Bulk create operation completed:
  Success: 6 unit(s)

$ cub release publish walk-nginx-dev        (10:31:58)
Successfully created release 40559091-0777-4ef1-a6db-91f917e04708 (40559091-0777-4ef1-a6db-91f917e04708)

$ kubectl -n argocd get applications.argoproj.io        (10:34:36)
NAME                 SYNC STATUS   HEALTH STATUS
walk-nginx-dev       Synced        Healthy
workshop-argo-apps   Synced        Healthy
```

## Take back a change

The run changed the dev Deployment from one replica to two, published it, and
waited for two ready pods.

```text
$ cub function set --space walk-nginx-dev --unit nginx --change-desc "walk: dev replicas 1 to 2" set-replicas 2        (10:34:52)
Function(s) succeeded on unit walk-nginx-dev/nginx (176cb5cb-ce80-4d2c-b261-98d864741f0f)
Config data changed
Awaiting triggers...

$ cub release publish walk-nginx-dev        (10:34:52)
Successfully created release bc5aae80-e532-4c2b-b185-303d19a7be40 (bc5aae80-e532-4c2b-b185-303d19a7be40)

$ kubectl -n nginx get deployment nginx        (10:37:53)
NAME    READY   UP-TO-DATE   AVAILABLE   AGE
nginx   2/2     2            2           3m39s
```

Then it reverted the latest revision and published again.

```text
$ cub unit revert --space walk-nginx-dev nginx HeadRevisionNum        (10:37:53)
Awaiting triggers...
Reverted HeadRevisionNum on unit nginx as revision 4

$ cub release publish walk-nginx-dev        (10:37:53)
Successfully created release e2a47caf-bd4d-4349-a915-4be4666fdc71 (e2a47caf-bd4d-4349-a915-4be4666fdc71)

$ kubectl -n nginx get deployment nginx        (10:39:44)
NAME    READY   UP-TO-DATE   AVAILABLE   AGE
nginx   1/1     1            1           5m30s
```

## Clean up

First the clean-up the Guide printed, from the [walk of 2026-10-08](./live-walk-entry-steps-2026-10-08.md):

```text
$ cub unit delete --space workshop-argo-apps walk-nginx-dev        (10:39:53)
Failed: HTTP 409 for req HcKKHKrZpKJqKhRZTrjAIbBucMerdimU: outstanding DeleteGates; the Released gate stays until a Release bundles the Unit with no configuration, so that the Release removing its resources is published first
Details:
  failed to delete entity
Metadata:
  Delete Gates: Released
```

It exited with status 6. A dry run of the Space delete was refused the same way:

```text
$ cub space delete --recursive walk-nginx-dev --dry-run        (10:39:53)
Failed: HTTP 409 for req tgkTqzlCmxzIrMlOWAGrWupWcMxwnGSX: 6 units still have delete gates; remove them first or use recursive_force
Details:
  failed to delete entity
```

`cub variant delete` refuses a gated variant unless it is given `--force`:

```text
$ cub variant delete walk-nginx-dev --dry-run        (10:39:53)
Failed: variant walk-nginx-dev has units with delete gates (Released): namespace, nginx, nginx-networkpolicy, nginx-pdb, nginx-service, nginx-serviceaccount; the Released gate comes off a unit when a release bundles it empty, which removes what it deployed. Remove the gates first, or pass --force to delete the variant with them
```

With `--force`, the dry run said what it would do, and the real run did it.

```text
$ cub variant delete walk-nginx-dev --force --dry-run        (10:40:00)
Would take "walk-nginx-dev" off its cluster, through apps space "workshop-argo-apps"
Would delete variant walk-nginx-dev (1ea5889a-f948-4c57-895d-67c386827035)
  and with it:
    delete 15 links: (the 15 Links, left out here)
    delete 4 releases: (the 4 Releases, left out here)
    delete 3 tags: walk-nginx-dev/release-2, walk-nginx-dev/release-3, walk-nginx-dev/release-4
    delete 6 units: walk-nginx-dev/namespace, walk-nginx-dev/nginx, walk-nginx-dev/nginx-networkpolicy, walk-nginx-dev/nginx-pdb, walk-nginx-dev/nginx-service, walk-nginx-dev/nginx-serviceaccount

$ cub variant delete walk-nginx-dev --force        (10:40:04)
Emptying Argo CD Application Unit "walk-nginx-dev" in apps space "workshop-argo-apps"...
Publishing apps space "workshop-argo-apps" Release...
Deleting Argo CD Application Unit "walk-nginx-dev" from apps space "workshop-argo-apps"...
Waiting for root Application "workshop-argo-apps" to release Application "walk-nginx-dev" (timeout 3m0s)...
  deleting Application "walk-nginx-dev" (and its resources)...
Successfully deleted variant walk-nginx-dev (1ea5889a-f948-4c57-895d-67c386827035)

$ kubectl -n argocd get applications.argoproj.io        (10:40:12)
NAME                 SYNC STATUS   HEALTH STATUS
workshop-argo-apps   Synced        Healthy

$ kubectl -n nginx get deployment,service,pods        (10:40:12)
No resources found in nginx namespace.

$ kubectl get namespace nginx        (10:40:18)
Error from server (NotFound): namespaces "nginx" not found
```

The base was never published, so it needed no `--force`:

```text
$ cub variant delete walk-nginx        (10:40:18)
Successfully deleted variant walk-nginx (9f341aae-f967-4c60-ba95-a731aca65d3f)

$ cub cluster down --name workshop --delete-config        (10:40:19)
Deleting kind cluster "workshop"...
Deleting cluster "workshop" ...
Deleted nodes: ["workshop-control-plane"]

Deleting the ConfigHub config for "workshop"...
  deleting space "workshop-argo-apps"...
  deleting cluster space "workshop" (target + channel)...
  deleting service account "argo-workshop" (if any)...

Done.

$ cub space list        (10:40:19)
NAME       COMPONENT    OWNER    VARIANT    STAGE    ENVIRONMENT    REGION    LAYER    #UNITS
default                                                                                0
```

## What this run did not cover

- It ran on a local server, not a hosted organization.
- It did not run the look, compare or promote steps again.
- It removed the cluster with `cub cluster down`, so it did not check a clean-up that keeps the cluster and removes only the workload, beyond what `cub variant delete --force` already did.
- It did not try Flux or Sveltos delivery.
