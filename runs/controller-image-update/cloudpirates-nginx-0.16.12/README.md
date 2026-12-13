# Update the NGINX image through Flux or Argo CD

Both controllers delivered NGINX 1.31.6-alpine to an existing Service. The installer build from [installer PR #123](https://github.com/confighub/installer/pull/123) then verified the running digest and expected HTTP page and reported “Already up to date.” Released installer v0.7.0 reported `trace-owner` and exited 1 on repeat.

| Trial order | Controller and source | Patched OCI manifest (prefix) | Repeat with the tested build |
| --- | --- | --- | --- |
| 1 | Flux OCIRepository and Kustomization, both Ready | `4b7321dd5e66` | Verified, exit 0 |
| 2 | Argo CD Application, Synced and Healthy | `b4bdaae4a7ce` | Verified, exit 0 |

## What ran

1. Run each controller in its own kind cluster and ConfigHub Space. Start with CloudPirates NGINX chart 0.16.12. Render it with Helm for the target namespace, using a local installer package assembled from the Catalog's 0.16.1 default envelope. Run installer setup and upload once, with the same 1.31.4-alpine pin used in the [base promotion trial](../../measured-promotion-proof/cloudpirates-nginx-image-override/README.md).
2. Publish the four application Units as a ConfigHub release. Copy its OCI manifest and blobs byte for byte to a cluster-reachable registry. Set the Flux OCIRepository digest or Argo CD Application target revision to that manifest digest. Wait for reconciliation and verify the baseline Service.
3. Request the 1.31.6-alpine digest with the released installer. It directs the operator to the owning source. Change the image in the ConfigHub Deployment Unit, publish the next release and advance the controller's source digest. The controller updates the workload. The Deployment and Service retain their UIDs and the replacement Pod serves the new image.
4. Read the ready EndpointSlice and Endpoints addresses, match the single backend Pod UID to the Deployment through its ReplicaSet, and read its runtime image ID. Fetch the page through the Kubernetes Service proxy and repeat the backend lookup. Both routes returned the expected 896 bytes from the intended image.
5. Run the same explicit check and repeat install with v0.7.0, then with the candidate. The JSON files contain the exact commands, exit codes, output and surrounding observations. The candidate repeat left the serving Pod UID, Deployment generation, controller revision and every Unit revision and data hash unchanged.

This qualifies the default preset with a single ready HTTP backend, two digest-pinned images and the recorded page hash. The operator advanced the controller source in both trials. A repeat can verify the current state with the tested build. The observed result does not establish automatic promotion, uninterrupted traffic during the rollout, or rollback.

## Check the receipts

From the repository root, run:

```sh
node runs/controller-image-update/cloudpirates-nginx-0.16.12/verify.mjs
```

[Inputs and installer identities](receipt.json) · [Flux observations](flux.json) · [Argo CD observations](argo-cd.json)
