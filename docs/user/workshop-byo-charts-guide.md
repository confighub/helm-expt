# Can I update my app without reinstalling it?

For example, what if you wanted to update a metrics server that’s already running in your cluster? You can keep the installation and change the image. ConfigHub remembers the choices you made when you installed the package.

## Check an app already installed through ConfigHub

Let’s take Metrics Server from v0.8.0 to v0.8.1. Sign in with [cub](https://confighub.github.io/helm-expt/site/try.html#install-cub). Replace `my-metrics` with your existing Space to see what ConfigHub has saved.

```sh
space=my-metrics
cub package show --space "$space"
cub unit data --space "$space" metrics-server
```

Look for the package **metrics-server-helm**, version **v3.13.0**, and the **default** base. In the Deployment, find the `image:` line.

- **ConfigHub already shows v0.8.1?** Skip to [checking the cluster](#check-the-rollout).
- **Still on v0.8.0?** If the package and base match, continue below.
- **Something else?** Check the Space and package source before you write. An install in a new Space creates a separate installation.

## Apply the image patch

The command is called `install` even when you’re upgrading. In the same Space, `--reuse` keeps your previous answers and `--set-image` changes the image. Use the full Workshop address shown by `cub package show`.

```sh
image=registry.k8s.io/metrics-server/metrics-server
cub package install oci://ghcr.io/confighub/workshop-packages/metrics-server-helm:v3.13.0 \
  --space "$space" --reuse --set-image "$image=$image:v0.8.1"
```

**What changes?** In this example, `cub` renders ten manifests again. It updates the Deployment and the installation record in ConfigHub. The other nine Units stay the same.

## Check the rollout

Publish and deliver the [ConfigHub release](https://confighub.github.io/helm-expt/site/how-it-works.html) through your usual route. Until then, the cluster can still be running the old image.

With `kubectl` pointed at your target cluster, check the rollout and read a fresh sample.

```sh
kubectl -n kube-system rollout status deployment/metrics-server
kubectl -n kube-system get pods -l app.kubernetes.io/name=metrics-server \
  -o 'custom-columns=READY:.status.containerStatuses[*].ready,IMAGE:.spec.containers[*].image'
kubectl get --raw /apis/metrics.k8s.io/v1beta1/nodes
```

Look for a ready Pod with `v0.8.1` and a recent metrics timestamp. Kubernetes can replace the Pod while keeping the same Deployment and Service. [See the recorded update](../../runs/core-package-update/metrics-server-3.13.0/README.md).

## Other starting points

<details>
<summary>What about the installer plugin?</summary>

### Install the plugin

Core `cub package` handles the upgrade above. The optional plugin adds live checks for specific installations. Our [earlier image-only trial](https://github.com/confighub/helm-expt/blob/main/runs/metrics-server-image-update/3.13.0-default/receipt.json) used the older package named `metrics-server-metrics-server`. Its shortcut can skip setup for that patch. It does not recognize the current `metrics-server-helm` record.

For the optional checks below, install the plugin and set `cluster` to your Kubernetes context.

```sh
cub plugin install confighub/installer@v0.7.2
cluster=my-cluster
```

</details>

<details>
<summary>I use NGINX, Flux or Argo CD</summary>

### Check a web app

For NGINX, the [optional plugin](#install-the-plugin) can check the image **and the page it serves**. Use the installed package name and version, the Service name, the new image pinned by digest, and the SHA-256 of a response you already trust. This check supports a default preset with a single ready backend and one matching Deployment container.

```sh
cub installer check "$package" --space "$space" --kube-context "$cluster" \
  --set-image "$repository=$pinned_image" --http-service "$service" \
  --expect-body-sha256 "$expected_sha256"
```

The default request is `GET /` on port 80. Use `--http-path` or `--http-port` for a different endpoint.

If the expected page comes from the requested image, you’re done. For a directly managed package, review its source and saved settings before using `cub package install` in its Space. If Flux or Argo CD owns delivery, change its source and let it reconcile. [NGINX trials with Flux and Argo CD](../../runs/installer-release-verification/v0.7.1/README.md).

</details>

<details>
<summary>I supply my own Metrics Server certificate</summary>

### Read trust evidence separately

This [plugin check](#install-the-plugin) applies only to the older `metrics-server-metrics-server` 3.13.0 package with the `external-tls-ca` preset. Confirm its name with `cub package show` first.

```sh
cub installer check metrics-server --space "$space" --kube-context "$cluster" --json
```

Read `found`, `decision` and `next`. The check opens a fresh TLS connection
to one backend of the registered Service, using the Service DNS name and
the CA in the live APIService. It needs permission to read the serving
Secret and port-forward to a Pod.

| Decision | What to do next |
| --- | --- |
| `serving-ca-mismatch` | Confirm the CA rotation with the certificate owner. If it was intended, supply the trusted CA as base64-encoded PEM in `apiServiceCaBundle`, deliver the resulting `APIService.spec.caBundle`, and check again. |
| `serving-hostname-mismatch` | Check the registered Service name and use a certificate valid for its DNS name. |
| `missing-serving-secret` or `incomplete-serving-secret` | Restore the expected serving Secret with both `tls.crt` and `tls.key` in the selected namespace. |
| `target-unavailable` | Check the context, connectivity and read permissions. The Secret’s presence is still unknown. |

When `found` confirms a verified handshake, `decision` stays `inspect`.
Trust is verified for that backend. An image change on this preset still
requires review, and the install command stops before writing. To check
that the aggregated API also serves current metrics, read
`kubectl get --raw /apis/metrics.k8s.io/v1beta1/nodes` and inspect the
sample timestamp. [Released-plugin trial](../../runs/installer-release-verification/v0.7.2/README.md)

</details>

<details>
<summary>I have Helm files and want to review a change</summary>

## Assess an image change for your own app

Suppose you ask an agent to pin the cert-manager controller image. In our trial one proposal also added a CPU request of `150m`. That affects where Kubernetes can schedule the Pod. Hold that proposal until you decide whether you want the extra change.

### Compare the files locally

Use the installed setup output or released manifests as your baseline. If the app has never been installed, render both proposals with the same release name and namespace. Write down the Deployment, container and image digest you asked for.

```sh
before=./before.yaml
candidate=./candidate.yaml
review_dir="$(mktemp -d)"
cub config diff "$before" "$candidate" --json --exit-code --out "$review_dir/assessment-diff.json"
```

Open the new report. Exit 0 means the files compare equal. Exit 1 with a fresh report means they differ. An error without a report leaves the comparison incomplete.

1. **Check the baseline.** Match `before.sha256` to the trusted file hash if you have one. A sample render can demonstrate a difference. An installed-state claim needs the actual installed baseline.
2. **Read every entry in `changes`.** Expand any lists. For an image pin, check the exact container and new digest. Call out any other field, object addition or removal.
3. **Decide.** If the only edit matches the request, the file review is complete. If something else changed, separate it or ask the owner to approve it. The report’s `notChecked` section lists what still needs other evidence.

</details>

<details>
<summary>I want my assistant to check the change</summary>

### Give an assistant the same assessment

```text
Can I update this app without reinstalling it? Ask me which image I want,
which ConfigHub Space holds the app, and which Kubernetes context to check.
Read the package record with cub package show. Compare the saved image
with the live Pod if you have access. Tell me what is running and
whether to update, wait for delivery, or stop. Explain any missing evidence.
Leave the installation unchanged.

If I only have manifest files, compare them locally. Show the image change I
asked for and anything else that changed. Tell me what still needs checking
on the cluster.
```

</details>

<details>
<summary>Walk through the NGINX Helm example from start to finish</summary>

## Set up the pinned tooling

For the local comparison, [install cub](https://docs.confighub.com/get-started/setup/#install-the-cli) and add the Workshop plugin:

```sh
cub plugin install confighub/cub-workshop@v0.6.61
```

Use Helm if you need to render the chart. The first pull of a chart needs registry access. The two NGINX comparison files are already in this repository. The walkthrough uses the retained Bitnami NGINX chart 24.0.2. Substitute your chart, values and namespace when you try it on your own app.

You can render, compare and edit locally. Sign in when you want ConfigHub to keep the result. The managed example uses a cub version with the `--unit-annotation` upload flag. [Setup details](./workshop-adapt-guide.md#prerequisites-and-setup) · [Historical CLI trial](./live-run-log-2026-10-08.md)

## 1. Render your chart and see what it needs

**What will Helm create, and what must already exist?** Render with the
release name, namespace, and values you plan to use. Then check the rendered
objects for prerequisites the chart expects the destination to supply.

```sh
helm template nginx oci://registry-1.docker.io/bitnamicharts/nginx --version 24.0.2 --namespace nginx --values examples/byo-helm-values/reviewed-values.yaml --output-dir ./rendered
```

Helm writes separate files. Combine them into one YAML stream for the
Workshop checker and keep the directory for step 4.

```sh
find ./rendered -name '*.yaml' | sort | while read -r f; do echo '---'; cat "$f"; done > ./rendered-nginx.yaml
cub config check ./rendered-nginx.yaml
```

**Look for** exit `0` and five objects in the `nginx` namespace: a Deployment,
NetworkPolicy, PodDisruptionBudget, Service, and ServiceAccount. The report
lists `nginx` as a namespace that must already exist. The counters for CRDs,
hooks, setup Jobs, and admission webhooks that need certificates are zero.
[Retained object list](../../data/byo-helm-values-review/review.yaml)

The Deployment also expects the `ai-provider-credentials` Secret through
`envFrom`. Check that dependency separately before delivery. The local
report does not establish whether the destination has the Secret, accepts
the objects, or supplies the APIs they need.
[Recorded target facts](../../data/config-workshop-command-contract/helm/promoted-workshop-result.json)

## 2. See exactly what your AI changed

You asked for three NGINX replicas and a way to read an API key. The proposed values also made the Service public and put the key in the Deployment. The reviewed version keeps the Service internal and reads the key from a Secret.

```sh
cub config diff data/byo-helm-values-review/proposed-render.yaml data/byo-helm-values-review/reviewed-render.yaml --summary
```

Look for **2 changed, 3 unchanged**.

**Did the proposal change anything you did not expect?** Compare the original
proposal with the reviewed render. A values diff shows what someone changed
in the inputs. The object diff shows what the chart produced in response.

```sh
cub config diff data/byo-helm-values-review/proposed-render.yaml data/byo-helm-values-review/reviewed-render.yaml --json --exit-code --out byo-values-diff.json
```

**Look for** exit `1` with a JSON report, which means the files differ. Of the
five objects, the Deployment and Service changed. Three were unchanged.

Open `byo-values-diff.json` and follow the changes inside the container lists.
The Service moves from `LoadBalancer` to `ClusterIP`. The Deployment drops a
literal `AI_API_KEY` in favor of an `envFrom` Secret reference, pins the image
by digest, and adds an init container when the read-only root filesystem is
restored. One changed object can contain several decisions worth reviewing.
[Retained review](../../data/byo-helm-values-review/review.yaml)

For your own files, check every changed path against what you asked for.
Read `notChecked` in the output for limits such as schema validity and
protected-field preservation before deciding what to keep.

## 3. Adapt a field the chart does not expose

**Can you set the field in values first?** Test the value before editing
a rendered object. This example tries one key the chart reads and one it
doesn't.

```sh
cat > ./try-values.yaml <<'YAML'
podAnnotations:
  example.com/backup-policy: nightly
terminationMessagePolicy: FallbackToLogsOnError
YAML
cub config values oci://registry-1.docker.io/bitnamicharts/nginx --version 24.0.2 --values ./try-values.yaml
```

**Look for** `podAnnotations` marked `APPLIED` and
`terminationMessagePolicy` marked `IGNORED`. Set the annotation through values.
For the second setting, edit a copy of the render so Kubernetes can report
the failed container's last log lines when its termination message is empty.

```sh
cp ./rendered-nginx.yaml ./rendered-original.yaml
cp ./rendered-nginx.yaml ./rendered-adapted.yaml
```

In `rendered-adapted.yaml`, find the Deployment and add
`terminationMessagePolicy: FallbackToLogsOnError` to the container named
`nginx` under `spec.template.spec.containers`. Then compare the two copies.

```sh
cub config diff rendered-original.yaml rendered-adapted.yaml --json --out adapted-field-diff.json
```

**Look for** exit `0` and one `add` on the Deployment at
`/spec/template/spec/containers/nginx/terminationMessagePolicy`. Review any
extra path before keeping the edit. Compare future chart renders against
your adapted object so you can see if an upgrade would drop the change.
[Field restoration guide](./workshop-field-restore-guide.md)

## 4. Keep the reviewed objects and let your existing GitOps deliver them

**How can your team deliver the same objects it reviewed?** Save the reviewed
render in a ConfigHub Space and preview changes for the next environment.
Argo CD or Flux can deliver the reviewed release using your existing
controller. This example keeps the move 1 render in `./rendered`. The
annotation in these commands identifies that example's object set. For your
own app or the adapted render, use the exact objects you accepted and their
own digest.

Use an existing ConfigHub organization or start a local server. Starting
the server changes local state. With a server available, preview the upload.

```sh
cub server install
cub variant upload --dry-run --component byo-nginx-ai-values --variant reviewed --space byo-nginx-ai-values-24-0-2-reviewed --unit-annotation workshop.confighub.com/object-set-sha256=sha256:502d8c85470455fa4152f8d0abb9d1582552e830148e90335e9649cbfd42f397 ./rendered
```

**Look for** the objects the upload would retain. The upload skips Secret
objects, and the destination still needs `ai-provider-credentials`. If you
choose to retain the reviewed objects, repeat the upload without `--dry-run`.
Every Unit it writes gets the object-set annotation. Read the whole output:
`link FAILED` can appear even when the command exits `0`.
[Recorded upload and command details](./live-run-log-2026-10-08.md)

With the reviewed variant stored, create a staging variant if you want to
save one. Creation writes to ConfigHub. Promotion here is a preview.

```sh
cub variant create staging byo-nginx-ai-values-24-0-2-reviewed --space-pattern template:byo-nginx-ai-values-24-0-2-staging --environment Staging --unit-annotation workshop.confighub.com/object-set-sha256=sha256:502d8c85470455fa4152f8d0abb9d1582552e830148e90335e9649cbfd42f397
cub variant promote byo-nginx-ai-values-24-0-2-staging --dry-run -o mutations
```

In the recorded promotion, the preview lists two updates: replicas from
three to four and an `emptyDir` size limit. The stored data and revisions
stay in place during the preview. [Retained promotion proof](../../data/config-workshop-command-contract/live-promotion.md)

When a release target and its gates are ready, publish the reviewed release
and orient your controller to that source. Argo CD delivered the retained
base and staging release on separate clusters. Flux delivery of this exact
example remains untested.
[Release requirements](../../data/config-workshop-command-contract/command-map.json) ·
[Base delivery](../../data/byo-helm-values-deploy-proof/summary.md) ·
[Staging delivery](../../data/byo-helm-values-staging-deploy-proof/summary.md)

## Check your agent the same way every time

Ask the agent to predict the result before running a command, then compare
its answer with the report. Require the full object identity, such as
`apps/v1|Deployment|nginx|nginx`, and the exact changed paths. Have it open
container and other list entries when the report groups multiple edits.
[Workshop skill](../../skills/config-workshop/SKILL.md#say-what-you-expect-before-you-run-it)

## Give an assistant the whole path

```text
Follow the four moves in docs/user/workshop-byo-charts-guide.md for the NGINX
example. Run the local commands and save their outputs and exit codes. Report
the object identities and destination prerequisites. Open the full JSON diff
and check each changed path, including changes inside arrays. After adapting
the field, confirm that it is the only object change.

Stop before starting a server or writing to ConfigHub unless I approve that
action. If a server and the needed variants already exist, you can run the
read-only previews. Tell me what each preview would change and mark anything
you could not check.
```

## Know what this Guide does not settle

A render and a diff show the desired objects. A promotion preview shows the
proposed managed changes. To verify delivery on your destination, check its
required Secret and APIs, then observe the reconciled workloads and a real
request. [Verification lanes](./verification-lanes.md) ·
[Local NGINX receipt](../../runs/byo-helm-values-proof/receipt.yaml)

</details>

[View Markdown source](https://github.com/confighub/helm-expt/blob/main/docs/user/workshop-byo-charts-guide.md)
