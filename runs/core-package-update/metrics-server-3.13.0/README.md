# Update Metrics Server with core cub

The existing Deployment and Service stayed in place when the image moved from v0.8.0 to v0.8.1. The replacement Pod served fresh node metrics. [Before, after and repeat observations](receipt.json)

The trial used cub v0.11.33, a disposable ConfigHub v0.11.1 server and a single-node kind v1.35.0 cluster. It used the default base of the published Workshop package. The initial installation used a preconfigured direct release target.

```sh
ref=oci://ghcr.io/confighub/workshop-packages/metrics-server-helm:v3.13.0
space=core-metrics
cub package install "$ref" --space "$space" --namespace kube-system \
  --target trial-targets/direct --non-interactive
cub package show --space "$space"
cub unit data --space "$space" metrics-server
```

After publishing and delivering the initial release, the operator requested the new image in the same Space.

```sh
image=registry.k8s.io/metrics-server/metrics-server
cub package install "$ref" --space "$space" --reuse --set-image "$image=$image:v0.8.1"
```

- Core cub loaded the saved installation and rendered ten manifests. Only the application image changed in the saved Deployment. ConfigHub also updated its installation record. Nine other Units stayed unchanged.
- The operator published a second Space release, verified the OCI manifest and layer digests, and applied the released files to the same cluster. Only the Deployment file differed between the two releases.
- The Deployment rolled out a new Pod. Its running image digest changed. The metrics API returned a sample timestamped after that Pod started.
- Repeating the image command rendered the package again. All eleven Unit IDs, revisions and data hashes matched the previous observation. There was no third delivery.

The installer plugin was absent from the isolated CLI configuration. The [earlier plugin trial](../../metrics-server-image-update/3.13.0-default/receipt.json) exercised a different package identity and skipped setup. The core command demonstrated reuse of an existing installation with a fresh render.
