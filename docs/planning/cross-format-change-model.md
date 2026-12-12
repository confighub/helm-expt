# Changing a running configuration without rebuilding its installer

Reviewer edition 3 · 12 December 2026 · implementation plan · unofficial and experimental

A team installs an application once. Later it wants to scale one environment, patch an image across a fleet, or run a post-install job. Which parts of the original installation still apply? Which local decisions should survive the next upstream update? Workshop should answer those questions from the actual configuration, plan and target. The first answer should fit in a few lines and link to the evidence.

**The rule for operators:** keep shared defaults in the base and deliberate local choices in the variant. When the base changes, preview what each variant will receive. Keep a choice, adopt the current default, or let a future change take effect. Release the result through the existing delivery path and check what actually ran.

## What the NGINX trial settled

Two sibling variants shared one ConfigHub upstream. Each started with a protected local override of two replicas. The real chart change from 25.2.19 to 25.2.22 changed chart and application labels, including pod-template labels. The two renders contained the same five objects, the same image digest and the same default of one replica. To make the ownership decision observable, the trial then changed the test base default to three and later to four. These last two defaults were deliberate experiment inputs. [Chart comparison](../../runs/measured-promotion-proof/nginx-replica-override/chart-diff.json)

| Observed in ConfigHub | Base | Keep | Follow |
| --- | ---: | ---: | ---: |
| Clone from 25.2.19 | 1 | 1 | 1 |
| Edit both variants and protect replicas | 1 | 2 | 2 |
| Promote 25.2.22 | 1 | 2 | 2 |
| Promote test default three | 3 | 2 | 2 |
| Remove protection on Follow | 3 | 2 | 2 |
| Edit Follow to adopt the current default | 3 | 2 | 3 |
| Promote test default four | **4** | **2** | **4** |

All six promotions used the plan returned by their own server preview. At the final promotion, the protected variant reported a conflict on the replica field and retained two. The other accepted four. A separate server-only control removed protection and skipped the alignment edit. That variant also reached four on the next promotion. **Removing protection opens the field to a future upstream change. An operator who wants the current base value immediately can make a separate edit.** One matching value alone cannot establish which behaviour will persist. This is observed for this field on ConfigHub v0.11.1. [Unit readbacks](../../runs/measured-promotion-proof/nginx-replica-override/unit-revisions.json) · [Previews and results](../../runs/measured-promotion-proof/nginx-replica-override/promotions.json) · [Control](../../runs/measured-promotion-proof/nginx-replica-override/unprotect-only-control.json)

One disposable Kubernetes cluster received the five objects from each final variant in separate namespaces. Both initial server-side admission checks failed because the namespaces were absent. Creating them allowed admission. The first startup also exposed a node-local image-import naming error. Correcting the local alias allowed the same pinned image and manifests to run. We then replayed the saved Deployment revisions in order on the same two Deployment UIDs. Ready pods and ready service endpoints tracked **2 and 2 → 2 and 3 → 2 and 4**. Each service returned HTTP 200 at each checkpoint. Delivery was by direct apply. Continuous availability, an OCI release, Argo CD or Flux enforcement, rollback and post-install jobs each require their own observations. [Run receipt and exact inputs](../../runs/measured-promotion-proof/nginx-replica-override/receipt.json) · [Kubernetes observations](../../runs/measured-promotion-proof/nginx-replica-override/live-transitions.json)

## What changes and who owns it

| A user asks to… | Work in the existing model | What changes as a result |
| --- | --- | --- |
| Change an installation choice supported by the current installer | Run its native input checks and setup against the selected preset. Compare all emitted configuration and plan changes. | New base output where it differs. The same installer can produce it. |
| Change a local setting or an application image | Edit the variant. Name who owns the choice, where its authority comes from, what it affects and when to revisit it. | A variant revision. Delivering it creates a release according to the chosen route. An image update alone need not create a package version. |
| Adopt a new upstream version | Compare old and new bases, then evaluate the next base against each variant and its local choices. Review changed dependencies even when the override path itself is untouched. | A base revision and the selected downstream promotions. Compare actual image digests as well as labels and versions. |
| Change packaged behaviour or the bundled plan | Select an existing suitable package or publish changed package content under a new immutable identity. Retain the plan identity separately from the objects applied. | New digest for each changed artifact. Reassess the destinations that depended on it. |
| Execute or retry a post-install customisation | Resolve the existing plan against the actual runtime, actor, prerequisites and ordering. Check earlier effects before retrying a partially completed job. | An attempt and its receipt. The installer, plan bytes and variant may all stay the same. |

An image change can stay local when the selected package still supplies the necessary installation behaviour and the relevant compatibility checks hold. Review every supported reference to that image, including init containers, plus its flags, RBAC, CRDs, data compatibility and plan dependencies where applicable. A tag may change its executable with an empty object diff. Bind a code claim to a digest actually selected at execution. When an image needs a different schema, permission or migration, bring that change into the review. An old chart label is evidence of the retained base, never proof of the replacement executable. Record both identities.

## The smallest useful check

A **named check** asks whether a specific property holds for an identified operation. It may compare fields across objects, inspect an unchanged reference to a moving subject, or check a plan requirement against a target. Examples are “this policy still refers to the intended ServiceAccount after changing namespace” and “this variant still has two replicas after the new base is promoted.”

1. Read the old and proposed native inputs, including the selected installation profile, base, variant, executable and bundled plan wherever they contribute. Use independently trusted policy to determine who may act. Generic ownership prose cannot grant field-level authority.
2. Compute the complete structural diff within the supported input boundary. For each applicable check, record its name and implementation revision, subjects, dependencies, result and evidence. List remaining changes and unsupported boundaries. Preserve native ordering and schema semantics. Redact sensitive values.
3. Return three answers a person or agent can use separately: who can approve the change, which compatibility properties were checked, and what the target has actually done. A passing relationship does not clear an unrelated privilege change.
4. Start with a read-only advisory comparison. A blocking verdict requires an explicitly adopted policy with named requirements, a decision for uncovered changes, and an identified actor able to stop that release or execution. An automatically syncing controller needs a proven control point to support an enforcement claim. Evidence is reusable while the dependencies, target facts, trust and freshness required by the claim still hold.

Formally, for an operation and a property, evaluate the property on its declared before/after inputs and dependencies. Record a finding of satisfied, violated or unknown for **that property**. The unreviewed set is the structural changes for which the relevant properties have no assessment. Keep unsupported or opaque parts of the input visible even when the visible diff is empty. An advisory comparison is useful with unknowns. A required unknown withholds the scoped policy verdict. Actual delivery and recovery each need an attempt-specific observation. These are report meanings, with no new package schema or configuration language.

## How it extends the supported formats

| Source | Use what the project already records | Example limit |
| --- | --- | --- |
| Helm | Chart, values, exact render context and objects, installer preset and lifecycle plan | A new chart label can coexist with the same image digest. |
| ConfigHub installer | Native inputs, transformations, selected base, packaged plan and setup receipt | A namespace transformer can miss a principal embedded in an expression. |
| AICR | Selected native recipe or profile, component ownership, stage ordering and constraints | Inspect embedded values using the selected profile. Unsupported input stays unknown. A different profile supplies no authority. |
| Timoni and Kubara | Module or generator inputs, target queries, selected components and native actions | Rendered objects alone cannot establish ordered upgrades or operations. |
| YAML, OCI and GitOps wrappers | Exact object inventory and digests. Follow nested sources and identify the component that reconciles them. | OCI identifies transport and content. A wrapper around another chart does not establish what that chart will execute. |

A genuine post-install plan job remains part of the bundle. Preserve its identity and, when preparing an object-only release, verify the actual inclusion or deliberate removal of plan documents. Record the resolution separately from the run. A job capable of changing external state needs a named owner, privileges, retry semantics and observable completion. If it changes a supposedly preserved property, scope that property to the correct phase or revise the plan. The catalogued route, a resolution flag and delivery observations answer different questions. [Workshop model](https://github.com/confighub/helm-expt/blob/1b69cc7e84799977a87b553a714b6c3f08aed504/docs/user/model-reference.md) · [Bundle specification](https://github.com/confighub/helm-expt/blob/1b69cc7e84799977a87b553a714b6c3f08aed504/docs/reference/certified-bundle-spec.md) · [AICR model](https://github.com/confighub/helm-expt/blob/1b69cc7e84799977a87b553a714b6c3f08aed504/docs/reference/aicr-composition-model.md)

## Build order and finish line

| Deliverable | Acceptance case |
| --- | --- |
| **1. Ship one read-only comparison through the existing Workshop tooling.** Use the same result for a human with cub and an agent reading structured output. Show the candidate, checked relationships, unreviewed changes and next decision. | Replay the EBS namespace setup. A valid relocation passes its named check. A stale principal fails. A mixed candidate also raises the unrelated privilege change. Preserve an unrelated condition in the policy expression. |
| **2. Put the override decision into the existing promotion preview.** Present keep, adopt now and follow future changes. Show the exact default, local value and affected dependencies. Bind execution to the reviewed preview. | Replay the NGINX receipts above. Detect a promotion that changed after preview. Also flag review of a retained image override when only its dependent CRDs, flags or RBAC change. |
| **3. Qualify a second format and a real post-install operation.** Use one selected AICR profile and one retained bundle plan. Add only the native checks these cases need. | Accept a permitted change. Surface a constrained or opaque embedded change. Run one authorised job against an isolated target, interrupt or retry it safely, and retain the resolution and attempt evidence. State any hardware requirement that still blocks execution. |
| **4. Demonstrate the original image-patch use case.** Choose one genuinely compatible digest update. Keep the same installer, update the variant, then exercise the next base and one real delivery actor. | Record old/new executable digests, immutable installer identity, dependencies checked, variant disposition and target outcome. Pair it with an incompatible update to show what the operator has to change. Claim enforcement only once the actor demonstrably withholds a failing candidate. |

**Decision for the reviewers.** Adopt the existing base, variant, release, plan and receipt model with the explicit override choices demonstrated here. Implement the first comparison before broadening Catalog coverage. The NGINX trial closes the replica-ownership question for this path. The image-only patch, native AICR constraint and post-install retry are concrete implementation acceptance cases still to earn. A new mandatory manifest, universal allowed-field list or additional packaging layer would add work without answering any of them.
