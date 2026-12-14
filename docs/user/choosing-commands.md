# Choosing Commands

**UNOFFICIAL/EXPERIMENTAL**

This guide explains which command path to use for a Helm chart. If you
already have a Workshop package, use `cub package install` to save it in
ConfigHub. If you only want to inspect the files on your laptop, use the
installer plugin.

## Short Version

| User goal | Use |
| --- | --- |
| See what an arbitrary Helm chart and values render, without ConfigHub state. | `helm template` (plain Helm) |
| See which Units `cub helm install` would create, update or empty, without writing anything. | `cub helm template` |
| Store an arbitrary Helm chart, its inputs, and its rendered base in ConfigHub. | `cub helm install` |
| Load rendered files or a literal configuration OCI into ConfigHub Units. | `cub variant upload --component <name> --variant <name> <files-or-oci-ref>` |
| Install or update a Workshop package in ConfigHub. | `cub package install <full-oci-ref> --space <space>` |
| Find installed packages or inspect one Space. | `cub package list` or `cub package show --space <space>` |
| Preview a package on your laptop without signing in. | `cub installer setup --pull <installer OCI ref> --base <base>` |
| Keep one selected catalog preset as a local OCI layout or push it to a registry. | Add `--output-oci <path-or-oci-ref>` to `cub installer setup`. |
| Upload a reviewed rendered base into ConfigHub. | `cub installer upload` |
| Clone a reviewed ConfigHub Space into an environment, region, customer, or target variant. | `cub variant create` |
| Catch a derived ConfigHub variant up with its reviewed upstream Space. | `cub variant promote --dry-run`, then `cub variant promote` |
| Bring an existing Argo, Flux, KRM, rendered-manifest, app, platform, stack, or live-cluster estate into the model. | Read or export it from its current controller, upload the reviewed YAML with `cub variant upload`, then decide whether to keep it or build a maintained recipe. |
| Prove a repo artifact or live lane has not drifted. | the relevant `npm run ...` verifier |

Installing in ConfigHub writes Units. Releasing them to a cluster is a
separate step. The [official ConfigHub tutorial](https://docs.confighub.com/get-started/tutorial/)
shows what you can do once the configuration is in ConfigHub.

A one-shot render is only operationally safe if its inputs are recorded. For a
Helm chart, that means chart source, version, release name, namespace, values
files, `--set` flags, capability assumptions, CRD choices, and generated facts.
The catalog recipe path records those inputs today. A one-shot upload must keep
its own source record if upgrades and reinstalls are expected to be repeatable.

## What To Check Next

Each command path leaves the user at a different proof level. Check the matching
surface before making a stronger claim.

If the first question is "can I use this chart?", start with the generated
[Chart Use Guide](../../data/chart-use-guide/summary.md). It tells you whether
the chart is a public catalog entry, a promotion-review candidate, a
better-base-variant task, or a limitation-decision row. Then choose the command
path below.

| After this path | Check | What you can claim |
| --- | --- | --- |
| `helm template` | The rendered output and any local diff or schema check you ran. | You inspected a Helm render. No ConfigHub or live-cluster claim is implied. |
| `cub helm template` | The Units it says the install would create, update or empty. | You previewed an install. Nothing was written to ConfigHub, and no live-cluster claim is implied. |
| `cub helm install` | The `<component>-helm` source Space, `<component>-base` rendered Space, and their Units. | ConfigHub stores the chart inputs and rendered base. No maintained catalog or Kubernetes delivery claim is implied. |
| `cub variant upload` | ConfigHub Space and Unit list, source reference or OCI digest, labels, and diffs. | Rendered configuration became ConfigHub Units once. No maintained recipe or catalog support claim is implied. |
| `cub package install` | `cub package show --space <space>` and the Units in that Space. | The install record describes the selected package and its inputs. Check the cluster separately to see what runs. |
| `cub installer setup --pull ... --base ...` | Per-chart `CATALOG.md`, `helm-equivalence-receipt.yaml`, and `data/outcome-coverage/base-outcomes.csv`. | The selected base has a recorded recipe/package proof and render-parity status. |
| `cub installer setup ... --output-oci ...` | Installer pull-back check, source package digest, selected base, validator results, rendered object-set digest, and the controller receipt when one exists. | The selected preset's non-secret objects were written as OCI. Argo CD or Flux delivery is claimed only when a live receipt names that output digest. |
| `cub installer upload` | ConfigHub Units, upload/scan/safe-operation receipts, and `data/outcome-coverage/base-outcomes.csv`. | The rendered base exists in ConfigHub with the receipt lanes that are present for that row. |
| `cub variant create` | Derived variant receipt, upstream links, changed labels/target/gates, and `data/derived-variant-target-bound/summary.md` if it was delivered live. | A reviewed uploaded base was cloned/refined post-render. It is not a Helm rerender. |
| `cub variant promote` | Dry-run mutations, changed Units, upstream links, and any changeset/approval receipts. | A downstream variant was reconciled with its upstream Space through ConfigHub, not by silently rerendering Helm. |
| OCI/GitOps delivery | Runtime/GitOps receipt, controller status, workload checks, and `data/runtime-gitops/summary.md`. | The selected row was reconciled by Argo or Flux only if a committed receipt says so. |
| Two-cluster live parity | `data/live-kind-parity/summary.md` and the row receipt. | Regular Helm and `cub installer` reached the recorded live outcome for that exact chart/base row. |

## Graduation Path

A user can move through these paths over time. They do not need to choose the
full catalog model on day one.

| Stage | Command path | Result |
| --- | --- | --- |
| Inspect | `helm template` | Render an arbitrary chart locally and see the Kubernetes objects. |
| Preview an adoption | `cub helm template` | See which Units `cub helm install` would write, without writing them. |
| Adopt an arbitrary Helm chart | `cub helm install` | Store a HelmSource Unit and the rendered base Units in two ConfigHub Spaces. |
| Adopt files or OCI | `cub variant upload --component <name> --variant <name> <files-or-oci-ref>` | Load rendered files or a literal configuration OCI into ConfigHub Units. |
| Install a package in ConfigHub | `cub package install <full-oci-ref> --space <space>` | Save the rendered configuration and the choices you made. |
| Preview a package locally | `cub installer setup --pull <installer OCI ref> --base <base> [--output-oci <path-or-ref>]` | Start from a reviewed recipe/package base with locks, values, labels, receipts, and checks; optionally keep the selected result as OCI. |
| Operate | `cub installer upload`, `cub variant create`, `cub variant promote`, ConfigHub changesets, scans, approvals, OCI/GitOps, observations | Manage reviewed objects as ConfigHub Units and derived variants. |

Existing apps enter through the same model without a recipe rewrite:

| Existing source | First command path | Next decision |
| --- | --- | --- |
| Argo CD Application | Read the Application and rendered objects through Argo CD or the Kubernetes API, then use `cub variant upload`. | Preserve the controller source and target before changing delivery. |
| Flux HelmRelease or Kustomization | Read the source object and rendered objects through Flux or the Kubernetes API, then use `cub variant upload`. | Preserve the controller source and target before changing delivery. |
| Rendered KRM YAML or manifests | `cub variant upload --component <name> --variant <name> <files-or-oci-ref>` | Add labels, links, scans, gates, and observations. |

The important boundary is whether the user wants a one-time representation or a
maintained artifact. Direct commands are good for one-time representation.
Catalog entries are for repeatable bases, variant support, updates, patches,
and proof.

For concrete "you should see something like this" checks after each command,
use [Expected Results And Clusters](./expected-results-and-clusters.md). It also
explains when users need no cluster, a local kind cluster, their own Kubernetes
cluster, or a temporary cluster created by `cub cluster up`.

## Command Roles

### `helm template`

Use plain Helm when you want a local render of an arbitrary chart. It renders
to stdout, or to one file per object with `--output-dir`. It takes values files
and `--set` flags, and it needs no ConfigHub server connection.

Good for:

- inspecting chart output;
- debugging Helm values;
- creating a plain Helm baseline;
- producing input for `cub config check`, `cub variant upload` or another review.

It leaves the chart's `crds/` directory out unless you pass `--include-crds`,
and it renders hook manifests as ordinary documents. It creates no recipe, scan
receipt, upload receipt or ConfigHub record.

### `cub helm template`

Use this to see what `cub helm install` would do before you run it. It renders
the chart on your machine, asks the server which Units the upload would create,
update or empty in the Component's base Space, and writes nothing. It is the
same as `cub helm install --dry-run` and takes the same flags, so it needs a
ConfigHub server connection.

Hook manifests are dropped by default. `--include-hooks` keeps them as ordinary
resources but does not run Helm's hook lifecycle. CRDs are included unless
`--skip-crds` is set. Charts that depend on live `lookup` results or non-default
capabilities are outside this direct path.

Earlier releases of the `cub-helm` plugin used `cub helm template` for a local
render with `--output-dir`. That flag is gone, and the plugin's own help now
points to `helm template` for the rendered YAML.

### `cub helm install`

Use this when you want to store an arbitrary Helm chart and its inputs in
ConfigHub without first building a maintained catalog package.

The command creates two Spaces:

```text
<component>-helm: one HelmSource Unit per release
<component>-base: rendered Kubernetes Units
```

The HelmSource Unit records the chart reference, values, and render options.
The base is not assigned to a target. If `--namespace` is omitted, the chart is
rendered with `confighubplaceholder`; a later `cub variant create --namespace`
sets the deployment namespace.

This command does not apply anything to Kubernetes. Its hook, CRD, lookup, and
capability limits are the same as `cub helm template`.

### `cub variant upload`

Use this when you already have rendered Kubernetes files or a literal
configuration OCI and want to create ConfigHub Units from them.

It does not render a Helm chart. It reads files, directories, stdin, or an
`oci://` manifest bundle. It records an OCI source reference and resolved
digest when OCI is used.

Good for:

- quickly getting rendered configuration into ConfigHub;
- seeding a base Space from a reviewed OCI bundle;
- keeping every resource except Secrets as its own Unit, named after the
  resource;
- starting from Helm, AICR, CI output, or hand-written Kubernetes files without
  building a catalog entry first.

It does not, by itself, create the maintained catalog proof: supported base
variants, source/dependency locks, effective values, control-point reports,
Helm-equivalence receipts, scan/gate receipts, live parity receipts, upgrade
policy, or patch support.

### Install or update a package in ConfigHub

Core `cub` includes these commands. For example, to install Redis in a
Space called `bitnami-redis`, copy the full address from the Workshop
package page. A short name looks in a different registry.

```sh
cub auth login
cub package install oci://ghcr.io/confighub/workshop-packages/bitnami-redis:v25.5.3 --space bitnami-redis --namespace redis
cub package show --space bitnami-redis
```

Already installed? Run `cub package list` to find the Space. Check its
record with `cub package show` before you change anything. Installing the
same package into that Space again reads the answers you gave last time.
See [Can I update my app without reinstalling it?](./workshop-byo-charts-guide.md).

### `cub installer`

Use this optional plugin when you want to review files before signing in.
`cub installer setup` renders your chosen base locally. If you decide to
save those exact files in ConfigHub, use `cub installer upload` from the
reviewed work directory. Running `cub package install` would render again.

### `cub variant create`

Use this after a reviewed base has been uploaded to ConfigHub.

It clones an upstream Space and its Units into a downstream Space, preserves
links to upstream Units, and applies variant metadata such as `Variant`,
`Environment`, `Region`, and target.

Good for:

- creating environment, region, customer, or target variants;
- assigning a target;
- setting labels, annotations, gates, and policies;
- running PostClone triggers or approved post-render functions;
- preserving a visible relationship to the reviewed base.

It should not be used to hide a Helm rerender. If the request changes Helm
render inputs, object count, object shape, or lifecycle behavior, route back to
a `cub installer` base variant.

### `cub variant promote`

Use this when a downstream Space was created by `cub variant create` and the
reviewed upstream Space has changed. This is a normal ConfigHub server
operation for components represented as upstream/downstream Spaces, not a
helm-expt-only workflow.

Start with:

```sh
cub variant promote <downstream-space> --dry-run
```

Good for:

- seeing which downstream Units are behind their upstream Units;
- previewing mutation paths before writing;
- cloning Units that were added upstream after the downstream variant was
  created;
- associating the change with a ConfigHub changeset and change description.

It should not be treated as a Helm upgrade by another name. If the upstream
change required a Helm rerender, that rerender belongs in the `cub installer`
recipe/package path first. `cub variant promote` then carries the reviewed
upstream changes into the downstream ConfigHub variant.

### Existing Apps, Platforms, Stacks, And Live Clusters

Use this when the user asks:

```text
Can I load from my existing app, apps, platform, stack, or live cluster?
```

The answer is yes, but it is an adoption path, not the same path as starting
from a public catalog recipe.

| Existing source | First route | What the user should see first |
| --- | --- | --- |
| Argo CD Application | Discover/import the Argo app. | ConfigHub shows the app source, target, and rendered objects without changing the cluster. |
| Flux HelmRelease or Kustomization | Discover/import Flux state. | ConfigHub preserves controller source and target ownership. |
| KRM YAML or rendered manifests | Import as ConfigHub Units. | Units appear with labels and can be scanned, linked, and diffed. |
| Live cluster resources | Discover or import what exists. | A read-only inventory first, then an explicit decision to import, variant-create, or graduate. |
| Platform or stack | Represent multiple chart bases and app objects as one graph. | Components, labels, Spaces, targets, and links show what belongs together. |

Only graduate to a `cub installer` recipe when the app needs a maintained render
path, future chart refreshes, and catalog-grade proof.

## Routing Table

| Request | Route |
| --- | --- |
| "Show me what this arbitrary chart and values produce." | `helm template` |
| "Show me what storing this chart in ConfigHub would change." | `cub helm template` |
| "Store this arbitrary chart and values in ConfigHub." | `cub helm install` |
| "Load these rendered files or this literal OCI bundle into ConfigHub." | `cub variant upload --component <name> --variant <name> <files-or-oci-ref>` |
| "Install the Redis catalog entry in ConfigHub." | `cub package install oci://ghcr.io/confighub/workshop-packages/bitnami-redis:v25.5.3 --space bitnami-redis --namespace redis` |
| "Use a values file that changes storage, ingress, RBAC, CRDs, components, or topology." | create or choose a `cub installer` base variant |
| "Fill `extraDeploy`, `serverBlock`, `tpl`, sidecar, raw manifest, or config-block slots." | create or choose a reviewed `cub installer` base variant |
| "Create prod-us-east from this reviewed Prometheus base." | `cub variant create` over the uploaded ConfigHub Space |
| "Bring prod-us-east up to the latest reviewed Prometheus base." | `cub variant promote prod-us-east --dry-run`, then promote through a changeset |
| "Change target, environment, region, gates, labels, links, or observation policy." | derived ConfigHub variant |
| "Use an existing Secret that changes chart rendering." | base variant |
| "Bind an existing Secret reference already exposed by the base." | derived ConfigHub variant plus target-fact checks |
| "Publish to Argo or Flux through OCI." | publish/upload the reviewed base or derived variant, then run GitOps/runtime verification |
| "Prove Helm and installer reach the same live outcome." | `npm run kind-parity:run ...` or the live parity lane |

## The Proposed Bridge

One possible future bridge is an import command:

```text
cub installer import helm ...
```

or equivalent product wording.

This command does not exist. Such a bridge could turn a direct Helm chart,
values file, or one-shot rendered upload into a maintained recipe/package
candidate. Today, helm-expt uses repo generators and proof scripts to build the
same artifact chain.

## Repo Verifiers

The `npm run ...` commands are not product install commands. They verify the
repo corpus and live-test evidence. Keep them out of the default user path
unless the user is explicitly asking "how do I know this claim is true?"

Use them when you want to check claims:

| Need | Command |
| --- | --- |
| Check committed proof corpus quickly. | `npm run top20:verify-local-e2e` |
| Check all committed corpus artifacts. | `npm run verify` |
| Check a package/base renders like Helm. | `<chart>:compare` or `<chart>:verify-package` |
| Check strict two-cluster Helm-vs-installer parity. | `npm run kind-parity:run -- --chart <repo/chart> --version <version> --base <base>` |
| Check what live parity rows should be rerun next. | `npm run live-parity:rerun-plan` |

For the full test-command map, use [NPM Scripts](../../tests/npm-scripts.md).
