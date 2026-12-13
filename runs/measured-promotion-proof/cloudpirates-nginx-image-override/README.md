# Keep a pinned NGINX image or follow the next chart default

Both variants started on CloudPirates NGINX chart 0.16.1 with the same protected 1.31.4-alpine image. The base used the chart default, 1.31.3-alpine. Upstream chart 0.16.12 supplied a new default, 1.31.6-alpine, and set the Deployment revision history limit to 10. The two variants shared that base and used separate namespaces.

| After promotion to chart 0.16.12 | Keep the pin | Follow upstream |
| --- | --- | --- |
| Image protection at promotion | Protected | Removed before promotion |
| NGINX in the serving container | 1.31.4 | 1.31.6 |
| Pod compared with the baseline | Same UID | Replacement UID |
| Service response | Expected 896-byte welcome page | Same expected page |

## What the operator did

1. Pull both chart versions and render each with the same release name, namespace and default values. Upload the older render with `cub variant upload` and create two downstream Spaces with `cub variant create`. In both, edit the existing Deployment Unit to the same pinned image and protect the named container image field with `cub unit set-protection`.
2. Publish and directly deliver each baseline Space release. Confirm the pinned runtime image and page through each Service. [Keep baseline](baseline-nginx-keep.json) · [Follow baseline](baseline-nginx-follow.json)
3. Upload the newer chart render to the common base. Preview the follow variant while its pin is still protected, then unprotect just its image field. Removing protection leaves the running image in place. Applying the old preview returned HTTP 412. All three Unit revisions and data hashes matched their values before the rejected call. [Upgraded base](upgraded-base.json) · [Stale plan refusal](stale-preview.json)
4. Preview each variant again with `cub variant promote <space> --dry-run -o json` and pass its returned Plan to `cub variant promote <space> --expected-plan <plan>`. Keep recorded a protected-field conflict on the image and took the other changes. Follow took the upstream image with no hand edit to its digest. Publish, verify and directly apply each resulting release. [Keep promotion](promoted-nginx-keep.json) · [Follow promotion](promoted-nginx-follow.json)

## How the running digest was checked

Both Deployments carried the chart's 1.31.6 application label. The Service response was also identical on both routes. To identify the executable, the trial checked that each Service's EndpointSlice and Endpoints selected the same single ready Pod before and after fetching the page. It traced that Pod through its ReplicaSet to the original Deployment, and matched the Deployment's ConfigHub origin to the promoted Unit revision.

The node reported the OCI index digest for the serving container. For each index, the trial verified the linux/arm64 manifest digest and matched its image config digest to the container runtime's readback. Running `nginx -v` inside each serving Pod independently confirmed the two versions. The receipt retains the full digests, chart archive identities and readbacks. [Receipt](receipt.json)
