# Package quality: as-is entries, hardened presets and guardrail receipts

This is a proposal, not a decision. It answers
[#2521](https://github.com/confighub/helm-expt/issues/2521), which asks the
Catalog to produce secure, reliable packages. It builds on
[the model](../user/model-and-vocabulary.md) and adds no step to it.

## What happened

An outside reader installed the Catalog's Crossplane package into ConfigHub and
ran ConfigHub's guardrail checks on it. The package failed eleven rules. It
installed into the `default` namespace although another namespace was asked
for. It carried wildcard ClusterRoles, containers with no `runAsNonRoot` and no
dropped capabilities, no readiness probe and no NetworkPolicies. The reader
replaced it with a hardened package built in `confighub/packages`.

The reader's wider point is that a chart installed with its default values
usually fails these checks, so the Catalog should not publish such a package
without instructions to the agent and adequate validation.

## What the model already says

The model is three steps. Flatten it. Put it in an OCI bundle, with a plan if
it needs one. Load it into ConfigHub. Each part of the complaint already has a
place in it.

| The complaint | What the model says | Where it says it |
| --- | --- | --- |
| The namespace is fixed at `default`. | A value each destination supplies is a placeholder, set in a variant. | [The model](../user/model-and-vocabulary.md), "What the flattening verdict means" |
| The chart's defaults are unsafe. | "If the objects are wrong, change the source and flatten again." A different set of values is another preset. | [The model](../user/model-and-vocabulary.md), "The model in one line" and "Words" |
| Nothing showed the failures. | An entry holds receipts, "and what has not run is stated". | [The model](../user/model-and-vocabulary.md), "What is in the Catalog" |
| A scan ran, so the entry looked fine. | "Evidence is not a decision, and one scanner never settles everything." | [The doctrine](../../tests/doctrine.md), rule 10c |
| An unreviewed package was published. | "Permission is derived from the property, never asserted per entry." | [The doctrine](../../tests/doctrine.md), rule 11 |
| A platform built from such parts inherits the problem. | The seventh composition check is "Policy", where functions refuse a release. | [Composition certification](./composition-certification.md) |

So the model does not need a new concept. Five things it already names are
unfinished.

## What the records show today

| Fact | Count | Source |
| --- | --- | --- |
| Entries marked `machine-proof-only` | 103 of 172 | `recipes/*/*/*/catalog-status.yaml` |
| Entries marked `not-reviewed-for-production` | 152 of 172 | `recipes/*/*/*/catalog-status.yaml` |
| Package versions with no step that sets the namespace | 164 of 192 | `packages/*/*/*/installer.yaml` |
| Charts the external policy scan covers | 20 | `data/external-scan-lane/` |
| Entries with a hardened preset | 0 | `packages/` |
| Entries checked with ConfigHub's guardrails | 0 | No record exists |

Three more facts matter.

- The Crossplane page already records 26 critical findings from the local
  `cub check`, including the wildcard RBAC. The listing an agent reads says only
  that the scan was "checked", which means it ran.
- The local scan in each `scan-receipt.yaml` flags any ClusterRole. It does not
  read the verbs, the security context or the NetworkPolicies.
- The publisher reads no status. Every package directory is pushed, whatever
  its support level. Until 9 December 2026 it was pushed to
  `ghcr.io/confighub/packages`, the path the hardened packages use.

Whether `--namespace` is ignored on all 164 package versions has not been
tested. The missing step is the reason it was ignored on Crossplane.

## The proposal

### 1. Every as-is entry says what the guardrails found

The maintainers' advice changes how this starts. It begins with two or three
packages and widens from there; see
[What the maintainers advised](#what-the-maintainers-advised).

An as-is entry is a chart flattened with its default values. It stays in the
Catalog as evidence and as a starting point. Each one gains a guardrail receipt
that records the rule set, its version, and each finding. The entry page and
the agent listing show the support level and the count of findings. An entry
the guardrails have not run on says so.

### 2. The namespace bug is fixed in every package

Each package gains the step that sets the namespace, so the namespace asked for
at install is the one the objects carry. This is a defect against the model's
own placeholder rule, and it does not wait for the rest of this plan. A
published version is never rebuilt, so the fix arrives with each chart's next
version.

### 3. A hardened preset is the opinionated layer

A hardened preset is another preset of the same chart version, beside
`default`. It has its own recipe, bundle and plan, as `no-crds` and
`eks-inference` do. It passes the guardrails, or it records each exception with
a reason, as the Argo CD security decision already does.

### 4. Publishing follows from the receipt

A preset is published under a shared name in `ghcr.io/confighub/packages` only
when its guardrail receipt is clean or every finding has a recorded decision.
The publisher computes this from the receipt. Nobody asserts it for one entry.
Until then the Catalog's packages are published in a path of their own,
`ghcr.io/confighub/workshop-packages`.

### 5. A stack refuses undecided parts, and agents are told

Composition check 7 refuses a stack when a part has no decided guardrail
receipt. The Workshop skill and `llms.txt` gain one instruction, close to the
wording of #2521: the configuration must yield no guardrail warnings or errors
when installed, and an as-is entry is a starting point that has not met that
bar.

## What changes on the public pages

| Page | Change |
| --- | --- |
| [How the model works](../user/model-and-vocabulary.md) | One row under "An entry holds" for the guardrail receipt. The "Installer packages" section is corrected, because `confighub/packages` now also builds packages from charts. |
| The packages page | Each row shows its support level and its guardrail result. |
| Each entry page and agent listing | The same two facts, with the findings. |

The three steps, the flattening verdict, the plan and the words stay as they
are.

## What has been done already

- **Names.** `crossplane`, `metrics-server`, `vpa`, `tailscale-operator` and
  `secretsbot` are listed as names other repositories publish. The Catalog's
  metrics-server package is published as `metrics-server-helm`, as
  `argo-cd-helm` sits beside `argocd`. The Catalog's Crossplane package is no
  longer published, and `data/ghcr-packages/not-published.yaml` records why
  (#2526).
- **The namespace step, in every generator.** Every package version built
  from now on carries the step that sets the namespace, with a step for each
  object a chart renders into another namespace on purpose, and a check that
  every object moves (#2528, then the proof kit and the successor track).
  The 164 versions published without the step are listed and never rebuilt.
  [Package updates](../reference/package-updates.md#the-namespace-step)
  describes it. Three charts that nothing rebuilds still need it by hand.
- **The nightly update.** It had ended red for eleven nights and its pull
  request had gone unmerged, so no chart had moved to a newer version. It now
  finishes its view refresh and ends red only for a new failure (#2527).

- **A registry path of its own.** The Catalog's packages are published to
  `ghcr.io/confighub/workshop-packages` and installed by their full address.
  `ghcr.io/confighub/packages`, where `cub package install <name>` looks a
  bare name up, is left to the packages that passed the guardrails. The
  copies the Catalog published there earlier are no longer updated, and the
  packages maintainers may delete them.

## What the hardened Crossplane package already shows

The [Crossplane package in `confighub/packages`](https://github.com/confighub/packages/tree/main/packages/crossplane)
answers part of what this plan first asked. It is the worked example of a
hardened preset.

| Question | What that package does |
| --- | --- |
| How is the chart hardened? | A `values.yaml` sets the security context of both Deployments. Steps in `installer.yaml` add what values cannot: a readiness probe, the termination message policy, and Pod Security labels on the Namespace. NetworkPolicies and a default DeploymentRuntimeConfig are added beside the chart's objects. |
| How is the namespace handled? | The chart is rendered into `crossplane-system`, and a `set-namespace` step sets the namespace again at install, on every namespaced resource and on RBAC subjects. This is what #2528 does. |
| How is an exception recorded? | As an annotation on the object, `exceptions.guardrails.confighub.com/<rule>`, whose value is the reason. A step in `installer.yaml` writes each one, so the reason is in the package and on the object. |
| Which rules is it held to? | Its README says the render passes "with every `cub manage` guardrail pack selected". |
| What runs at every render? | `installer.yaml` lists the validators `vet-schemas`, `vet-merge-keys` and `vet-format`. |

So an exception has a settled form, and the namespace fix matches. A guardrail
receipt in the Catalog can record a finding as open, or as excepted with the
annotation's reason.

## Advice asked of the ConfigHub packages maintainers

These are the points this plan cannot settle alone. Each one changes what gets
built.

1. **How does the Catalog run the same rules?** The bar is every `cub manage`
   guardrail pack. Which command runs them on a rendered base in CI, with no
   Target, and how is the rule set's version named in a receipt? The
   NetworkPolicy rules ran only in a Space released to a Target. Is there a way
   to run them before that?
2. **Who builds hardened presets?** `confighub/packages` has built four from
   charts this month. One option is that it builds every hardened package and
   the Catalog supplies the as-is render, the findings and the receipts it
   starts from. The other is that the Catalog builds hardened presets to the
   same bar, with the same exception annotations. Which split avoids two teams
   hardening one chart?
3. **Where may an as-is package be published?** The choices were a marked
   name in the shared registry, a registry path of its own, or no publication,
   with the package kept in the repository as evidence.
4. **Should every package carry its Namespace?** The hardened Crossplane
   package carries its Namespace with Pod Security labels. Should an as-is
   package do the same, and at which level when the chart's pods would not
   pass `restricted`?
5. **Should every package list the three validators?** The Catalog's packages
   list none in `installer.yaml`.
6. **What should agents be told?** #2521 gives one sentence. Is there a fuller
   instruction, or a page to point agents at, that says how to meet the bar for
   a chart with no hardened preset?
7. **Should a stack refuse an undecided part?** Or is a warning enough while
   most entries have no receipt?

## What the maintainers advised

The packages maintainers answered the first three points on 9 December 2026.

| Point | Advice | What follows |
| --- | --- | --- |
| 1. How the Catalog runs the same rules | Run `cub manage guardrails install` before uploading any package. Then upload the package into ConfigHub and release it into a cluster, because that is also how a package is shown to work at all. | There is no check that runs on a rendered base alone. A guardrail receipt comes from a live run, and live runs here go one at a time. The cub release this repository pins has no `cub manage` command, so the first step is to find the release that does. |
| 2. Who builds hardened presets | Nobody at scale yet. Hundreds of packages cannot be reviewed by a person, and the process is not yet trusted. Bring two or three packages up to the bar, widen a little, and repeat. Add a check that exceptions are not being added everywhere. | The plan starts with two or three packages. Each guardrail receipt counts its exceptions, and a gate limits or reviews that count. |
| 3. Where an as-is package may be published | Under a different prefix while quality is in doubt. | Done: `ghcr.io/confighub/workshop-packages`. |

Points 4 to 7 are still open.

## Order of work

1. Fix the namespace step in every package. The generators are done. The fix
   arrives with each chart's next version, because a published version is
   never rebuilt. Still to do: the three charts nothing rebuilds
   (`bitnami/contour`, `bitnami/redis`, `projectcalico/tigera-operator`), the
   Kubara, NVIDIA and AICR charts, whose next version a person adds, and any
   chart with no newer upstream version, which needs a package revision.
2. Take two or three packages through the maintainers' path: install the
   guardrails, upload the package, release it to a cluster, and record what
   the guardrails found. Show the maintainers the findings and the number of
   exceptions before widening.
3. Add the check on exceptions, so a package cannot pass by excepting every
   rule.
4. Widen a few packages at a time. Record a guardrail receipt for each, and
   show it on pages and listings.
5. Move a package to `ghcr.io/confighub/packages` only when its receipt is
   clean or every finding has a recorded decision, and the maintainers agree
   to the name.
6. Add composition check 7 and the agent instruction.

## Related

- [The model](../user/model-and-vocabulary.md)
- [The doctrine](../../tests/doctrine.md)
- [Catalog promotion review](./catalog-promotion-review.md)
- [Composition certification](./composition-certification.md)
- [What we refuse to claim](../user/what-we-refuse-to-claim.md)
