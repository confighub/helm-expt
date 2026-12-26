# Nightly Package Updates

**UNOFFICIAL/EXPERIMENTAL**

Every chart the catalog packages lives in `packages/<repo>/<chart>/<version>/`,
one directory per chart version. Upstream keeps publishing new chart versions.
The nightly package update notices them and builds the new package version, so
the catalog does not fall behind unless a person decides it should.

It is `scripts/package-updates.mjs`, run each night by
`.github/workflows/packages-nightly.yml`. The model is the one the
`confighub/packages` repository uses: per package, find the newest upstream
version, update, test, commit. A failure leaves that package as it was, is
reported, and does not stop the others.

## What A Night Does

1. Checks that upstream has not changed the bytes behind a version the catalog
   already locked (`npm run flattening-witnesses:recheck`). Drift without a
   recorded decision stops the run.
2. Records what the publish workflows put on GitHub's registry since the last
   run (see [Recording Publications](#recording-publications)) and commits the
   receipts on their own.
3. For each packaged chart, compares the newest packaged version with the
   newest stable version upstream publishes. A Helm repository is read through
   its `index.yaml`; an OCI repository through the registry's tag list.
4. For each chart that moved, in a family the job can update (below):
   generates the new version with the generator that built the chart's newest
   package, runs that generator's own checks, checks that the new package
   keeps every base the previous version has, and commits the chart's files on
   their own. On any failure the chart's files are put back and the failure is
   reported. The pull request holds at most eight new versions a night
   (`--max`), so it stays reviewable; the rest follow once it is merged.
5. Regenerates the catalog views the new versions and receipts leave stale and commits
   them once (see [Catalog Views](#catalog-views)).
6. Pushes the commits to a `bot/package-updates-<date>` branch and opens one
   pull request, or replaces the branch and description of the one already
   open. It dispatches `full-verify.yml` and `site-verify.yml` on the branch,
   because a pull request opened with the workflow token starts no checks.
7. Opens an issue for each chart whose update failed, unless an open issue has
   the same title, and keeps one issue listing the charts that moved but need
   a person. The run ends red when a failure is new: a chart whose issue this
   run opened, or a failure of the catalog views or the receipts. A chart
   failure whose issue was already open is listed again in the pull request
   and does not end the run red, so a red night always means something
   changed.

Each new version also updates the chart's `packages/<repo>/<chart>/upstream.yaml`
and `data/ghcr-packages/packages.csv`, which list every version and the tag it
is published under, in the same commit as the version.

The job never pushes to `main` and publishes nothing. Merging the pull request
publishes: the publish workflow publishes every package version the registry
does not have on a push to `main`, as
`oci://ghcr.io/confighub/workshop-packages/<name>:<tag>`, signed as that workflow. So
the pull request is reviewed as a release.

## What The Reviewer Reads

The pull request body has one row per new version: the previous version, the
new one, the family that built it, and the objects each base renders, before
and after. A count that changed is marked.

Most proof declarations keep a table of object counts that a person reviewed
for each version (`versionExpectations` in `scripts/<chart>-proof.mjs`). A
version missing from the table is refused, and that stays true. The nightly
runs the generator with `HELM_EXPT_RECORD_EXPECTATIONS=1`, which renders the
missing version anyway and writes what it observed into the table, as the last
entry, next to the previous versions' entries. The entry is shown in the pull
request. It is an observation until the person merging accepts it; merging is
the review. A count the render cannot produce, such as a base the new version
no longer has, leaves the entry unwritten and the update failed. Entries
already in the table are never rewritten
([`scripts/lib/reviewed-expectations.mjs`](../../scripts/lib/reviewed-expectations.mjs)).

## Families

The family of a chart is read from the data: the `README.md` of its newest
package names the batch lane that built it, and a chart with a proof
declaration is found by the chart identity the declaration names. `FAMILIES`
in the script holds what each family can do.

| Family | Built by | Nightly |
| --- | --- | --- |
| `proof-kit` | `scripts/<chart>-proof.mjs` on `scripts/lib/proof-kit.mjs` | Updates. Generates against the exact upstream archive (URL and SHA-256), packages with the installer CI pins, syncs the packaged CRD bundle when a base declares target facts. |
| `next80` | `scripts/generate-next80-full-proofs.mjs --only <ref>` | Updates a chart whose package has the `default` base, and any other base with a recorded plan. Moves the chart's corpus row to the new version and regenerates that chart, its proof-index row and the corpus lock. |
| `successor-track` | `scripts/generate-successor-track.mjs --chart <ref>` | Updates the same way, including the row's `appVersion`. |
| `chart-successor` | `scripts/chart-successor-proof.mjs`, with the chart's file in `scripts/chart-successors/` | Updates. These are the twelve charts the Kubara lists packaged first. A list still holds the versions a Kubara catalog pins, and every newer version is built from the chart's own file. |
| `kubara-catalog-3.0`, `kubara-catalog-1.1` | the Kubara coverage lists | Reported. A chart is in one of these families only while it has no file in `scripts/chart-successors/`. No chart is today. |
| `nvidia-gpu-stack`, `aicr-nested-charts` | `scripts/nvidia-gpu-stack-coverage.mjs` | Reported. Each version is a reviewed entry with chart-specific bases; an AICR list holds only versions an AICR entry pins. |
| `bespoke` | a chart-specific script or a hand-made package | Reported. Nothing in the repository rebuilds it at another version. |

The corpus generators build only the `default` base. Many corpus packages also
carry bases another lane added (`no-crds`, `ha`, a reviewed controller base),
and a new version built by the corpus generator alone would drop them.

The nightly rebuilds such a base when its inputs are recorded. The record is
the chart's entry in `data/variant-backlog/wave-plans/<wave>.json`, the plan
`scripts/run-variant-wave.mjs` first built the base from. It is matched by
chart and base name, and not by the version it was first run at. After the
corpus generator builds `default`, the nightly runs
`scripts/generate-variant-proof.mjs` once per extra base with the plan's
`set`, `values`, `base` and `noIncludeCrds` inputs.

A rebuilt base is refused in three cases.

- It renders the same bytes as the base under it. Upstream renamed or removed
  the value the plan sets, so the plan no longer changes the chart.
- It is named `no-crds` and still renders a CustomResourceDefinition.
- Its package has the namespace step and, set up into another namespace, it is
  unlike the chart Helm renders into that namespace. This is the check the
  `default` base gets.

A chart with a base that has no plan is still reported as needing a person. To
make one updatable, add its inputs to a wave plan.

Some bases are the default render under a second name, such as
`default-reviewed`. Their plan is `"aliasOf": "default"`. The generator refuses
an alias that does not render the same bytes as the default base.

A plan for a base that already exists is recorded in
`data/variant-backlog/wave-plans/recorded-bases.json`, with the base named in
`variant`. It is accepted only when replaying it at the committed version
writes the committed package again, byte for byte. Two commands check that.

```sh
node scripts/run-with-pinned-installer.mjs -- \
  node scripts/generate-variant-proof.mjs <repo>/<chart>/<version> <base> <the plan's inputs>
git status --short -- packages/<repo>/<chart>/<version>
```

No output from `git status` means the plan rebuilds the base. The replay also
rewrites receipts under `recipes/`, which are restored and not committed. When
upstream has replaced the archive behind the committed version, as Fairwinds
did for `vpa` 4.11.0, the replay stops at the archive's digest. That plan was
accepted because the replacement archive renders the committed base. For every family,
`--verify-update` also refuses a new version that lacks a base the previous
version has.

### Charts that need a choice

A newer version of a chart can ask a question the job cannot answer.
`NEEDS_A_CHOICE` in the script lists those charts with the question. The
nightly reports them and does not try to build them.

| Chart | What a person chooses |
| --- | --- |
| `argo-cd/argo-workflows` | Which namespaces workflows run in. The chart writes the same Role into its own namespace and into `default`. |
| `autoscaler/vertical-pod-autoscaler` | Where the webhook certificate comes from. The chart now makes a new one at every render. |
| `external-dns/external-dns` | The sync policy. The chart no longer renders without one, and `sync` deletes DNS records. |
| `istio/istiod` | How the package is installed. The chart keeps its bindings in `global.istioNamespace`, whatever namespace it is installed into. |
| `prometheus-community/kube-prometheus-stack` | Whether the setup Jobs in the package, and their image, suit the new version. |

Each entry names the packaged version it holds. It stops applying when a
person builds a newer version, and the self-test then asks for its removal.

### The namespace step

A package built before December 2026 has no step that sets the namespace, so
`--namespace` at install is ignored and the objects stay in the namespace the
chart was rendered into (#2521). A published version is never rebuilt, so the
fix arrives with each chart's next version.

[`data/package-updates/published-without-namespace-step.yaml`](../../data/package-updates/published-without-namespace-step.yaml)
lists the 164 package versions published without the step. Nothing is added to
it. `node scripts/generate-package-upstreams.mjs --verify` fails on a package
version that lacks the step and is not listed, and on a listed version that
has it.

Every version built after those carries the step
([`scripts/lib/namespace-step.mjs`](../../scripts/lib/namespace-step.mjs)):

- **The step.** `installer.yaml` gains a `set-namespace` transformer, which
  sets the namespace asked for at install on every namespaced resource and on
  RBAC subjects.
- **Objects the chart puts elsewhere.** A chart may render a few objects into
  another namespace on purpose, as cert-manager renders its leader-election
  Roles into `kube-system`. `set-namespace` would move them, so each one gets
  a step after it that puts the object back. The subjects of a RoleBinding
  put back this way still follow the install namespace, where the
  ServiceAccount is. The steps are derived from the render.
- **The comparison with Helm.** The step writes a namespace where the chart
  left one off: on an object, or on a ServiceAccount subject of a binding.
  Those fields are accepted. Any other difference still fails.
- **The move check.** The package is set up a second time into a namespace no
  chart uses, `namespace-move-check`. An object left in the rendered namespace
  fails the chart.
- **The comparison with Helm in that namespace.** A version being built is
  rendered by Helm into the same probe namespace, and a field in which the
  package is unlike that render fails the chart.

#### Strings that name the namespace

`set-namespace` rewrites an object's own namespace and the subjects of a
binding. It does not look inside a string, so a namespace the chart writes
into one stays as it was rendered.

`aws-ebs-csi-driver` 2.69.0 renders an admission policy that matches the user
name `system:serviceaccount:<namespace>:ebs-csi-node-sa`. Installed into another
namespace, the package moves the ServiceAccount and the policy still names the
namespace the chart was rendered into, so the policy stops matching. A Service
address (`<name>.<namespace>.svc`), a `--namespace=<namespace>` argument and a
`<namespace>/<name>` reference go wrong the same way.

A version being built is therefore rendered by Helm a second time, into the
probe namespace, and compared with the package set up into it. Every field
that holds the probe namespace in Helm's render must hold the same value in
the package. A field that differs fails the chart, and the message names the
object, the field and the string. This is the message for that policy when
its package has no step for it:

```text
aws-ebs-csi-driver/aws-ebs-csi-driver set up into another namespace is unlike the chart Helm renders into it, in 1 field(s) that set-namespace does not get right:
  ValidatingAdmissionPolicy ebs-csi-node spec.matchConditions[name=node-service-account].expression holds "request.userInfo.username == \"system:serviceaccount:aws-ebs-csi-driver:ebs-csi-node-sa\"" where Helm writes "request.userInfo.username == \"system:serviceaccount:namespace-move-check:ebs-csi-node-sa\""
```

The comparison also fails an object that Helm keeps in a namespace the chart
names, such as `kube-system`, when `set-namespace` moved it. An object the
chart puts in `kube-system` and a restore step puts back is the same on both
sides and passes.

The probe namespace is what makes the comparison exact. The update gives a
chart its own name as its namespace, so that name is also in labels, image
names and commands, and a search for it would report those. Only the
namespace is ever `namespace-move-check`. A Secret's values are decoded
before they are compared, and a string that holds JSON is compared field by
field.

A version that fails is not built, so it is never published. That is
deliberate, because a published version is never rebuilt. The package needs a
step after `set-namespace` that writes the string with the install namespace
in it.

The generators write that step from the comparison itself
(`completeNamespaceSteps`). The comparison names each object, each field, the
text the package holds and the text Helm writes. The step replaces the first
text with the second, and puts `{{ .Namespace }}` where Helm wrote the probe
namespace. The rules are these.

- One step holds every correction, because the installer reads all the objects
  of a package again for each step.
- A correction applies only where the field holds the exact text the chart
  was rendered with.
- An object or a subject that Helm keeps in a namespace the chart names, such
  as `kube-system`, is put back there.
- The package is then set up into the probe namespace again and into a second
  one, `another-install-namespace`, and compared with Helm in both. One
  difference fails the chart.
- A field that no step can hold fails the chart, and a person writes the step.
  Text with `{{` in it is an example, because the installer would expand it.

The step is part of the package, so the pull request shows it, and a proof
kit receipt repeats it under `namespaceFieldSteps`.

A step can also be written by hand. This one makes the policy above follow the
namespace:

```yaml
- description: "Keep the EBS node policy principal aligned with the selected install namespace."
  invocations:
    - name: "set-yq"
      args:
        - '(.spec.matchConditions[] | select(.name == "node-service-account") | .expression) = "request.userInfo.username == \"system:serviceaccount:{{ .Namespace }}:ebs-csi-node-sa\""'
  toolchain: "Kubernetes/YAML"
  whereResource: "ConfigHub.ResourceType = 'admissionregistration.k8s.io/v1/ValidatingAdmissionPolicy' AND ConfigHub.ResourceNameWithoutScope = 'ebs-csi-node'"
```

`namespaceTransformers` writes that step for `aws-ebs-csi-driver`, from
version 2.69.0. The move check also reads that one policy by name on every
run, with or without a Helm render, and the receipt records it as
`ebsNodePolicyPrincipalMatchesInstallNamespace`.

A declaration on the proof kit lists such a step in `packageTransformers`.
The `next80` and `successor-track` generators take no other hand-written
step, so a chart of theirs that still fails stays on its published version.

The comparison needs Helm and the chart archive. It runs when the proof kit,
`next80` or `successor-track` builds a version, and that includes a kit
declaration that lists `set-namespace` itself. It does not run when a published package is verified
from the files in the repository. The package receipt of a `next80` or
`successor-track` version records it under `namespaceMove`, as
`namespaceDependentFields` (the fields Helm writes the namespace into) and
`fieldsUnlikeHelmInProbeNamespace` (always `0` in a version that was built).

#### Published versions the comparison reports

`scripts/namespace-move-report.mjs` runs the same comparison on a package that
exists. It renders the chart again from what the recipe records, checks that
render against the stored one, and writes nothing.

```sh
node scripts/run-with-pinned-installer.mjs -- node scripts/namespace-move-report.mjs packages/bitnami/mongodb/20.0.23
node scripts/run-with-pinned-installer.mjs -- node scripts/namespace-move-report.mjs --all
```

On 2026-12-12 it named these versions, out of the 36 in the repository that
carry the step. Each one works in the namespace it was rendered into.
Installed into another namespace with `--namespace`, the field in the last
column does not follow. They keep their bytes. `argo-cd` 10.20.9 and
`mongodb` 20.0.26 were built and published on that date, before the
comparison existed. The next version of each chart gets the step the
generator writes.

| Package versions | Base | What does not follow the namespace |
| --- | --- | --- |
| `argo-cd/argo-cd` 10.20.9 | both | The notifications controller Deployment passes `--namespace=argocd`. |
| `bitnami/mongodb` 19.0.7, 19.0.9, 19.1.0, 20.0.23, 20.0.26 | `existing-secret-replicaset` | The replica set script in ConfigMap `mongodb-scripts` reaches its members at `mongodb-headless.mongodb.svc.cluster.local`. |
| `hashicorp/consul` 2.0.0 | both | The server StatefulSet names its volume claim `data-consul`, where Helm names it after the namespace. |
| `hashicorp/consul` 2.0.0 | `secure-mesh-existing-secrets` | The `server-acl-init` Job passes `-k8s-namespace=consul`, and ConfigMap `helm-values` records `consul` as the release namespace. |
| `karpenter/karpenter` 1.14.0 | all three | Role and RoleBinding `karpenter-dns` move with the package. Helm keeps them in `kube-system`. |
| `metrics-server/metrics-server` 3.13.0, 3.13.1, 3.14.0 | both | RoleBinding `metrics-server-auth-reader` moves with the package. Helm keeps it in `kube-system`. |
| `prometheus-community/prometheus` 29.8.0 | `default` | The Alertmanager discovery rule in ConfigMap `prometheus-server` keeps pods of namespace `monitoring` only. |

#### Which generators apply the step

| Family | How a version gets the step |
| --- | --- |
| `proof-kit`, and every declaration on `scripts/lib/proof-kit.mjs`, which includes the Kubara and NVIDIA lists | The kit adds the step to every version that is not on the list, ahead of any transformer the declaration names. A declaration that names `set-namespace` itself is left as it is. |
| `next80` | The update gives a corpus row that names no namespace the chart's own name, as `cub helm install` does. The generator renders the row into that namespace and adds the step. The package receipt records the move check under `namespaceMove`. |
| `successor-track` | The same, and a version that is not on the list must name a namespace other than `default`. |
| `bespoke` | Nothing rebuilds these three charts, so each needs the step written by hand in its next version. |

The NVIDIA and AICR lists hold versions that an entry pins. A newer version of
one of those charts gets the step when a person adds it.

A declaration that pins an upstream digest, such as the ACK charts' archives
and Karpenter's controller image, keeps it in `versionExpectations`. The
nightly records the new digest there beside the counts, and the reviewer
accepts both.

## Not Yet Published

A catalog entry names the digest a user pulls, so the catalog maps cannot list
a version before it is published, and their generators refuse any recipe
without a publication receipt. Each version the update builds is added to
`data/package-updates/pending-publication.yaml`. The chart maps and the
Catalog records leave a listed version out until its publication receipt
exists. A missing receipt for a version not listed still fails, and a listed
version whose receipt exists fails the chain until its entry is removed, so
the register only ever holds versions that are truly waiting.

A version is published when a receipt records it on GitHub's registry
(`runs/ghcr-packages/<name>/<tag>.yaml`), or in the earlier Google registry
(`runs/installer-oci/<name>/<tag>/installer-package-publication-receipt.yaml`).
A GitHub receipt makes GitHub the location every page, command and record
names; the Google copy, when there is one, is shown as the earlier location.

## Recording Publications

The publish workflows can read the repository but not write to it, so they
cannot commit the receipts of what they publish. The nightly job does it at
the start of each run, with no credential:

- `node scripts/publish-ghcr-packages.mjs --observe --missing` reads each
  catalog package version on `ghcr.io/confighub/workshop-packages` that has no receipt,
  with no credentials, verifies its signature against
  `packages-publish.yml@refs/heads/main`, and writes its receipt.
- `node scripts/publish-catalog-oci.mjs --observe --missing` does the same for
  the configuration artifacts on `ghcr.io/confighub/configs/catalog`
  ([Catalog configuration OCI on GitHub's registry](catalog-oci-on-ghcr.md)).
- A package version that now has a receipt comes off the pending register.

These are committed together, before any new version, and the catalog views
are regenerated with the rest. So a version merged one night is published by
the merge, and the next night's pull request carries its receipt; once that
pull request is merged, the Catalog names the version on GitHub with no person
involved. A version the registry does not serve yet is reported and left for a
later night. `node scripts/package-updates.mjs --record-publications` does the
same on a laptop and stages the receipts; run `--refresh-views` after it.

The signed package index, `data/installer-oci-packages/packages.json`, lists
the packages in the earlier registry and is signed by a Google service
account, so it is not changed by a GitHub publication.

## Catalog Views

A new package version leaves many generated views stale: catalog status,
chart maps, the package index summary, readiness reports, the site. Nothing
lists them. `--refresh-views` runs every derived-view gate in the verify chain
(a `--verify` whose script also has `--generate`), regenerates what each
failing gate names in its own message ("is stale; run npm run ..."), or runs
its `--generate`, in chain order, and repeats until the gates pass. The site
keeps its timestamp (`HELM_EXPT_SITE_GENERATED_AT`). A gate whose generator
renders charts, runs the installer or runs proof declarations rebuilds
evidence rather than a view, so it is never regenerated here; the nightly also
refuses a refresh that changes anything under `packages/` or a recipe's
renders, receipts or source lock.

## On A Laptop

Helm must be the build the render receipts record (`v4.1.4+g05fa379`), and
`python3` must have PyYAML. Package generation goes through
`scripts/run-with-pinned-installer.mjs`, which builds the installer commit CI
pins on first use.

```sh
# What moved, without writing anything.
node scripts/package-updates.mjs --latest
node scripts/package-updates.mjs --latest argo-cd/argo-cd kedacore/keda

# One chart, in the working tree. Without a version, the newest upstream one.
node scripts/package-updates.mjs --update argo-cd/argo-cd
node scripts/package-updates.mjs --verify-update argo-cd/argo-cd 10.20.0

# The catalog views the new version moves.
node scripts/package-updates.mjs --refresh-views

# What the workflow runs: commits on the current branch, report in a folder.
node scripts/package-updates.mjs --nightly --max 2 --report /tmp/package-updates

# Offline checks of the script itself.
node scripts/package-updates.mjs --self-test
```

`--nightly` refuses to start when `packages/`, `recipes/`, `scripts/` or
`data/` have uncommitted changes, because it commits.

## The Weekly Catalog Refresh

`.github/workflows/catalog-refresh.yml` recorded upstream movement for twenty
charts in `data/latest-top20-refresh/` and listed commands in a pull request.
The nightly now builds the packages for that movement, so two scheduled bots
would open two pull requests for one upstream release. The weekly refresh
keeps its manual trigger, for when the top-20 review views are wanted, and the
nightly runs its byte-drift recheck every night.
