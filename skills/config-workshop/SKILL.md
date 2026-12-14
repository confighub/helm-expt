---
name: config-workshop
description: Use when planning Argo CD, Flux, Kubara or Sveltos adoption, or investigating, comparing, checking, packaging, or retaining Kubernetes configuration from Helm, cub installer, Timoni, AICR, Kubara, OCI, YAML, or ConfigHub. Start from the Catalog and its known questions, escalate to `cub` and the cub workshop plugin only when the question needs the user's own files, and follow the matching Guide for a known path. Resolve exact versions and digests, state which checks ran, and produce a reviewed result without applying to a cluster unless the user explicitly asks.
license: Apache-2.0
metadata:
  author: ConfigHub
  version: "0.3.0"
---

# ConfigHub Workshop

For a local app whose next chat should remember **why an uncommitted setting changed**, use the [five-minute app plugin guide](https://github.com/confighubai/confighub-mini-plugin/blob/main/docs/try-the-plugin.md#try-it-in-five-minutes). Claude Code installs `confighub@confighub` from the `confighubai/confighub-mini-plugin` marketplace. Codex uses the [Codex setup command](https://github.com/confighubai/confighub-mini-plugin/blob/main/docs/codex.md#set-it-up). The Workshop skill covers the Kubernetes catalog.

Use ConfigHub Workshop to answer a practical configuration question with exact
objects and evidence. Do not turn an inspection request into a deployment.

A person is already talking to an AI when this question shows up. Read the
Catalog and match a known question before installing anything or touching the
user's files, then escalate only as far as the actual question needs. `cub`
and the cub workshop plugin are the same commands a person would type by
hand, so use them directly instead of inventing an API.

When you run a `cub` command that writes, set `CONFIGHUB_AGENT` to your name
and pass `--change-desc` with the reason. With that variable set, `cub` refuses
a write without a reason and never prompts.

## Read The Catalog First

Nothing in this section needs an account, a plugin, or a cluster.

Start with the Catalog's five section files, which list everything the Catalog
holds, one row per item: `site/configs.json`, `site/stacks.json`,
`site/apps.json`, `site/plugins.json` and `site/guides.json`. Each row has a
stable `id`, a one-line `summary`, a `state`, and `next`, the exact command or
address to use. Each file has a schema beside it, such as
`site/configs.schema.json`.

Look for a per-listing record, `site/listings/<listing-id>.json`, before
opening a bigger file. It is indexed by `site/listings/index.json` and shaped
by `site/listing.schema.json`, one `CatalogListing` shape for every source
format. When that file is not there for the listing you need, fall back to
the monolithic files: `site/catalog.json` for the component summary,
`site/changes.json` for exact chart versions, aliases, and package digests,
and `site/base-variant-records.json` for the source-neutral record joining a
base to its exact source, objects, OCI package, and lifecycle routes.
`site/llms.txt` indexes all of them and states the machine contract. Read
coverage before citing a verdict, and cite the canonical URL and evidence
links rather than page copy.

Every listing resolves through the same shape, regardless of source format.
Identify the format, decide whether it is safe to flatten, record its OCI
package role, then read its lifecycle routes and variants. See
[references/processing-model.md](references/processing-model.md) for the
full model and the source-by-source table.

## Answer A Known Question Before You Investigate

Match the user's wording to a known question before you start fresh work,
then answer directly from its record. Say which question matched.

Three questions organize the entry to every task.

| The user's question | What you do | The site page for the same job |
| --- | --- | --- |
| I need a configuration for this. | Find a known answer. Resolve the exact source, version, and base from the Catalog before anything is rendered. | the Component Catalog |
| I have a configuration. Is it right? | Check my config. Render it and compare the objects with defaults or a Catalog match. | Check my config |
| I have an accepted configuration. Can I promote it? | Promote my config. Compare current and proposed objects and list what must run first. | Promote my config |

Ten practical questions go deeper, from a value that did not change the
rendered output to a rollback that must restore exactly what ran before.
`site/ask.html` embeds the current answer, instruction, and recommendation
for each one as `configuration-question-data`.
[references/task-playbook.md](references/task-playbook.md) lists all ten
with the Guide that walks it. Say plainly when none of the ten fits.

Four separate assessment questions stay apart even after a question
matches. Ask what the user has, what it will produce, whether the named
destination can accept it, and whether it worked. A missing destination or
deployment answers `not run` or `blocked`, never a failed configuration.

## Escalate Only As Far As The Question Needs

The Catalog and a known-question match cover most of a question with nothing
installed. Move further only when the question outgrows them, and say which
step you moved to and why.

A question about the user's own chart, values, or YAML needs their actual
files. Render and compare it yourself in this session, or point to the
browser-only Check my config and Promote my config pages for the same
comparison with nothing installed.

For an image-change assessment on the user's own app, follow the
[own-app assessment](https://confighub.github.io/helm-expt/site/d/docs/user/workshop-byo-charts-guide.html#assess-an-image-change-for-your-own-app).
Bind the comparison to installed setup output or released manifests when
available. Ask for the object, container, and requested new digest. Inspect
every changed path in the JSON and call out additions, removals, other edits,
and any missing baseline or intent. An image-only conclusion requires the
exact requested value as well as the exact path.

Use core `cub package show` to inspect an existing installation. Match the
package source, Space and base. With approval, use `cub package install`
with the full package address in that Space. Reusing answers still renders
the package. Verify delivery separately on the cluster.

Use the optional installer v0.7.2 plugin's read-only HTTP check only when the user supplies the
installed package, Space, context, Service, pinned image and known-good body
checksum. Report the JSON decision and next action. A managed repeat can be
verified as up to date after Flux or Argo CD delivers it. For TLS-dependent
workloads, report missing trust only after a successful lookup establishes
absence, stale trust when a fresh handshake confirms a rotated certificate no longer
chains to the installed CA, and
unknown trust when the target cannot be inspected. Keep those observations
separate from the file diff and the supported HTTP result. The v0.7.2 external TLS shortcut requires the older
`metrics-server-metrics-server` 3.13.0 install record. For
`metrics-server-helm`, inspect the target independently. Report the decision and next action. A verified handshake covers one
Service backend and leaves an external-preset image change for review.

A question that needs a real command, a local stack check result, or the
evidence a Guide produces needs `cub` and the cub workshop plugin. Installing
both is one line and needs no account.

A question that needs the result kept, shared, varied, promoted, or placed
in the user's own org needs the doorway. `cub server` starts a local
ConfigHub in about twenty seconds, and `cub variant upload` or
`cub stack upload` puts the reviewed result into an org from there. Nothing
before this step moves the user's files anywhere.

Nothing above is gated behind an install or a sign-up when an earlier step
already answers the question. When the Catalog has no entry for what the
user asked, render it locally at the current step. A missing entry is the
signal to move, not a dead end.

## Call `cub` And The Workshop Plugin

Two plugins do different jobs. Name the one you mean.

The cub-workshop plugin adds `cub config`, `cub app`, `cub stack`, and
`cub fleet`. Install the release the site's journey pages
were checked with, version 0.6.61:

```sh
cub plugin install confighub/cub-workshop@v0.6.61
```

Since release 0.6.59, `cub config check` also prints a `Schema` section. Without
the Flux schema plugin it reads `[WARN] schema validation not run`, and the
check still passes. The journey pages do not show that section yet.

The teaching exercises inside some Guides pin an older revision in their own
setup section; follow that pin when you run one of those exercises.

`cub config diff` compares two local files. `cub app match` compares a
workload model with a supplied target snapshot, and `cub app check` inspects
a workload's declared needs. `cub stack check` returns CHECKED or
REFUSED for a composed stack before anything runs, and `cub stack sandbox`
writes its materialized result. `cub fleet up` lands a certified result on a
target. [references/task-playbook.md](references/task-playbook.md) maps
each job to its exact command and receipt.

Each known question routes to one exact command, one field to predict, and
one set of exit codes. Predict the field and the exit code before you run
anything; see
[Say What You Expect Before You Run It](#say-what-you-expect-before-you-run-it).

| The user's question | Command | Field to predict | Exit codes |
| --- | --- | --- | --- |
| What will this install, and what must already exist? | `cub config check <name \| local.yaml>` | the `Installs` line: object count and namespaces that must already exist | 0 success; 2 usage error. No `--json`; read the text output. |
| AI wrote these values, what changed? / How is this candidate different from production? | `cub config diff <a> <b> --json --exit-code --out <new-file>.json` | the changed JSON pointers and object identity | 0 equal; 1 differences found (a finding, not a failure); 2 malformed input |
| An assistant rewrote my manifest; what else changed? | `git show HEAD:<file> > committed.yaml`, then `cub config diff committed.yaml <file> --out <new-file>.json` | every changed pointer beyond the one requested | 0 equal; 1 with `--exit-code` when anything changed; 2 malformed input |
| I set a value. Why did nothing change? | `cub config values <chart> [--repo <url>] --version <v> --values <file> --out <new-file>.json --render-out <candidate>.yaml --exit-code` | each key's verdict: `APPLIED`, `IGNORED`, `NO EFFECT`, `DEFAULT`, or `INVALID` | 0 every key applied; 1 a key did nothing or an `INVALID` field; 2 the check could not finish |
| Will this install start, or did its image disappear? | `cub config check <render>.yaml --images --exit-code` | the `images that pull anonymously: N of M` line and any `NOT FOUND` image | 0 every image resolved; 1 a registry confirmed a missing image; 2 an authentication or network failure left the check incomplete |
| Is this release safe to hand to Argo CD or Flux? | `cub config values ...` for its every-render note, then `cub config diff <render-1>.yaml <render-2>.yaml --exit-code` on two renders of the same input | the fields that change on every render | 0 the render is stable; 1 a field changes between renders |
| I want to compose a stack, or check hooks and CRDs before delivery | `cub stack check ./<dir>/stack.yaml --json > <new-file>.json` | `checked` (true/false) and the named finding | 0 with `checked: true` (CHECKED); 1 with `checked: false` (REFUSED), a complete refusal, not an execution error |
| Render the whole composition with no infrastructure | `cub stack sandbox ./<dir>/stack.yaml --out <new-file>.yaml` | the exit code and the object count of the written file | 0 after the composition checks; the render is static, not a live proof |
| Does this workload fit the target I have? | `cub app match model.yaml --target nodes.yaml --json --out <new-file>.json` | `status`: `candidate`, `mismatch`, or `unknown` | 0 candidate; 1 mismatch; 3 unknown |

Every one of these checks has a blind spot; tell the user what it is. `APPLIED`
means the rendered objects changed; `INVALID` covers container resource fields
only. Moving values to a different chart can reach exit 0 while losing a
behavior the old chart turned on by default, so compare what the two renders
install with `cub config diff <old> <new> --summary`, which counts each kind in
both. When the old render has a kind the new one lacks, look for the
successor setting that turns that behavior on before you add the object by
hand. A missing Role and RoleBinding, for example, can mean clustering is off.
A `lookup` that returns nothing in every render looks stable across
renders; the values check lists each `lookup` in the chart's source, so read
that list rather than relying on the two-render check. The site's journey pages carry
these steps in full: `why-did-helm-ignore-my-values.html`,
`did-your-bitnami-chart-stop-pulling.html`, `deploy-with-flux-or-argo.html`
section 1, and `ai.html` section 6.

The shared scan plugin is separate. It adds `cub check` for local
misconfiguration checks against already-rendered files:

```sh
# install the shared scan plugin once
cub plugin install confighub/homebrew-tap@cub-scan-v0.7.3 --name scan
# run it against materialized objects
cub check --format json --output cub-check.json ./rendered
```

Keep `cub-check.json` beside the object-set digest. It is advisory. It does
not authorize an apply, and it does not replace destination, admission,
lifecycle, runtime, upgrade, or rollback checks. Preview a mutating command
with its dry-run flag first, and never print a Secret value in output you
show the user.

## Follow The Matching Guide With The User

The local Guides below turn a known path into exact commands, a
ready assistant task, and a finish check. Match the user's question to one,
open it, and run it with the user watching the result, not silently on your
own.

For an existing estate, route Argo CD, Flux, Kubara, or Sveltos requests using
the corresponding row in `site/plugins.json`; resolve its current released
version, install command, linked guide, and limitations there. Follow the
guide's exercise-specific pin when present. Plans, imports, status reports,
and handovers have different effects, so follow that guide's prerequisites
and proof limits rather than treating a plan or import as live health.

| The user's question | Guide | File |
| --- | --- | --- |
| New here. Walk the whole model once. | Walk the whole model once, with Redis | workshop-redis-intro-guide.md |
| I set a value. Why did the rendered object not change? | Find why a Helm value did not change the output | workshop-values-guide.md |
| Can I upgrade this chart without breaking production? | Review a chart upgrade before promoting it | workshop-upgrade-guide.md |
| The chart does not expose the field I need. Must I fork it? | Add one field and keep the original configuration | workshop-field-restore-guide.md |
| How should Argo CD or Flux handle this chart's hooks and CRDs? | Find the hook and CRD work before delivery | workshop-lifecycle-guide.md |
| I changed one field and need to see exactly what moved. | Adapt a configuration and inspect the exact edit | workshop-adapt-guide.md |
| Does this workload fit the target I have? | Match a GPU workload with supplied facts | workshop-match-guide.md |
| I want to compose a stack, not one chart. | Compose and review a local workshop stack | workshop-compose-guide.md |
| I use Helm. Which of the ten questions is mine? | Answer the ten questions Helm users ask | workshop-helm-questions-guide.md |
| I use Timoni. Which questions apply to a module build? | Answer the questions Timoni users ask | workshop-timoni-guide.md |
| I use plain YAML. Which questions apply? | Answer the questions plain Kubernetes YAML users ask | workshop-yaml-guide.md |
| I use AICR. Which questions apply? | Answer the questions AICR users ask | workshop-aicr-guide.md |
| I use Kubara. Which questions apply? | Answer the questions Kubara users ask | workshop-kubara-guide.md |
| I have an app installed through ConfigHub. Does this image patch need a reinstall? | Can I update my app without reinstalling it? | workshop-byo-charts-guide.md |

Complete a Guide's Prerequisites And Setup section once, from the checkout
it names, then skip that section in later Guides that reuse it. Every Guide
ends with a ready assistant-task prompt that names its exact files, expected
exit codes, and objects. Run that task, or the Guide's own step-by-step
commands, then read its finish section to the user before calling the
result done. A Guide's local result is not a ConfigHub record, a delivered
change, or a live-cluster proof. Say so when the user's next question needs
one of those.

## Say What You Expect Before You Run It

Before you run a check, diff, values, sandbox, or match command, tell the
user the exit code you expect and the one field you will read, whether that
is the object count, the changed pointers, `checked`, or `status`. Run the
command, then say whether the result matched your prediction. A mismatch
means your explanation was a guess. Say so, and read the result again before
you explain it a second time. workshop-helm-questions-guide.md's "Check your
agent the same way every time" section is the human half of this same check.

## Working Rules

- Pin a source version and OCI digest when they are available.
- Treat Catalog page copy as guidance. Use machine records and linked receipts
  for claims.
- Missing coverage means "not checked", not "pass".
- Keep source inputs, exact Kubernetes objects, and lifecycle work separate.
- Never print Secret values. Redact them before including terminal output.
- Distinguish a source-package OCI, installer-package OCI, literal
  configuration OCI, and ConfigHub release OCI.
- Do not claim that flattening preserved behavior until hooks, CRDs, tests,
  waits, generated facts, runtime queries, and other lifecycle work have been
  assessed.
- Re-resolve lifecycle routes after a lifecycle-sensitive variant change or
  after assigning a destination or delivery runtime.
- Do not run `kubectl apply`, a controller sync, a ConfigHub mutation, or a
  production change unless the user explicitly asks. Preview first.
- Do not repeatedly ask for authorization already given, but do not infer
  permission for a new mutation or later handover from permission to plan or
  import.
- For recurring work explicitly requested by the user, record the repository
  and input revision, target/context, plugin release resolved from the
  registry, exact commands, approved action scope, checks, and result for each
  run. Recheck registry and input versions, report drift, and stop at a
  read-only plan unless the recurring mutation itself was authorized. Do not
  imply a hosted agent or API integration that has not been configured.
- Quote a refusal exactly as printed, including `checked: false`,
  `status: "mismatch"`, `status: "unknown"`, and the exit code. Never soften
  it or report it as success.
- Keep the refusal JSON and the failed workspace. Recover in a separate copy
  with new output filenames, and never repair the failed workspace in place.
- Treat a nonzero mismatch or unknown result as an expected finding, not an
  error. Never call a static recovery a live recovery.

## Resolve The Source

For a public Catalog entry:

1. Look for `site/listings/<listing-id>.json` first. Fall back to
   `site/base-variant-records.json` or its published endpoint for the exact
   source, version, and base. Do not silently substitute latest.
2. For a Helm chart or cub installer package, query `site/changes.json` for
   the canonical chart page and immutable package reference.
3. Open the matching `BaseVariantRecord` and its linked human guide.
4. Read the record's source, object digest, flattening verdict, lifecycle
   requirements, route status, ownership, delivery evidence, and limits.

For user-supplied input, identify whether it is Helm, cub installer, Timoni,
AICR, Kubara, source OCI, configuration OCI, or literal YAML. Keep the input
local unless the user asks to upload it.

## Materialize And Inspect

Materialization means producing the exact Kubernetes objects:

- Helm renders a chart and values.
- cub installer selects a packaged base and renders it.
- Timoni builds a module or bundle.
- AICR and Kubara select, compose, or generate configuration.
- configuration OCI, literal YAML, and ConfigHub Units already contain exact
  objects, so materialization is a recorded no-op.

Record the command, source digest, values or selections, namespace, release or
instance name, target assumptions, output inventory, and object-set digest.
Then inspect object identity, images, Secrets, RBAC, storage, probes, CRDs,
hooks, tests, setup Jobs, waits, runtime queries, and other lifecycle work.

## Compare And Check

Compare object identity and normalized fields, not line ordering. Attribute
each change to one of these places:

- source input;
- post-materialization variant;
- destination or lifecycle setup;
- live-only drift.

Run only checks that apply to the object kinds and source. Report every check
as pass, warning, failure, or not run, with its scope. A clean static scan does
not prove cluster admission, controller convergence, workload health, upgrade,
or rollback.

## Produce A Reviewed Result

Return:

1. The question and exact source identity.
2. What was materialized and its digest.
3. The important object changes.
4. Required lifecycle work and the proposed actor for each step.
5. Checks that ran and checks that did not run.
6. A recommendation with current limits.
7. The files or OCI output the user can keep.
8. The optional ConfigHub handoff when a shared record, variant, approval,
   promotion, release, or live comparison is needed.

Use plain English. Keep commands and evidence links beside the statements they
support.

## Use The Same Result In CI

When the user wants a pull-request check, create or accept one
`workshop-result.json`, then render the bounded report:

```sh
# turn a recorded WorkshopResult into a bounded CI comment
npm run workshop:ci-report -- --input workshop-result.json --output comment.md
```

A controller plugin plan is not a `WorkshopResult`. Do not rename its output
or invent missing evidence to fit that schema. For a simple plugin-plan CI
check, retain the command, input revision, output and exit status directly;
use the bounded report only when a valid `WorkshopResult` actually exists.

Use `--format json` for another agent or tool. Use `--fail-on needs-review` only
when the repository policy says unresolved findings or omitted checks must stop
CI. The strongest clear wording is **No blocker found in the completed checks**.
Do not call that result safe to deploy, and do not infer destination or runtime
status from it.
