# Installer v0.7.1 recognizes a controller-delivered NGINX update

The released Darwin arm64 plugin was installed with `cub plugin install confighub/installer@v0.7.1`. Its SHA-256 matched the release asset. Both trials used the same installed executable.

| What happened | Flux | Argo CD |
| --- | --- | --- |
| Existing installation | The OCIRepository and Kustomization delivered the pinned 1.31.4-alpine image. | The OCI Application delivered the pinned 1.31.4-alpine image. |
| Request 1.31.6-alpine before delivery | Check directed the operator to the owning source. Install stopped. | Check directed the operator to the owning source. Install stopped. |
| Change the source | The operator edited the ConfigHub Deployment Unit, published the release and advanced the OCIRepository digest. | The operator edited the ConfigHub Deployment Unit, published the release and advanced the Application revision. |
| Repeat after delivery | The check verified the expected response and serving digest. Install returned “Already up to date.” | The check verified the expected response and serving digest. Install returned “Already up to date.” |

The CLI read the single ready NGINX Service backend. The independent observation read the Service before and after checking its Pod through EndpointSlice, Endpoints, ReplicaSet and Deployment identities. The Pod ran the requested digest and served the expected 896-byte page. The repeat preserved the five Unit revisions and hashes, controller release revision, Deployment generation, Service and serving Pod.

The package was assembled locally using the same verified CloudPirates chart archive and envelope as the [original qualification](../../controller-image-update/cloudpirates-nginx-0.16.12/README.md). Each OCI release was copied byte for byte to a registry reachable by its trial cluster. These two single-backend observations cover the managed HTTP repeat. Continuous availability and rollback require different evidence.

[Release identity](receipt.json) · [Flux commands and observations](flux.json) · [Argo CD commands and observations](argo.json)
