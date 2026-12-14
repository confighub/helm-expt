# Render your own chart to exact objects, adapt them as data, and keep them

Render your chart and values to flattened, fully rendered Kubernetes objects,
then check what those objects need. Flattening gives you the exact objects;
it does not deploy them. The first result is local, with no ConfigHub account
or cluster. You need network access once to pull a chart you have not rendered
before.

For an image-only request, start with [Assess an image change for your own app](#assess-an-image-change-for-your-own-app).

This Guide then compares two versions, adapts a field the chart does not
expose, and keeps the reviewed objects for delivery by your existing Argo CD
or Flux. Stop after move 3 for a local review. Move 4 introduces ConfigHub
and previews managed changes without approving them. You can follow the steps
yourself or [give an assistant the whole path](#give-an-assistant-the-whole-path).

The example is this repository's `bitnami/nginx` 24.0.2 with AI-proposed
values reviewed by a person. For your own chart, replace the chart reference,
values file, and namespace. Complete the setup below before running the first
command.

## Assess an image change for your own app

Start with the app's installed setup output or released manifests and the
candidate you want to review. For an app you have yet to install, render the
current and proposed chart and values with the same release name and
namespace. Use a Catalog render as a reference when you lack the installed
manifests. Record what the baseline represents, its expected digest if you
have one, and the requested object identity, container name and new image digest.

### Compare the files locally

With the Workshop plugin from the setup below, run this on two
multi-document YAML files. Set `before` and `candidate` to their paths.

```sh
review_dir="$(mktemp -d)"
cub config diff "$before" "$candidate" --json --exit-code --out "$review_dir/assessment-diff.json"
```

Record the exit status and open the report in `review_dir`. The local diff
needs no sign-in. If `cub` prints an expired-session warning, use the diff
report and exit status to tell whether the comparison completed. Exit 0 means
the files compare equal. Exit 1 with a fresh report means they differ. A
command error or a missing report leaves the comparison incomplete. Verify that
`before.sha256` matches any expected file digest and use `changes` to account
for every added or removed object and changed field. Expand array-valued
changes and inspect both sides. For an image-only request, the only allowed
change is the named Deployment's
`/spec/template/spec/containers/<container-name>/image`, with the exact
requested digest. A different image, an additional edit, or an unexpected
object requires review. With absent intent or an unverified installed
baseline, report the observed changes and leave the installed-change
assessment open. This diff does not take an intent argument or classify
the changes for you. Read `notChecked` before drawing conclusions about the
target.

### Check an app already installed through ConfigHub

Install [installer v0.7.1](https://github.com/confighub/installer/releases/tag/v0.7.1)
and confirm the version before accessing the target. Use `kubectl` with
read access to the selected Kubernetes context.

```sh
cub plugin install confighub/installer@v0.7.1
cub installer version
```

This route covers a default installer preset with no extra components or setup
prerequisites, a Service selecting one Deployment, a single ready backend,
and one unambiguous container from the image repository. Use the installed
package's `name:version`, the Space in your active ConfigHub organization,
the Kubernetes context you intend to inspect, and a known-good SHA-256 of
the expected response body from a trusted reference. A checksum derived from the unverified response under test cannot
serve as that reference.

Set `package`, `space`, `cluster`, `repository`, `pinned_image`, `service`,
and `expected_sha256` to those values. Use a digest-pinned image from the same
repository. This checks `GET /` on Service port 80 by default. Supply
`--http-path` and `--http-port` for another endpoint.

```sh
cub installer check "$package" --space "$space" --kube-context "$cluster" \
  --set-image "$repository=$pinned_image" --http-service "$service" \
  --expect-body-sha256 "$expected_sha256" --json
```

Skip this step when you have only local files and report target checks as
not run. When you can reach the target, read `decision`, `update` and `next`
even when the command exits 0. A successful command can return a report
that asks you to inspect the target. For Flux or Argo CD, v0.7.1 can report
`up-to-date` (Already up to date) after checking shared
controller ownership, the ConfigHub Deployment Unit and released revision,
the ready backend's runtime digest, and the expected HTTP response. The
controller still delivers changes through its existing source. If the
requested image has yet to be delivered, follow the owning source and check
again after reconciliation. v0.7.0 stops at `trace-owner` for the managed
repeat. The [controller comparison](../../runs/controller-image-update/cloudpirates-nginx-0.16.12/README.md)
records the difference, and the
[released v0.7.1 trials](https://github.com/confighub/helm-expt/pull/2605)
record verified repeats with the shipped binary. This journey ends with the
read-only check.

### Read trust evidence separately

An empty file diff can coexist with broken trust. For workloads such as
Metrics Server with the external TLS preset, a reachable target can show that
a required Secret is missing. A present Secret can hold a rotated certificate
that the installed CA no longer trusts. Check the serving certificate against
the installed CA and Service DNS name in a fresh handshake, then check the
application response. A warm connection or a passing object-presence check
can miss stale trust. If the target is unreachable or access is denied,
record trust as unknown and restore access before drawing a conclusion.
The present collector can report a missing Secret even for a connection
error. For v0.7.1, use the independent observations in the
[Metrics Server CA-rotation receipt](../../runs/metrics-server-image-update/3.13.0-external-tls-ca/README.md).

With a build from the unreleased [installer trust change](https://github.com/confighub/installer/pull/124),
use this read-only check for an installed Metrics Server 3.13.0 external TLS
preset.

```sh
cub installer check metrics-server --space "$space" --kube-context "$cluster" --json
```

- `serving-ca-mismatch` means the installed APIService CA does not trust the
  certificate chain served by the backend. Check whether the serving CA rotated.
- `missing-serving-secret` means the API reported that the expected Secret is
  absent. Restore the required Secret before retrying.
- `target-unavailable` means the check could not read the target or Secret.
  Restore connectivity or read access before drawing a conclusion.
- `serving-hostname-mismatch` means the certificate does not cover the
  registered Service DNS name.

On a successful handshake, `found` confirms trust and `decision` stays
`inspect` for the external TLS preset. The probe needs Kubernetes
port-forward permission and covers one backend. Verify aggregator
connectivity and metrics freshness separately.

### Give an assistant the same assessment

```text
Assess my app using “Assess an image change for your own app” in
docs/user/workshop-byo-charts-guide.md. I will give you the original and
candidate manifest files (or the two chart and values revisions plus release
name and namespace), the original file digest if available, and my requested
object, container and image digest. Identify the baseline source. Run the
local diff, report its exit status and file hashes, and list every changed
object and path. Say whether the exact request is present and list every
extra edit or any input that prevents that judgment.

If I supply an installed package name:version, ConfigHub Space, Kubernetes
context, HTTP Service and known-good body checksum, run the v0.7.1 read-only
check for the same pinned image. Report decision, update and next from the
JSON. For a trust-dependent workload, report missing, stale or unknown trust
only when the evidence supports it and say which observations you could
make. Keep local comparisons and target evidence distinct. Stop after the
assessment. Leave the package, controller and cluster unchanged.
```

## Set up the pinned tooling

You need Node.js, Git, and `cub` on your `PATH`. Install
[Node.js](https://nodejs.org/en/download), [Git](https://git-scm.com/downloads),
and the [cub CLI](https://docs.confighub.com/get-started/setup/#install-the-cli).
For the CLI version used in the retained local trials, choose the matching
[cub v0.4.4 release binary](https://github.com/confighub/sdk/releases/tag/v0.4.4).
The `cub` commands this Guide names also match the help of cub v0.8.7. The
local moves have not been re-run with that release. The managed move near the
end uses `--unit-annotation`, so it needs a CLI whose help lists that flag.
A live run on 2026-10-08 with cub v0.8.7 used the same upload, variant and
promotion commands on other content, and the
[run log](./live-run-log-2026-10-08.md) holds the output. That run did not
use `cub server install`, `--space` or `--environment`.

Install the pinned Workshop plugin as described in the
[Adapt setup](./workshop-adapt-guide.md#prerequisites-and-setup). That gives
you `cub config check` and `cub config diff`, used in every move below.

You also need Helm itself, for `helm template`. It renders an arbitrary chart
locally and needs no ConfigHub server connection. The first render of a chart
pulls it from its registry, so that step needs network access. Rereading a file
you already rendered does not.

This guide used `cub helm template` until the `cub-helm` plugin changed it. It
now previews what `cub helm install` would upload, needs a server connection,
and has no `--output-dir`. Its own help says to use `helm template` for the
rendered YAML.

No account, credentials, cluster, registry, or Docker is needed for the
first three moves. The fourth move names exactly where that changes.

## 1. Render your chart and see what it needs

You have a chart and a values file, and you want the exact object list and
the destination prerequisites before you point either at a namespace.

**Why Helm does this.** A chart is a program that prints YAML, so its
structure exists only while it runs; a namespace, a Secret, or a role the
chart merely references never appears in that output at all. Rendering
first, then checking the render, is how you see both halves before anything
is created.

**Run it in this checkout.**

**Predict first.** Before you run it, ask your agent what this will print:
the exit code, and the one field that answers the question (here, the object
count and the namespace `cub config check` reports as required). Run it. If
the result matches, the explanation stands. If it differs, the agent guessed;
read the real output before trusting it.

```sh
helm template nginx oci://registry-1.docker.io/bitnamicharts/nginx --version 24.0.2 --namespace nginx --values examples/byo-helm-values/reviewed-values.yaml --output-dir ./rendered
```

The command reads the chart from Bitnami's OCI registry. Bitnami's older HTTP
chart repository refuses or times out for this version, so a `--repo
https://charts.bitnami.com/bitnami` command no longer works.

`helm template --output-dir` writes one object per file. `cub config check` here, and
`cub config diff` in moves 2 and 3, each read one local file, not a directory,
so merge the render into a single multi-document file first, keeping each object
as its own document separated by `---`:

```sh
find ./rendered -name '*.yaml' | sort | while read -r f; do echo '---'; cat "$f"; done > ./rendered-nginx.yaml
cub config check ./rendered-nginx.yaml
```

**Read the result.** Expect exit `0`. The render produces 5 objects: a
Deployment, a NetworkPolicy, a PodDisruptionBudget, a Service, and a
ServiceAccount, all in the `nginx` namespace. None of the 5 is a Namespace
object, so `cub config check` reports `nginx` under the namespaces that must
already exist. The four lifecycle counters it reports for CRDs, Helm hooks,
setup Jobs, and admission webhooks needing a certificate are all zero for
this chart.

**Check the agent.** Ask it to name all 5 object identities and the required
namespace, then compare its answer with
[the retained review record](../../data/byo-helm-values-review/review.yaml),
which lists the same objects. `cub config check` reads object fields; it does
not read a values file the objects never mention. The reviewed values also
supply `extraEnvVarsSecret: ai-provider-credentials`, which the Deployment
consumes as an `envFrom` reference. That Secret is a declared target fact,
recorded in
[the retained source-and-intent record](../../data/config-workshop-command-contract/helm/promoted-workshop-result.json),
not a field `cub config check` can read out of the render, the same
distinction [the Timoni Guide draws](./workshop-timoni-guide.md#1-what-will-this-build-and-what-must-already-exist)
for a module's declared target facts.

**What this does not prove.** Reading the render establishes nothing about
your cluster. Admission control, defaulting, and API availability change
what is actually stored, and a chart that generates credentials or names on
every render adds a reproducibility question this check does not answer;
read the chart's own render behavior before trusting a second render to
match the first.

**Where it goes next.** Move 2 compares this render against another version
of the same chart's values. Move 4 keeps this exact render as governed data.

## 2. See exactly what your AI changed

You have two versions of your values or chart, one an AI proposed and one a
person reviewed, and you want the exact object and field changes between
them, not a description of what someone intended.

**Why Helm does this.** Helm keeps no durable, object-level explanation of
why a render looks the way it does, so an agent's summary of its own edit is
the only account you have unless you compare the two renders directly.
Comparing objects, not values files, also catches a change the chart itself
introduces in response to a value, which a values-file diff alone would
miss.

**Run it in this checkout**, using the two retained renders from this
repository's own bring-your-own NGINX example: the AI's original proposal
and the values a person reviewed before keeping them.

**Predict first.** Before you run it, ask your agent what this will print:
the exit code, and the one field that answers the question (here, which
objects changed and which stayed the same). Run it. If the result matches,
the explanation stands. If it differs, the agent guessed; read the real
output before trusting it.

```sh
cub config diff data/byo-helm-values-review/proposed-render.yaml data/byo-helm-values-review/reviewed-render.yaml --json --exit-code --out byo-values-diff.json
```

**Read the result.** Expect exit `1`, a finding rather than a failure: 5
objects on each side, 0 added, 0 removed, 2 changed, and 3 unchanged. The
changed objects are `apps/v1|Deployment|nginx|nginx` and
`v1|Service|nginx|nginx`; the `NetworkPolicy`, `PodDisruptionBudget`, and
`ServiceAccount` are untouched. Open `byo-values-diff.json` for the full
field list rather than trusting a summary of it. Two changes are worth
reading in full because they are not simple value swaps.
[The retained review](../../data/byo-helm-values-review/review.yaml) names
what each one is: the Service's `spec.type` moves from `LoadBalancer` to
`ClusterIP`, and on the Deployment, the literal `AI_API_KEY` environment
value is replaced by an `envFrom` reference to the existing
`ai-provider-credentials` Secret, which is a change to two different array
fields, not one. Restoring a read-only root filesystem on this chart also
adds an `initContainers` entry the proposed render never had, because the
chart itself adds a log-symlink step only when that setting is on; that is
the chart reacting to a value, not a value quietly doing nothing.

**Check the agent.** Require it to open the array-valued changes rather than
report "one field replaced," the same requirement
[the Helm Guide's question 10](./workshop-helm-questions-guide.md#10-ai-wrote-these-values-what-did-they-actually-change)
makes, because `cub config diff` compares an array as one whole value and
says so under its own `comparison` note. An agent that reports only the
`spec.type` change and misses the credential and image changes inside the
container array has answered the easy half of the diff.

**What this does not prove.** Comparing two local renders says nothing about
a live cluster, and `cub config diff` states its own boundary under
`notChecked` for schema validity and protected-field preservation. A clean
diff also is not an approval; it is the record an approval is made against.

**Where it goes next.** Run this same comparison on your own two versions
before you decide whether to keep either one. Move 4 shows how to keep the
version you accept with an identity that names exactly this comparison.

## 3. Adapt a field the chart does not expose

The chart offers no value for one field you need, and forking the chart or
maintaining a Kustomize overlay is more machinery than a single field is
worth.

**Why Helm does this.** A chart exposes only the values its authors chose.
A small local requirement that falls outside that set forces a fork or a
fragile overlay unless you treat the rendered object itself as the thing you
edit.

**Check the values first.** A chart often exposes more than its README
suggests, so try the field as a value before you edit any render. The values
check reports a key the chart reads as `APPLIED` and a key it has no place for
as `IGNORED`:

```sh
cat > ./try-values.yaml <<'YAML'
podAnnotations:
  example.com/backup-policy: nightly
terminationMessagePolicy: FallbackToLogsOnError
YAML
cub config values oci://registry-1.docker.io/bitnamicharts/nginx --version 24.0.2 --values ./try-values.yaml
```

For this chart a pod annotation is a value: `podAnnotations` comes back
`APPLIED`, so it belongs in your values file, not in the render. The
container's `terminationMessagePolicy` comes back `IGNORED`; no value reaches
it. Set to `FallbackToLogsOnError`, it makes Kubernetes report a failed
container's last log lines. That is the field to adapt here.

**Run it in this checkout.** Copy the merged render from move 1, so one copy
stays the untouched original:

```sh
cp ./rendered-nginx.yaml ./rendered-original.yaml
cp ./rendered-nginx.yaml ./rendered-adapted.yaml
```

Open `rendered-adapted.yaml` and, in the Deployment document, add
`terminationMessagePolicy: FallbackToLogsOnError` to the container named
`nginx` under `spec.template.spec.containers`. Change nothing else, then
compare:

**Predict first.** Before you run it, ask your agent what this will print:
the exit code, and the one field that answers the question (here, the
changed object count, expect 1). Run it. If the result matches, the
explanation stands. If it differs, the agent guessed; read the real output
before trusting it.

```sh
cub config diff rendered-original.yaml rendered-adapted.yaml --json --out adapted-field-diff.json
```

**Read the result.** Expect exit `0` with 1 changed object and the rest
unchanged. The one change is an `add` at
`/spec/template/spec/containers/nginx/terminationMessagePolicy` on the
Deployment. The comparison matches the container by its name, not by its
position in the list. A second changed field means your editor reformatted
something; start again from a fresh copy. The chart stays unchanged, which
is the point: you now hold an object-level change you can review instead of
a fork you have to maintain. This is the same technique
[question 4 of the Helm Guide](./workshop-helm-questions-guide.md#4-the-chart-does-not-expose-the-field-i-need-must-i-fork-it)
and the [field-restore Guide](./workshop-field-restore-guide.md) walk in
full, applied here to your own render instead of a catalog one.

**Check the agent.** Ask it to propose the smallest edit and name the object
it targets, then apply the same two tests
[the retained answer](../../data/ai-custom-field/summary.md) applies: the
target object must exist in the render, and the field must not already be
there, so the edit is a real addition rather than a no-op or a collision.

**What this does not prove.** The values check shows whether a key you supply
reaches the render. It cannot prove that no other value reaches the field, so
read the chart's templates when the answer matters. A later chart
version can replace the same object outright, silently dropping your edit,
which is the upgrade-overlap edge the field-restore Guide names.

**Where it goes next.** Keep the adapted render the same way move 4 keeps
any reviewed render, so the next chart version is compared against your edit
rather than rendered over it.

## 4. Keep the reviewed objects and let your existing GitOps deliver them

You have a render you have checked, diffed, and adapted, and you want to
keep it with an identity your team can reuse, without asking Argo CD or Flux
to stop running or your pipeline to re-template the chart on every sync.

**Why this needs an account.** The first three moves compare files on your
machine. Retaining a result with an identity, deriving a variant for another
environment, and previewing a promotion are managed operations, and this is
the one move in this Guide where that is true. `cub server install` runs
ConfigHub yourself, locally, in about twenty seconds, with no account signup
beyond that local server; a hosted organization works the same way if you
already have one.

**Run it in this checkout**, using the accepted object set from move 1.
Preview every mutating command before you run it for real.

```sh
cub server install
cub variant upload --dry-run --component byo-nginx-ai-values --variant reviewed --space byo-nginx-ai-values-24-0-2-reviewed --unit-annotation workshop.confighub.com/object-set-sha256=sha256:502d8c85470455fa4152f8d0abb9d1582552e830148e90335e9649cbfd42f397 ./rendered
```

**Read the result.** The dry run reports what `cub variant upload` would
retain without writing anything. Run the same command without `--dry-run`
when you are ready to keep the result:

```sh
cub variant upload --component byo-nginx-ai-values --variant reviewed --space byo-nginx-ai-values-24-0-2-reviewed --unit-annotation workshop.confighub.com/object-set-sha256=sha256:502d8c85470455fa4152f8d0abb9d1582552e830148e90335e9649cbfd42f397 ./rendered
```

The upload sets the annotation on every Unit it writes, so the accepted
identity travels with them and no separate binding command follows. A live
run on 2026-10-08 with cub v0.8.7 found the annotation on every Unit of
another upload, and the [run log](./live-run-log-2026-10-08.md) shows it. That
run named its Space with `--space-pattern`, so the `--space` flag above is
still taken from the help. The upload skips Secrets and names each one in its
output. Read the whole output, because a Link that fails on a quota prints
`link FAILED` and the command still exits 0.

Derive a variant for another environment the same way, then preview a
promotion before running it:

```sh
cub variant create staging byo-nginx-ai-values-24-0-2-reviewed --space-pattern template:byo-nginx-ai-values-24-0-2-staging --environment Staging --unit-annotation workshop.confighub.com/object-set-sha256=sha256:502d8c85470455fa4152f8d0abb9d1582552e830148e90335e9649cbfd42f397
cub variant promote byo-nginx-ai-values-24-0-2-staging --dry-run -o mutations
```

[The retained promotion proof](../../data/config-workshop-command-contract/live-promotion.md)
shows what a preview like this reports for the same base: a later candidate
that moved replicas from 3 to 4 and added an `emptyDir` size limit showed up
in the mutation preview as exactly those two changes, with the stored data
and revision unchanged until the promotion itself was approved and run.

**Keep your existing delivery.** Nothing above asks Argo CD or Flux to stop
running. Point the controller you already operate at the reviewed OCI
artifact or the ConfigHub-backed path instead of re-templating the chart
yourself; this repository's own proof did exactly that; Argo CD delivered the
retained base and its staging promotion on separate throwaway kind clusters,
recorded in
[the first deployment receipt](../../data/byo-helm-values-deploy-proof/summary.md)
and
[the staging deployment receipt](../../data/byo-helm-values-staging-deploy-proof/summary.md).
Flux delivery of this exact example has not run. `cub release publish`
[requires a release target and its gates](../../data/config-workshop-command-contract/command-map.json)
before it runs, whichever controller you point at the result, and that
requirement is not something this Guide proves for you.

**What this does not prove.** `cub release publish` needs a release target
and its own checks and approvals before it runs; this Guide previews the
promotion mutation and stops there. The required `ai-provider-credentials`
Secret is supplied by the destination and is not part of what gets uploaded;
recheck it, and any other lifecycle-sensitive change, for every new
destination you point this at.

**Where it goes next.** Approve the promotion, publish the release when a
target and its gates are ready, and let your Argo or Flux reconcile the
result. Repeat move 2 whenever the source chart or values change again, so
the next AI-proposed edit gets the same read before it is kept.

## Check your agent the same way every time

Predicting the exit code and the one answering field before you run each
command is the same rule the skill states from the agent's side in
["Say What You Expect Before You Run It"](../../skills/config-workshop/SKILL.md#say-what-you-expect-before-you-run-it),
and the three moves in
[the Helm Guide's agent-checking section](./workshop-helm-questions-guide.md#check-your-agent-the-same-way-every-time)
apply here without change: make the agent cite full object identities
(`apps/v1|Deployment|nginx|nginx`, not "the Deployment"), compare its answer
with the retained file the move names, then run that move's command and read
the actual output before trusting the agent's summary of it.

One habit matters more here than elsewhere, because the values under review
may be the agent's own work. Ask it to name the exact object and field path
it changed, not the outcome it intended, then run the diff in move 2 and
check that its answer names the same objects the diff reports. An agent that
describes what it meant to do is not the same as one that can point at what
it actually did.

## Give an assistant the whole path

Start a fresh session in this checkout with ordinary tool approvals:

```text
Walk the four moves in docs/user/workshop-byo-charts-guide.md in order, using
the bitnami/nginx example files this repository already retains
(examples/byo-helm-values/reviewed-values.yaml,
data/byo-helm-values-review/proposed-render.yaml, and
data/byo-helm-values-review/reviewed-render.yaml). For each move, run the
given command, save its output to its own file, and report the actual exit
code. Name object identities in full, including API version, kind,
namespace, and name. After move 2, open the full field list in the diff
output and report every changed path, not just the object names. After move
3, confirm the chart's rendered objects are otherwise unchanged. Preview
every mutating command in move 4 with its --dry-run flag first, and do not
run cub server install, cub variant upload without --dry-run, cub variant
create, cub variant promote without --dry-run, or cub release publish
without saying so and waiting for me to confirm. State every boundary each
move lists as not proven, and mark anything you did not run as not checked
rather than passing.
```

Read the report against this Guide rather than accepting it. A diff summary
that names one changed field when the record shows two array-valued changes
is the mistake most worth catching, and so is a mutating command run without
its dry-run preview first.

## Know what this Guide does not settle

Every answer above compares files on your machine, or, in move 4, previews
a managed operation without approving it. That is useful and it is not a
live-cluster proof.

Local comparison never establishes live behavior. Admission control,
defaulting, controllers, and API availability all change what a cluster
actually stores, which stays separate evidence in the
[verification lanes](./verification-lanes.md). The retained facts cited
throughout this Guide come from this repository's own bring-your-own NGINX
proof:
[the review record](../../data/byo-helm-values-review/review.yaml),
[the local check and OCI receipt](../../runs/byo-helm-values-proof/receipt.yaml),
and
[the promotion and delivery receipts](../../data/config-workshop-command-contract/live-promotion.md).
Running any of this against your own destination, watching the required
Secret actually resolve, and watching your own Argo CD or Flux reconcile the
result are the pending trial this Guide does not run. Missing coverage stays
marked as not checked, here and everywhere else.
