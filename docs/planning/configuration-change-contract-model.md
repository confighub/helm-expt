# A contract for changing flattened configuration

**Draft for independent review · unofficial/experimental**

When can an operator change a retained configuration without rebuilding its installer? Consider updating a Deployment image. Comparing two revisions can establish exactly which field changed. A different image can also migrate a database on startup. Permission to edit that field, compatibility with the database and successful execution are three different claims. This proposal gives each a decision and an evidence boundary. The Workshop has the underlying configuration and lifecycle records. The evaluator described here is proposed.

## Motives and intended outcomes

The immediate motivation is to separate **building an installable package** from **maintaining the configuration of an installed system**. A compatible application image update should be able to become a reviewed variant revision without requiring a new installer build. Publishers can still refresh package defaults for new installations. The proposal makes that a separate decision from updating an existing deployment; it does not assume every image update is compatible.

Five needs motivate the contract:

1. **Keep the common model usable across formats.** People and agents should make the same source, configuration, lifecycle and delivery decisions for Helm, native installers and AICR, while retaining each format's real requirements.
2. **Keep the variable surface small and explicit.** A package can harden most choices at build time and expose a constrained input schema for the remaining installation choices. Later operator customisation has its own declared ownership and limits. The motivating “99/1” split describes that aim, not a measured percentage or permission to override source-owned fields.
3. **Preserve the whole bundle's behaviour.** Objects, lifecycle plans, prerequisites, ordering and post-deploy Jobs must remain accounted for. Running an unchanged authorised plan is different from editing it or changing the installation design.
4. **Make approval depend on confidence.** A useful assessment distinguishes safe-to-deploy evidence, disruption risks, data-safe recovery and evidence that recovery can actually run. Moving an approved release is only one part of that work. One successful target is not proof for an entire fleet.
5. **Reduce repeated work without hiding decisions.** Compute which claims changed, reuse only evidence whose dependencies remain valid, and bring a person the consequential choices. The same records should support deterministic tools and an AI-assisted workflow.

Success means a reviewer can answer: **what stays fixed, what may change, who may change it, what must be rebuilt or re-resolved, and what evidence is still missing?** This proposal does not itself supply an automatic updater, a universal compatibility oracle, a new deployment controller or a guarantee of safe rollback.

## Design constraint: no new format

This is a specification for comparison and decision rules over existing records. It must not become another package format, configuration language, policy DSL, wrapper manifest, CRD or mandatory file that every producer has to emit. “Contract” means the applicable constraints and obligations assembled for one assessment, not a new serialized artifact. The notation below is for reasoning and independent review.

Read native package inputs and schemas, AICR recipes and constraints, Kubernetes objects, existing ConfigHub policy and approval records, lifecycle resolutions and receipts in their current forms. A format-specific reader may extract only the facts a check needs. It must preserve their identity and meaning, not translate an entire ecosystem into a universal intermediate format. Continue using existing packages, OCI roles and delivery paths unchanged.

If a required fact is absent, record that gap. Prefer the existing format's validation or extension mechanism where it can express the requirement. Any necessary addition belongs with its owning record and requires a separate, narrowly scoped proposal; it is not a reason to introduce a catch-all schema. An implementation should begin with checks over existing records, not a migration of those records.

## Start with the existing records

The Workshop follows two connected sequences.

```text
source and intent → exact base → derived variant → promoted release
requirements → route intent → destination resolution → execution → receipt
```

Source and intent record the inputs and installation choices. Flattening produces exact Kubernetes objects. A literal OCI bundle carries those objects **and the plan**, when lifecycle work is required. A plan can describe a post-install Job, a post-deploy lifecycle action, ordering or an external prerequisite. A post-deploy edit to managed desired objects creates a new variant revision for review and release. Its steps are written intent until a named actor performs them. A derived variant can change a requirement. Resolution binds the resulting steps to an exact variant, destination and delivery runtime. The proposed promotion gate assesses approval to release the reviewed downstream revision. An execution receipt identifies what subsequently ran and what was observed. [Configuration processing model](../user/model-and-vocabulary.md) · [Model reference](../user/model-reference.md)

| Identity | What a comparison tells the reviewer |
| --- | --- |
| Package version | Which named installer version was selected. |
| Source archive digest and input lock | Which upstream source bytes and dependency identities were selected. |
| Installer OCI manifest digest | Which built installer artifact supplied its presets and inputs. Builds with the same version and source can produce different installer bytes. |
| Literal bundle manifest digest | Which objects and plan were packaged. Editing the packaged plan changes this digest even with identical objects. |
| Configuration revision and configuration digest | Which revision was selected and which objects, inventory or file its declared digest role identifies. Different histories can produce equal objects. |
| ConfigHub data hash | Which retained Unit revision is identified. A comparison across the full object set needs its own evidence. |
| Release identity and release OCI digest | Which approved revision was published for delivery and which immutable artifact the consumer should use. |
| Execution receipt identity | Which attempt, actor, target, release, step, inputs and observed outcome the evidence concerns. Two invocations can consume the same artifact. |

Keep the identities separately where bytes or roles differ. Link them through records of production or comparison. A new variant revision can be delivered from an existing installer. Repeating an authorised step from an unchanged plan can produce a new receipt without changing any package bytes.

## Consistency with existing records

Source comparison as of 12 December 2026, against `origin/main` at `4962238a781ac239481eda3e1d2d095bce09ddad`. The right-hand column describes the proposed extension. Where a narrative and a recorded outcome differ, read the generated record and its receipt first, following the [repository authority order](../../knowledge/SCHEMA.md).

| Current Workshop or Catalog record | How the proposal uses it |
| --- | --- |
| Install fixes developer intent. A preset names a reviewed choice in a package. After upload its objects become a base. Customise records operator intent in a derived variant. [Model vocabulary](../user/model-and-vocabulary.md) | Bind fixed decisions to source and base, and bound operator edits to the variant. A change that requires a different render returns to source. |
| OCI has source, literal and release roles. A literal bundle carries its plan. Uploading it alone creates no installer record. A package install writes a hidden installer Unit. Non-Kubernetes plan documents and the installer Unit stay out of the release delivered to the cluster. [OCI and releases](../user/model-and-vocabulary.md) · [Certified bundle specification](../reference/certified-bundle-spec.md) | Compare the complete literal bundle. Resolve the Job, ordering and actor for this destination. Collect execution evidence separately from the release manifest. |
| Server-side `cub variant promote` carries reviewed changes from upstream to downstream Spaces. Release approval, publication and observation are separate decisions. [Variant promotion model](../reference/variant-promotion-model.md) | “Promotion gate” below means approval for release. A successful variant promotion supplies no runtime proof. |
| `spec.configuration.digestRole` is `canonical-object-set`, `inventory-file` or `literal-yaml-file`; the base-revision digest has its own role. The OCI manifest and ConfigHub Unit data hash identify other subjects. [Base record schema](../../schemas/base-variant-record.schema.json) · [Digest roles and ownership](../user/model-reference.md) | Compare like roles or name the evidence that binds them. |
| Resolution decisions are `ready`, `blocked`, `not-required` or `partial`. Evidence states are `planned`, `partly-observed` or `observed`. Catalog model support has its own criteria. [Resolution schema](../../schemas/lifecycle-route-resolution.schema.json) · [Model support report](../../data/model-completeness/summary.md) | Proposed gates and obligation outcomes apply only to a named change. None translates automatically into a resolution state or Catalog support. |
| The direct kube-prometheus-stack resolution marks steps `automatic: true` and cites execution by the installer lifecycle runner on a fresh install. [Resolution](../../data/lifecycle-route-resolutions/kube-prometheus-stack-85-3-3-no-crds-direct.yaml) · [Execution receipt](../../runs/kps-lifecycle-route-proof/no-crds-receipt.yaml) | Use that evidence for product execution on that path. Automation grants no permission to execute a candidate or infer upgrade success. |
| AICR staging Flux records a locally built structure alongside blocked delivery and partly observed evidence. [Destination resolution](../../data/lifecycle-route-resolutions/aicr-eks-h100-training-kubeflow-v0-20-0-staging-flux.yaml) | A named mechanism alone cannot establish execution on the selected target. |
| In AICR vocabulary a constraint is a machine-checkable precondition due before deployment. [AICR terms](../user/model-reference.md) | The proposed assessment includes those native preconditions alongside actor authority, phase-scoped invariants and postconditions, without replacing their format. |

## The same contract across formats

The target domain is Kubernetes configuration, including application and GPU stacks, and the external systems their declared lifecycle work affects. It is not a general compatibility specification for every software package. Source formats, packaging formats and delivery transports are separate axes: OCI can carry an input needing processing, literal configuration, or a ConfigHub release.

The contract concerns source intent, exact configuration and lifecycle effects. Helm is one producer. After each source boundary, retain its source-and-intent record, exact objects where available, lifecycle requirements and portable plan, ownership, and flattening decision. Its processor may render, build, compose, generate or perform a recorded no-op. Missing target facts can defer processing; unsupported behaviour can refuse flattening. An opaque source does not acquire an exact-object proof by being packaged in OCI.

Only record identities that exist on the selected path. Literal YAML needs no fictitious chart, installer artifact or rendering step. Native installer packages need no Helm ancestor. Source OCI, literal configuration OCI and release OCI retain their distinct roles. [Shared processing stages](../../skills/config-workshop/references/processing-model.md)

| Source | Source boundary and permitted later changes |
| --- | --- |
| Helm | Chart, values and render context produce exact objects. Rendering choices return to the recipe; exposed retained fields can change in a variant. |
| Native installer | Package, preset, installation inputs and target facts produce exact objects. Selecting another existing preset or input may produce a new base with the same package. Different packaged behaviour requires a suitable existing or newly built package. Later variant edits do not secretly rerun the installer. |
| AICR | Criteria, recipe/profile, components and their order govern composition. Profile-owned changes return to source; only fields left open by ownership can become operator changes. |
| Timoni | Module and values govern the build. Target queries, ordered actions and checks retain their requirements; exposed retained fields can vary afterwards. |
| Kubara | Platform components and generator inputs govern generated configuration. Topology or component changes return to the platform source. |
| Sveltos | Reading literal Sveltos objects is a no-op. Their nested chart or OCI references have separate processing and ownership boundaries. |
| Other source OCI | Identify the contained source and its processor, inputs and lifecycle requirements before evaluating output. This is intended model coverage; the current model reference records a Catalog coverage gap for non-installer source OCI. |
| Literal YAML or configuration OCI | Read the exact files/artifact, inventory and declared prerequisites. Vary retained objects within ownership and policy without inventing a source renderer. |

Flattening an AICR, Argo CD or Sveltos wrapper does not flatten its referenced charts. Resolve each nested boundary and its lifecycle work before claiming whole-stack compatibility. A new destination can invalidate resolution even with unchanged object bytes. These rules describe the proposed contract's coverage, not equal implementation or live proof across formats. [Source-specific model](../user/model-reference.md) · [AICR ownership](../reference/aicr-composition-model.md)

## Requirements for applying the contract

These are requirements on a future implementation and its evidence inputs, not a claim that every current entry supplies them.

| Requirement | What must be available or explicitly missing |
| --- | --- |
| R1. Exact identity and provenance | Identify the selected source, actual package/bundle artifacts, relevant processor version, inputs and configuration revision. Apply the declared trust policy; a version tag alone is insufficient. |
| R2. Honest processing boundary | Supply exact objects or state why materialisation is deferred/refused. Preserve nested sources and target-dependent work; never infer that the whole stack is flattened from its wrapper. |
| R3. Constrained inputs and ownership | Retain native input schemas, constraints and profile ownership. Name which choices belong to installation and which retained fields an operator may change. A candidate cannot widen its own permission. |
| R4. Complete lifecycle accounting | Identify required actors, order, prerequisites, external effects, retries and failure handling, or record the gap. Include post-install and post-deploy work. A written plan is not an execution receipt. |
| R5. Target and fleet scope | Bind checks to the actual destination, runtime, permissions and relevant facts. GPU/model stacks may require accelerator, driver, model, network, storage or credential facts. Reuse across targets needs evidence of the relevant equivalence, not a shared label. |
| R6. Separate decisions and outcomes | Report structural compatibility, required work, authority and gate evidence separately. Keep missing, contradicted, pending and observed evidence distinguishable without replacing existing Catalog statuses. |
| R7. Explicit recovery claims | State whether data preservation, rollback prerequisites and the reversal itself are checked, tested, blocked or unknown. Record partial side effects and failed attempts; recovery cannot erase a prior invariant violation. |
| R8. Reproducible review | Bind each result to its subjects, policy, verifier and evidence dependencies. Return inspectable reasons, invalidate stale evidence and allow another reviewer or tool to reproduce the scoped decision. |

## The formal view and the transition

Let `B` be the reviewed base with its source record, `V₀` the accepted variant revision and `V₁` the proposed successor. At first derivation `V₀` can be the base. Let `P₀,P₁` denote their plans, including referenced executable identities, and `T` the destination facts and delivery runtime used for this decision. The baseline constraints `C` are read from the existing source, ownership and policy records that govern this base. Resolve their authority, scope and revision independently of the candidate, using existing access/approval records and signatures where the applicable trust policy requires them. A candidate that changes both its permissions and its workload has presented two proposals. Any widening of authority needs its own authorised policy decision before candidate evaluation. This requires no new signed contract artifact.

Write the computed view as `C = (F, M, A, I, E, W)`, with links to those existing records. These symbols do not define file fields or a wire protocol. Each element answers a question a reviewer can check.

1. **Fixed installation decisions (F).** Name the recipe choices and their observable consequences, such as component membership, CRD schemas, identity and privilege boundaries. For a source-owned change, name the source record that must be revised.
2. **Mutable surfaces (M).** Identify the object by group, kind, namespace and name. Within it, identify the field, operation, allowed values or relation to its previous value. Address list entries by declared keys. Ambiguous matches, additions, deletions and renames need explicit handling.
3. **Ownership (A).** Name who may propose, approve and perform an action, in which phase, on which resource. A release controller, autoscaler and rotation Job can all have different rights.
4. **Conditions (I).** Define what must hold before an action, throughout specified phases, and after completion. Include permitted transient states, time bounds and the observation that ends each phase.
5. **Effects (E).** Declare each step's executable and inputs, reads and writes, including external accounts, credentials, databases and resources owned by another controller. Define ordering, retries after partial completion, and what stops execution.
6. **Evidence (W).** For each claim, name the accepted checker or witness, trusted issuer, subjects, relevant environment, freshness and gate that consumes it. Require observations of live work at the phase where the claim becomes testable.

For an image update, the assessment reads the following facts from their existing homes. This table is a worked review, not an authoring format.

| Question | Existing information to inspect |
| --- | --- |
| Which bytes changed? | The old and new Kubernetes Deployment, object comparison and image digests. |
| Is changing that field permitted? | Source/profile ownership, the retained variant's protected fields and applicable ConfigHub policy/approval records. |
| What must remain fixed? | The installation choices and their observed consequences, such as selectors, service account, privileges and any protected database schema. |
| What work accompanies rollout? | Existing lifecycle requirements, resolved actors, ordering, prerequisites, retry and failure rules. |
| What supports approval? | Admissible image-effect evidence and a mixed-version upgrade test for the exact candidate and relevant schema. If absent, the claim remains unknown. |
| What proves the attempt's result? | Target rollout, schema and application observations, with partial failures and recovery recorded separately. |

A digest identifies code; it does not establish that code's effects. Assess the issuer, checks, coverage and enforcement behind each claim. An independently verified database role that cannot alter schema supports a narrower claim than a successful health probe. Either may still leave other effects unknown. Native schemas keep their validation role; this comparison does not replace them.

## What the decision means

The syntactic footprint `Δ` is the canonical difference in object identities, fields, plans, references and inputs. Preserve meaningful list order, defaulting context and field presence. An unsupported normalisation makes the comparison unknown. The effect of executing new code can exceed every path in `Δ`. A changed image digest reopens the runtime and compatibility claims that depend on its contents.

For a computable structural invariant, let `X` contain those desired records and let `π_F(X)` select the fixed installation decisions named by the trusted contract. Define:

```text
fixedPreserved(X₀, X₁, C) := canonical(π_F(X₀)) = canonical(π_F(X₁))
permittedEdit(X₀, X₁, C) := every operation in Δ is allowed by M
structurallyWithinContract := fixedPreserved AND permittedEdit
```

Fields outside the declared mutation surface must remain unchanged. Unknown selectors or unsupported comparisons make this result unknown. A fingerprint of the fixed projection, bound to the contract and canonicaliser versions, can cache that structural comparison; it is not a replacement for any existing artifact digest. Executing an unchanged plan need not change this desired-record fingerprint, even though live or external state changes. Those effects must still satisfy the following transition conditions. Structural acceptance alone never grants execution permission or proves image compatibility.

Let `s` include the stipulated configuration, live and external state. An invariant is preserved when every allowed transition from a state satisfying it keeps it true at every point in its declared scope. A postcondition is required at successful completion. For a rolling upgrade, old and new workers may coexist during rollout while convergence on the new digest is required by the deadline. A final snapshot alone cannot establish continuous availability. The initial condition also needs evidence. A transition observed from an already broken starting state cannot demonstrate preservation.

Apply this rule to the **composition** of steps and other permitted writers. An update that preserves a replica floor in isolation may violate it during another controller's rollout. Identify overlapping reads, writes and shared constraints such as capacity. Supply evidence for allowed interleavings, or enforce an order or exclusive ownership that rules them out. Include failure, retry and partial external effects. Assertions about arbitrary container programs, unseen writers or unbounded future states can exceed what a checker can decide. Limit acceptance to the declared scope, assumptions and evidence.

Assign each obligation a predicate, phase, due gate, subjects and witness. Before its due gate, a future observation is **pending**. An observed violation of an active invariant triggers the failure rule immediately. At its due gate the predicate is **supported**, **contradicted** or **unknown**. Evaluate three different claims:

| Gate | What must be established now |
| --- | --- |
| Promotion | Required pre-evidence is supported. The resolved plan has authorised actors, a monitoring and recovery strategy, and a verified means to obtain each later witness, including on failure. Rollout and postconditions remain pending. |
| Execution start or resume | Check live preconditions, authority, ownership and current external state for this attempt. Establish that monitoring is active before the guarded transition. A retry must account for writes the previous attempt may have completed. |
| Successful completion | Obtain actual evidence for required steps, phase-scoped invariants and postconditions on this attempt. A gap in the required trace leaves that claim unknown. An observed violation contradicts it even if service recovers. |

A timeout can stop further writes. If availability already fell below the floor, record the outage. Before abort, compensation or retry, evaluate that transition's own preconditions, remaining invariants and effects from the observed partial state. If the outcome of an external write is unknown, reconcile it or withhold replay. Record recovery as a separate outcome. A prescribed strategy supports readiness for execution. A trace supports a claim about the observed attempt within its coverage. Neither establishes availability on a future run.

The procedure is deterministic for frozen input records, policy, verifier versions and decision time. It evaluates gates without running the plan.

```text
evaluate(gate, records, asOf):
  authenticate baseline, policy, authorities and candidate subjects
  compare source choices, canonical objects, plans, inputs and target facts
  classify work and list gate obligations under the trusted baseline
  mark future observations pending and carry earlier due obligations forward
  for each due obligation in stable identifier order:
    check authority, scope, conditions, effects and evidence as applicable
    record contradicted, unknown, or supported, with reason and record IDs
  refuse if any due obligation or active invariant is contradicted
  otherwise withhold the gate if any due obligation is unknown
  otherwise accept only the named gate and its scoped claims
  return disposition, required work, evidence used and outstanding obligations
```

Failed authentication refuses use of that authority. Missing input, unsupported checks, uncovered effects or stale evidence produce unknown for the affected obligation. Keep the reason when withholding permission. Approval by itself cannot establish a technical postcondition.

Classify work with independent predicates. Several actions can apply to one transition.

| Predicate | Required action when true |
| --- | --- |
| Selected source or installation choice differs from the base | Regenerate or select the corresponding base and bind it to the source record. |
| Required inputs, preset or installer behaviour cannot be supplied by the selected installer | Select an existing suitable package or build a new installer if none supplies them. |
| Packaged object or plan bytes change | Identify the resulting literal bundle by its new digest when packaged. |
| An authorised edit changes retained objects | Record the new configuration revision and review its release for delivery. |
| Variant, destination facts, runtime or plan invalidate a resolution dependency | Resolve the affected steps again. |
| Proposed action exceeds current authority or changes the governing policy | Withhold approval under the baseline. Obtain separately scoped policy authority for a policy change, then reevaluate. |
| An actor executes or retries a step | Record an attempt-specific receipt, including partial or failed outcomes. |

## Reusing evidence

Index each result by claim, evidence kind and the **finite dependencies of that claim**. For a structural comparison, bind the old and new object and plan digests, canonicaliser and comparison rules. For upgrade compatibility, add old and new image digests, initial schema and data class, configuration, relevant API or platform versions and the test procedure. For destination resolution, bind the variant, plan, target identity and relevant fact snapshot, runtime, actor permissions and external prerequisite versions. Include the policy identity, issuer trust state, validity interval and decision time when assessing admissibility.

A changed dependency, revoked attestation, expired observation or missing dependency list prevents reuse for that claim. A finite test supports the specific paths and inputs exercised. A past execution receipt remains a record of its attempt. A new attempt needs its own outcome. Recheck volatile preconditions at execution and bind them to the action, for example with a resource-version precondition. An unenforced gap between a check and a write leaves a race.

## Cases for review

| Case | Expected classification and evidence |
| --- | --- |
| Compatible application image | The allowed field carries a new digest. A signed effects review and mixed-version test for this digest pair and schema support promotion within their scope. Create the variant revision and release. Record the actual rollout and application probe afterwards. |
| Native installer, different installation input | An existing package accepts the new input and produces a different exact base. Record the input, output and new base without inventing a package rebuild. A later permitted operator edit creates a variant revision without rerunning that processor. Neither operation supplies target-success evidence. |
| AICR profile or target change | A different accelerator/platform criterion or profile changes source intent and requires recomposition. A mismatch between the selected recipe's requirements and observed hardware blocks destination readiness. A selected profile's owned fields cannot be bypassed through a variant. Apply that ownership only where the source actually declares it; the retained EKS H100 example is unprofiled. Nested generation/order evidence is not workload or reconciliation proof. |
| Post-deploy credential rotation | An unchanged plan allows a particular Job to rotate one external credential. Check authority, old credential version and consumer readiness. A retry must recognise a completed external write before attempting another rotation. Record the credential version and successful consumer cutover without storing secret material. The installer version can stay fixed. |
| The rotation plan changes | The Job now revokes the old credential before consumers acknowledge cutover. The object inventory can remain identical. Compare the plan, require a new bundle digest if packaged, and withhold promotion under the old overlap condition. Review the plan and resolution anew. |
| Database migration hidden in an image update | The object diff contains one allowed field. If the new entry point alters a protected schema, the transition violates the contract. With only a pinned image and no effect evidence, compatibility is unknown. A migration needs its own authority, mixed-version handling and evidence for recovery. |
| Concurrent scaling | A Job and an autoscaler each read spare capacity and scale two workloads up. Individually each fits. Together they exceed capacity. Bind both to a common quota or serialise reservations and recheck, then reassess the rollout. Separate successful tests do not settle the joint claim. |
| Move to another target | Identical objects and plan reach a cluster without the required CRD or actor permission. Resolve again for this destination. A known missing prerequisite blocks execution. Missing observations leave readiness unknown. |
| ACK EKS controller upgrade | Pending PR #2386 proposes chart 1.16.3 → 1.29.0. Both presets still render 20 objects. The candidate adds CRD fields, grants Kubernetes RBAC get/list on IAM workload identity provider and template resources and their status subresources, and flips the controller's cross-namespace default from true to false. Review the schema, privileges and existing cross-namespace references. Static rendering establishes differences. Runtime upgrade compatibility needs a scoped upgrade observation. [Pending package update](https://github.com/confighub/helm-expt/pull/2386) |

## Open decisions and independent review

Which effect claims require an enforced restriction, which admit a trusted attestation, and which require a representative upgrade? Who can delegate policy authority across derived variants, and how does revocation affect already approved releases? Which external facts can be captured or locked at execution? Decide those questions per claim before treating the proposal as implementable.

**Review prompt.** Check each asserted current behaviour against its cited specification, schema or receipt. Report discrepancies by source and scope using the repository authority order. Independently assess the proposed contract against both Workshop sequences above. Construct the smallest candidate that passes a written rule while violating its intended property. Include a candidate widening its own allowlist, an image with an external side effect, two individually permitted operations that interfere, a native installer input change that needs no package rebuild, and an AICR profile-owned change that cannot be passed off as a variant edit. For each, identify the gate, required evidence, assumption that fails, and smallest correction. Separate claims proven by structural comparison, claims supported by bounded tests or observations, and assumptions still unresolved. State which changes require a new installer, bundle, revision, resolution, approval or receipt and give one case where the model should answer unknown. Identify any rule that would reject a legitimate operator customisation. Reject any implementation interpretation that requires a new metaformat, mandatory wrapper or universal replacement schema; show how each required fact comes from an existing record or an explicitly identified gap.
