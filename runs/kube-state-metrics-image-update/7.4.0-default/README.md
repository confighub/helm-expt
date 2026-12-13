# Patch kube-state-metrics and check that it still reports cluster changes

Chart 7.4.0 stayed installed while its exporter moved from v2.19.0 to v2.19.1. The released installer checked the Service endpoint and running image. A second observation tested the exporter itself. We scaled a separate Deployment from one to two replicas after the rollout and retrieved its new desired count from the patched exporter.

## Repeat the image check

Start with the default, single-replica package in a ConfigHub Space, delivered to the selected cluster. The Catalog uses an image tag. For this trial the initial setup pinned that same baseline image to the digest in the receipt using the existing `--set-image` option. Set `space` and `cluster` to your test Space and Kubernetes context.

```bash
repo=registry.k8s.io/kube-state-metrics/kube-state-metrics
next="$repo:v2.19.1@sha256:85108987d044b18a098126732f98602df408888c0f7d456241f5abefb9744bc1"
options=(prometheus-community-kube-state-metrics:7.4.0
  --space "$space" --kube-context "$cluster" --set-image "$repo=$next"
  --http-service kube-state-metrics --http-port 8080 --http-path /healthz
  --expect-body-sha256 565339bc4d33d72817b583024112eb7f5cdf3e5eef0252d6ec1b9c9a94e12bb3)
cub installer check "${options[@]}"
cub installer install "${options[@]}"
```

The expected response is the two bytes `OK`, as specified by the health handler in both upstream versions. The [receipt](receipt.json) links those implementations. A deliberately wrong checksum refused the write. With the correct checksum, install updated the existing Deployment Unit. Publish and deliver the release through the selected route, then repeat the same commands. The asserted result on this target was “Already up to date.”

## What changed on the target

| Observation | Before | After rollout | After repeating install |
| --- | ---: | ---: | ---: |
| Exporter Deployment generation | 1 | 2 | 2 |
| Exporter Unit revision | 2 | 3 | 3 |
| Desired replicas of the separate test Deployment, reported by the exporter | 1 | 2 | 2 |

The test read `kube_deployment_spec_replicas` for the same fixture UID through the Service's `/metrics` endpoint and compared it to the live Deployment spec. The exporter itself stayed at one replica. The [baseline](before.json), [refusal](after-refusal.json), [rollout](after.json) and [repeat](repeat.json) snapshots record the observed samples, serving Pod identities and installer record revisions.
