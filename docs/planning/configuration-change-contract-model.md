# A contract for changing flattened configuration

**Revised after two independent reviews · 12 December 2026 · unofficial/experimental**

**An operator can already change a variant without rebuilding its installer.** The release, not the installer, delivers that new revision. This proposal adds a way to assess which changes preserve installation decisions, which need source work, and what evidence supports approval and execution. It also follows an override through the next base update, so a temporary fix need not become an unnoticed permanent pin.

Permission to change an image, compatibility with the retained configuration and successful rollout are three separate claims. The Workshop has records that support parts of this assessment. Most entries do **not** yet have machine-readable field permissions, and no general evaluator or execution gate is implemented by this document. Missing information must yield a useful, scoped assessment rather than an invented permission or a blanket ban on existing customisation.

## Motives and intended outcomes

The immediate motivation is to separate **building an installable package** from **maintaining the configuration of an installed system**. A compatible application image update should be able to become a reviewed variant revision without requiring a new installer build. Publishers can still refresh package defaults for new installations. The proposal makes that a separate decision from updating an existing deployment; it does not assume every image update is compatible.

Five needs motivate the contract:

1. **Keep the common model usable across formats.** People and agents should make the same source, configuration, lifecycle and delivery decisions for Helm, native installers and AICR, while retaining each format's real requirements.
2. **Keep the variable surface small and explicit.** A package can harden most choices at build time and expose a constrained input schema for the remaining installation choices. Later operator customisation has its own declared ownership and limits. The motivating “99/1” shorthand means harden most settings at build time and expose few constrained installation inputs; it is an aspiration, not a measured percentage or permission to override source-owned fields.
3. **Preserve the whole bundle's behaviour.** Objects, lifecycle plans, prerequisites, ordering and post-deploy Jobs must remain accounted for. Running an unchanged authorised plan is different from editing it or changing the installation design.
4. **Make approval depend on confidence.** A useful assessment distinguishes safe-to-deploy evidence, disruption risks, data-safe recovery and evidence that recovery can actually run. Moving an approved release is only one part of that work. One successful target is not proof for an entire fleet.
5. **Reduce repeated work without hiding decisions.** Compute which claims changed, reuse only evidence whose dependencies remain valid, and bring a person the consequential choices. The same records should support deterministic tools and an AI-assisted workflow.

Success means a reviewer can answer: **what stays fixed, what may change, who may change it, what must be rebuilt or re-resolved, and what evidence is still missing?** This proposal does not itself supply an automatic updater, a universal compatibility oracle, a new deployment controller or a guarantee of safe rollback.

## Use the existing formats

This is a specification for comparison and decision rules over existing records. It must not become another package format, configuration language, policy DSL, wrapper manifest, CRD or mandatory file that every producer has to emit. “Contract” means the applicable constraints and obligations assembled for one assessment, not a new serialized artifact. The notation below is for reasoning and independent review.

Read native package inputs and schemas, AICR recipes and constraints, Kubernetes objects, existing ConfigHub policy and approval records, lifecycle resolutions and receipts in their current forms. A format-specific reader may extract only the facts a check needs. It must preserve their identity and meaning, not translate an entire ecosystem into a universal intermediate format. Continue using existing packages, OCI roles and delivery paths unchanged.

If a required fact is absent, record that gap. Prefer the existing format's validation or extension mechanism where it can express the requirement. Any necessary addition belongs with its owning record and requires a separate, narrowly scoped proposal; it is not a reason to introduce a catch-all schema. An implementation should begin with checks over existing records, not a migration of those records. An assessment needs a retained result for reproducibility; use an existing receipt/report family where possible. Any missing output fields need a small separate design. This is a ban on a new required input format or universal model schema, not a claim that recording an assessment creates no output.

## Start with the existing records

The Workshop follows two connected sequences.

```text
source and intent → exact base → derived variant → promoted release
requirements → route intent → destination resolution → execution → receipt
```

Source and intent record the inputs and installation choices. Flattening produces exact Kubernetes objects. A literal OCI bundle carries those objects **and the plan**, when lifecycle work is required. A plan can describe a post-install Job, a post-deploy lifecycle action, ordering or an external prerequisite. A post-deploy edit to managed desired objects creates a new variant revision for review and release. Its steps are written intent until a named actor performs them. A derived variant can change a requirement. Resolution binds the resulting steps to an exact variant, destination and delivery runtime. The proposed release-approval gate assesses approval to release the reviewed downstream revision. An execution receipt identifies what subsequently ran and what was observed. [Configuration processing model](../user/model-and-vocabulary.md) · [Model reference](../user/model-reference.md)

| Identity | What a comparison tells the reviewer |
| --- | --- |
| Package version | Which named installer version was selected. |
| Source archive digest and input lock | Which upstream source bytes and dependency identities were selected. |
| Installer OCI manifest digest | Which built installer artifact supplied its presets and inputs. Builds with the same version and source can produce different installer bytes. |
| Literal bundle manifest digest | Which objects and plan were packaged. Editing the packaged plan changes this digest even with identical objects. |
| Installer record and object metadata | The record identifies the package, preset and answers used to produce the base, not the current contents of every variant. Chart labels may retain source provenance; application-version labels can become stale after an override. Inspect their meaning and selector use before changing them. |
| Configuration revision and configuration digest | Which revision was selected and which objects, inventory or file its declared digest role identifies. Different histories can produce equal objects. |
| ConfigHub data hash | Which retained Unit revision is identified. A comparison across the full object set needs its own evidence. |
| Release identity and release OCI digest | Which approved revision was published for delivery and which immutable artifact the consumer should use. |
| Execution receipt identity | Which attempt, actor, target, release, step, inputs and observed outcome the evidence concerns. Two invocations can consume the same artifact. |

Keep the identities separately where bytes or roles differ. Link them through records of production or comparison. A new variant revision can be delivered in a new release without rebuilding the installer. Repeating an authorised step from an unchanged plan can produce a new receipt without changing any package bytes.

## Consistency with existing records

Source comparison as of 12 December 2026, against `origin/main` at `4962238a781ac239481eda3e1d2d095bce09ddad`. The right-hand column describes the proposed extension. Where a narrative and a recorded outcome differ, read the generated record and its receipt first, following the [repository authority order](../../knowledge/SCHEMA.md).

| Current Workshop or Catalog record | How the proposal uses it |
| --- | --- |
| Install fixes developer intent. A preset names a reviewed choice in a package. After upload its objects become a base. Customise records operator intent in a derived variant. [Model vocabulary](../user/model-and-vocabulary.md) | Bind fixed decisions to source and base, and bound operator edits to the variant. A change that requires a different render returns to source. |
| OCI has source, literal and release roles. A literal bundle carries its plan. Uploading it alone creates no installer record. A package install writes a hidden installer Unit. The hidden installer Unit is excluded from a release. Uploaded non-Kubernetes plan documents currently need explicit removal during delivery preparation; the entry commands describe that step. [OCI and releases](../user/model-and-vocabulary.md) · [Certified bundle specification](../reference/certified-bundle-spec.md) | Compare the complete literal bundle and verify the actual delivery set excludes installer metadata and non-deliverable plan documents. Retain the plan identity in the bundle/base record after removing its Units. Resolve its actor and collect execution evidence separately. |
| Server-side `cub variant promote` carries reviewed changes from upstream to downstream Spaces. Release approval, publication and observation are separate decisions. [Variant promotion model](../reference/variant-promotion-model.md) | Keep base-to-variant merging separate from release approval and rollout. A successful variant promotion supplies no runtime proof; its retained local edits must be reassessed against the new base. |
| `spec.configuration.digestRole` is `canonical-object-set`, `inventory-file` or `literal-yaml-file`; the base-revision digest has its own role. The OCI manifest and ConfigHub Unit data hash identify other subjects. [Base record schema](../../schemas/base-variant-record.schema.json) · [Digest roles and ownership](../user/model-reference.md) | Compare like roles or name the evidence that binds them. |
| Resolution decisions are `ready`, `blocked`, `not-required` or `partial`. Evidence states are `planned`, `partly-observed` or `observed`. Catalog model support has its own criteria. [Resolution schema](../../schemas/lifecycle-route-resolution.schema.json) · [Model support report](../../data/model-completeness/summary.md) | Proposed gates and obligation outcomes apply only to a named change. None translates automatically into a resolution state or Catalog support. |
| The KPS direct **resolution record** marks seven routes `automatic: true`. Its receipt names `scripts/run-kps-lifecycle-route-proof.mjs`, one fresh local kind install, no upgrade, and no autonomous ConfigHub route selection. [Resolution](../../data/lifecycle-route-resolutions/kube-prometheus-stack-85-3-3-no-crds-direct.yaml) · [Receipt](../../runs/kps-lifecycle-route-proof/no-crds-receipt.yaml) | This is observed execution by a repository script on one path, not general product automation. The higher-priority base record still says `unsafe-to-flatten` and portable intent is not automatic. Keep that tension explicit. |
| Portable BundleRoute intent has its own `executedBy.automatic` flag: some apply-ordering routes permit automatic execution after resolution; recorded-plan steps require false. Runtime proof needs `proven` and `provenBy`. [Route schema](../../schemas/bundle-route.schema.json) · [Doctrine](../../tests/doctrine.md) | Distinguish portable permission, a destination resolution, observed script execution and autonomous product selection. The narrative “no plan step is automatic” is too broad across record types; neither that prose nor the KPS flag overrides the scoped receipt. |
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

## What the existing ownership records can establish

At the audited commit, the [base-record summary](../../data/base-variant-records/summary.md) lists 530 records: 527 have partly declared ownership and three declared ownership. The 527 describe variant ownership in prose, not executable field permissions. The three AICR records refer to native source-value assessments, not a general mapping to rendered object paths. A complete field-permission gate cannot be inferred from these records. Three records are resolved for recorded targets; this is not the count of resolution files, nor proof of every route. No portable Catalog BundleRoute runtime at this snapshot has `proven: true`.

Preserve all four existing ownership classes. Source-controlled decisions constrain an operator edit; variant-controlled fields can carry authorised local intent; destination-supplied values require an identified target and supplier; delivery-protected fields require the selected delivery mechanism to preserve them. The latter two are obligations, not ordinary editable fields. ConfigHub field protection preserves a choice through upstream promotion; it is **not** permission to make that choice.

The first open design decision is where a reviewed allowed-change policy belongs and who maintains it. Candidate sources are richer ownership in the existing base record, policy over named functions, or a package's declared input-to-field mappings. None is selected here. Native inputs describe installation choices, not automatic operator permission. Source-value paths need a validated mapping or native re-evaluation before they constrain output paths. An unknown mapping stays unknown.

Start with advisory assessments that report exact differences, known restrictions, invalidated evidence and missing decisions. Existing workflows remain available under their existing authority. Enforce only a specifically adopted gate whose required scope has adequate records and an accountable owner. Incomplete ownership must neither grant permission nor turn every Catalog entry into a new refusal.

## The formal view and the transition

Let `B₀,B₁` be the old and proposed bases with their source records, `V₀,V₁` the accepted and proposed variants, and `P₀,P₁` their plans. For an operator-only edit `B₁=B₀`. Let `T` identify the destination facts and delivery runtime. Define `Xᵢ` as the versioned desired records under comparison: source choices, installation inputs, base and variant objects, plan and executable references, and their provenance links. `X` does not contain every live fact or effect; those belong to the state and evidence described below.

Resolve governing policy from trusted baseline records, independently of the candidate, using the applicable access, approval and artifact trust rules. Never read permission solely from the candidate that requests it. A simultaneous policy widening is a separate authorised proposal, assessed before the workload candidate. No new signed contract artifact is required.

Use `C=(F,M,A,I,E,W)` as a computed reasoning view, not file fields or a wire protocol.

- **Fixed decisions (F)** are named derived properties of `X`, such as selected components, source ownership, effective policy scope, CRD schemas or privilege boundaries. `π_F(X)` computes those properties with supported, versioned readers. It is not simply “every field outside M”. Unknown semantics make the affected property unknown.
- **Permitted changes (M)** describe operations, values and relations in a stated scope. They can constrain a group of fields together, such as all seven references to one component image. Missing declarations mean unknown coverage, not an empty deny-all list. Additions, deletions and renames need assessment too.
- **Authority (A)** identifies who may propose, approve and perform each action, in which phase. It is separate from field ownership and from a controller's technical ability to write.
- **Conditions (I)** identify prerequisites, phase-scoped invariants, permitted transient states, deadlines and completion observations. They include destination values and delivery protection where required.
- **Effects (E)** identify executable inputs, reads, writes, dependencies, ordering, retries and failure handling, including external systems and other writers.
- **Evidence (W)** identifies accepted checks or witnesses, subjects, issuer trust, scope, freshness and the gate where each claim is due.

For a supported comparison, define the structural part as follows.

```text
Δ := semantic difference of X₀ and X₁ under named native readers
fixedPreserved := every defined property in F has the required relation
                  between π_F(X₀) and π_F(X₁)
permittedEdit := every operation in the assessed scope of Δ satisfies M
structurallyWithinContract := fixedPreserved AND permittedEdit
```

These predicates can be supported, contradicted or unknown. Equality is the usual fixed relation for an operator edit. A separately authorised source update can revise a fixed decision; classify that as base work, not as an operator exception. State which parts of `Δ` lie outside the assessed scope. Only an explicitly complete permission policy can reject every undeclared edit. Ordinary labels, new objects or autoscaler writes are not globally forbidden by this proposal.

Canonicalisation must preserve meaning. Use declared keys only for lists whose schema supplies them; preserve sequence semantics for arguments and commands. Ambiguous duplicate keys or unsupported defaulting leave the affected comparison unknown, while a native validator can establish an actual violation. Evaluate security properties against the relevant defaulting and admission context. Embedded Helm values, CEL expressions and nested source references require their native semantics; a changed string is not evidence that its contents preserve ownership. If a reader cannot assess that boundary, report it and withhold only dependent claims.

A policy can remain byte-identical while a label change moves an object outside its selector. Compare effective policy coverage before and after; a weakening needs separate authority. Similarly, reopen obligations on dependent objects even when they have no changed fields: CPU requests affect HPA utilisation, selectors affect PDBs and Services, and ConfigMaps or Secrets affect their consumers. Static references give a bounded dependency set, not proof that every dynamic dependency is known.

A structural fingerprint can cache supported comparisons. It does not replace an OCI digest or establish runtime safety. If an image tag moves while YAML stays identical, `Δ` can be empty and the executable can still change. Evidence about code must bind actual digests and how those bytes are selected at execution, including init containers, Jobs and images referenced through operators, arguments or configuration. Resolving a tag once does not enforce that resolution at deployment. Unknown executable identity withholds digest-specific compatibility claims; it does not erase an otherwise valid object comparison. The bundle spec's 37 tag / 3 digest count is not the current corpus: at the audited commit [Catalog receipts](../../data/certified-bundles/receipts/catalog) contain 325 tag and 21 digest image entries, counting references rather than unique images.

## Follow the next base update too

Assess three related transitions separately: source processing `B₀→B₁`, operator editing with a fixed base, and reconciliation of `B₁` with retained intent from `V₀`. Record provenance for source deltas and local deltas before assessing the combined `V₁`. Comparing only `V₀→V₁` would misclassify authorised source changes as forbidden operator edits.

For every retained override, the proposed assessment asks whether to keep it, adopt the new base's choice, or review a conflict. A temporary override needs an owner and a review condition, such as the next base release, expressed in existing review/policy records where possible. When the base catches up, do not assume byte equality removes override intent or protection. Adopting upstream requires a reviewed change to that intent, a preview of the resulting variant and evidence that future promotion follows the base. This is a required behaviour to qualify, not a claim that an automatic expiry feature exists. The retained promotion report tests one protected replicas field; it does not prove general override removal. [Promotion model and limits](../reference/variant-promotion-model.md)

An installer upgrade reuses installation answers and updates the base. It does not make its hidden record a description of every operator override. A variant may intentionally differ from those answers. Decide whether a proposed change belongs in installation inputs or remains local intent, then test the next base promotion accordingly. Do not silently rewrite the installer record to match every variant or assume all input-written fields are source-owned. An AWS region override, for example, also reopens target and credential checks.

Keep metadata honest. A chart-version label can truthfully identify the source even when a variant changes its image; a displayed application-version label may now mislead. Preserve source provenance, expose the effective executable identity, and update descriptive metadata only where it has no unreviewed selector or policy consequences. The result is not “the new chart version” unless that source was actually processed.

## Conditions, gates and delivery actors

Let `s` include desired, live and relevant external state. Preservation means a supported initial condition remains true throughout every assessed transition and declared phase. A completion postcondition is different: old and new workers may coexist during rollout while convergence is required by a deadline. A final snapshot cannot establish uninterrupted availability. Assess interacting writers, failures, retries and external effects together. Unknown writers or arbitrary code can prevent a universal proof; a bounded observation must name its limits.

Recovery is a separate transition from the observed degraded state. It needs authorised preconditions, the invariants still applicable during recovery and a restoration postcondition. It need not satisfy the already-broken steady-state condition before starting. A successful recovery does not erase the outage or establish data-safe rollback on another attempt.

These proposed checks correspond to the model reference's promotion, delivery and observation phases, but do not rename `cub variant promote`.

| Gate | What must be established now |
| --- | --- |
| Release approval | The adopted policy's required pre-evidence and authority are supported. The plan identifies actors, monitoring, recovery and a credible way to obtain later witnesses. Future observations remain pending. |
| Execution start or resume | The actual writer or an effective barrier checks live prerequisites and authority, starts monitoring and accounts for previous partial writes. A check without enforcement cannot guarantee conditions at the write. |
| Successful completion | Attempt-specific evidence covers required steps, active invariants and postconditions. Missing trace leaves the claim unknown; recovery does not turn a recorded violation into preservation. |

| Delivery path | Who could enforce execution start | Evidence boundary today |
| --- | --- | --- |
| Direct runner | The executing runner can stop between supported stages. | The cited KPS script records one fresh local install, not a general product gate or upgrade proof. |
| Automated Argo CD or Flux | Publication can control availability of a release; the controller initiates writes later. A genuine later barrier must be implemented and verified in that path. | No general start-time enforcement follows from this evaluator. State the check-to-apply race and reassess volatile claims. If policy requires an atomic start check, publication alone is insufficient. |
| Manual or explicitly gated sync | A named operator or supported controller mechanism may hold the start. | Verify the actual configuration, scope, bypass paths and receipt before claiming enforcement. A proposed hook or sync window is not proof. |

Do not smuggle an execution engine into the model. Existing controllers remain delivery actors. A release-approval check is useful on its own, provided its report does not claim protection during subsequent automatic sync.

## Keep evidence and decisions distinct

Use obligation identifiers from native requirements, route IDs and existing check IDs, qualified by subject and record revision. Missing identifiers or checks are a design gap, not an invitation to generate a new universal policy language.

| Assessment result | Decision for a gate requiring that claim | Relationship to existing records |
| --- | --- | --- |
| Supported by admissible evidence | Satisfies that claim only. | May justify a recorded requirement being satisfied; does not make a whole route observed or an entry supported. |
| Observation due later | Pending; cannot satisfy a gate where already due. | Can remain planned; planned is not observed. |
| Missing, stale or unsupported evidence | Withhold the dependent gate; keep advisory findings usable. | May leave a resolution partial or blocked. No automatic status conversion. |
| Known missing, remediable prerequisite | Withhold execution until resolved; identify the action needed. | Blocked readiness, not a failed configuration. |
| Known policy violation, prohibited edit or observed invariant failure | Refuse the action under that policy, or record the failed attempt. | Contradiction is evidence about that claim, not permission to rewrite historical Catalog verdicts. |

The procedure is deterministic only for frozen records, policies, native reader/verifier versions, trust and revocation state, relevant target observations and decision time. It assesses work; it does not execute it.

```text
evaluate(gate, records, trustSnapshot, asOf):
  establish trusted baseline, actors, subjects and the adopted gate scope
  separate source update, local edit and proposed promotion result
  compare objects, plans, inputs, identities and native nested sources
  derive known dependencies, effective policy scope and interacting writers
  classify work; list missing mappings, unknown dependencies and obligations
  carry earlier due obligations forward; mark later observations pending
  check due obligations and joint/interference conditions in stable ID order
  refuse known prohibited actions; record observed invariant failures
  otherwise withhold for unknown evidence or unmet prerequisites due now
  otherwise accept only the named gate and explicitly supported claims
  retain reasons, evidence dependencies, unresolved work and override decisions
```

Failed authority verification refuses reliance on that authority; unavailable verification leaves authority unknown. A person can approve bounded risk only where existing policy permits it. Their approval does not establish a missing technical fact. If an external write's result is uncertain, reconcile it before replay. Timeout, abort and compensation each have their own preconditions and evidence.

## Decide which artifacts need to change

These predicates are independent. Several can apply, and none requires repackaging solely to record an execution.

| Condition | Required work |
| --- | --- |
| Source or installation choice changes | Select or regenerate the corresponding base and retain its source/input record. |
| Selected package cannot supply required behaviour or inputs | Select a suitable existing package, or build a new one. An already supported input change needs no rebuild. |
| Packaged objects or plan bytes change | Give that resulting artifact its new digest, if packaging it. |
| Retained objects or retained plan intent change | Record their revision and reassess affected release and route obligations. Keep plan references after removing non-deliverable Units. |
| Resolution dependencies change | Resolve affected work for the new variant, target, runtime or plan. |
| Policy or authority is widened | Obtain the separate policy decision before assessing the workload under it. |
| An unchanged authorised plan runs again | Recheck attempt-specific prerequisites and record a new receipt. Reuse the package/plan only within its existing authority. |

## Reuse only the evidence that still applies

Index structural results by compared objects/plans, rules and native readers. Index compatibility by executable digests, retained CRDs, RBAC, arguments, configuration, schema/data class, platform and test procedure. Index resolution by variant, plan, destination, runtime, actor permissions and prerequisite facts. Include applicable policy, issuer trust, revocation, validity and decision time.

Changed dependencies or unknown dependency coverage prevent reuse of the affected claim. A finite test supports its exercised paths; an enforced restriction supports only what it actually prevents. A new digest, a signature or a healthy probe alone is no compatibility oracle. Recheck volatile prerequisites where the writer can enforce them. Otherwise name the race. A previous receipt remains valid history of its own attempt, never proof that the next attempt succeeds.

## Cases for independent review

The real update evidence below is pinned to [PR #2386's reviewed commit](https://github.com/confighub/helm-expt/commit/678af8762d0b4c7e8f33e8e94f45ba062da679c4), not its rolling branch. None of its eight updates establishes the motivating image-only shortcut: five change no image; Argo CD changes an image and configuration; EBS CSI changes an image and a namespace in a policy expression; ACK changes the controller's surrounding contract. Version labels change too. A source update with no image change still needs a semantic comparison before concluding that existing variants need no action.

| Case and basis | Expected assessment | Requirements exercised |
| --- | --- | --- |
| Argo CD 10.20.0 → 10.20.9; recorded render delta | Seven image references change together, alongside SSH known-host configuration and version labels. A complete source upgrade is not an image-only override. A proposed override needs compatibility with retained configuration and coherent references. No live upgrade is established here. | R1–R4, R8 |
| ACK EKS 1.16.3 → 1.29.0; recorded delta | Both presets retain 20 objects while CRD schemas, RBAC, cross-namespace behaviour, lazy binding and feature gates change. Review those changes as source work. Changing only its image is a counterexample candidate: compatibility with old CRDs, privileges and flags is unknown unless established, or refused if a requirement is known to fail. | R1–R5 |
| Compatible image-only override; hypothetical | A scoped policy and evidence establish compatibility with all retained dependencies, not only the database. Create a variant/release without a new installer. State the override's next review and return-to-upstream decision. No current release example proves this complete path. | R1, R3–R8 |
| Native installer input; supported mechanism, hypothetical new run | An accepted input can produce a new base from the same installer. Distinguish it from a variant override; preview the next upgrade and promotion against recorded answers and protection. Rendering does not establish target success. | R1–R5, R8 |
| AICR profile ownership; recorded native assessment, hypothetical wrapper bypass | Re-evaluate nested values and source version against the selected profile. Do not let an Application's YAML string hide a prohibited choice. The retained EKS H100 example is unprofiled; do not import another profile's restrictions. Unknown input-to-output mapping limits the claim. | R2–R5 |
| Credential rotation; hypothetical | An unchanged authorised plan may rotate credentials after deployment with no package rebuild. Check consumer cutover and uncertain external writes before retry. A changed revocation order changes plan semantics and invalidates old overlap evidence, even if object inventory is unchanged. | R3–R8 |
| Selector escape or coupled scaling; counterexamples | Changing a policy selector can remove protection; changing CPU requests can change HPA behaviour without editing it. Two writers can individually fit but jointly exhaust capacity. Check effective scope, dependencies and enforced coordination. | R3–R6, R8 |
| Mutable tag or hidden migration; counterexamples | Unchanged YAML does not bind running code. A pinned replacement still does not prove absence of schema changes. Withhold the unsupported claim, or refuse a known forbidden effect; do not infer safety from a field allowlist. | R1, R4, R6–R8 |
| New target missing a CRD; hypothetical | Block execution with a specific remediable prerequisite. Missing observation is unknown. Neither is automatically a permanent refusal of the configuration. | R5–R6 |
| Recovery and next base; hypothetical | From an observed degraded state, assess the authorised recovery, data preservation and restoration separately. Then preview reconciliation with the next base; keeping or retiring the local override is an explicit decision, not an assumed merge outcome. | R3–R8 |

## Small first implementation and open decisions

The first slice should compare real before/after records without mutation: identify source versus operator deltas, preserve plans and identity roles, flag metadata/permission gaps, and report affected known dependencies. Use the eight release updates as regression inputs, not as proof that image-only upgrades are safe. Add one explicitly qualified operator-edit case and a later base promotion before claiming the motivating end-to-end benefit.

Before enforcement, decide where maintainers declare operation permissions, how source paths map to output fields, and who reviews those declarations. Decide how an override records its intended lifetime and returns to upstream control. Choose the minimum evidence per change class, with explicit risk acceptance where policy permits it; do not demand a universal absence-of-effects proof. Finally name the enforcing actor for each adopted delivery gate and prove its behaviour on that path, including recovery.

This draft adds no new controller, authoring format or blanket gate to current users. Any extensions to existing ownership records, receipt output or product enforcement need their own small proposal and tests. Historical promotion and local execution receipts describe their dates and scope; this review did not rerun a server, cluster, promotion or delivery.

**Review prompt.** Check the factual concordance and proposed semantics separately. For each minimal counterexample, name the trusted baseline, transition type, native processing boundary, required evidence, due gate and actual enforcing actor. Try permission self-widening, selector escape, embedded AICR values, partial multi-field image edits, a mutable tag with unchanged YAML, interacting writers and a temporary override through the next base promotion. Include a legitimate customisation with incomplete ownership and a recovery from degraded state. Separate supported structural claims, bounded observations and unknowns. Show which existing records suffice and which need a separately reviewed addition. Reject any solution requiring a new metaformat or claiming authority, compatibility or execution merely from a digest.
