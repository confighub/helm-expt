# Update the running NGINX image and keep the same page

Keep the `cloudpirates-nginx:0.16.1` default package and update its installed
image from NGINX 1.31.3-alpine to 1.31.4-alpine. This example uses the
[installer PR build](https://github.com/confighub/installer/pull/122), an
existing single-replica ConfigHub installation, read access to its cluster,
and permission to update its Deployment Unit.

The expected result is the 896-byte NGINX welcome page at `GET /`. Its checksum
comes from `/usr/share/nginx/html/index.html` in both pinned images. Use that
independent expectation when you ask the installer to check the live Service.

Set `space` and `cluster` to the ConfigHub Space slug and Kubernetes context
for the installation before running these commands.

```bash
image=docker.io/nginx
next="$image:1.31.4-alpine@sha256:db35bfc6b2951e7f8a72db5db120288c127ffaeeb4a6d4b95a26fead017d5913"
page=201cd1bf3d32e7f5fd8aa22c6de5370852fe03fb654ee22d345dd82f16a246a0
args=(cloudpirates-nginx:0.16.1 --space "$space" --kube-context "$cluster"
      --set-image "$image=$next" --http-service nginx --expect-body-sha256 "$page")
cub installer check "${args[@]}"
cub installer install "${args[@]}"
```

The first install checks the serving workload and page,
then updates its existing Unit. Publish the reviewed Space release and deliver
it through your normal route. In the trial the operator pulled the release by
digest and applied its four objects with kubectl.

Repeat the same install command after delivery. Look for “Already up to date.
The requested image is serving the expected HTTP page.” The running pod's
image digest identifies the executable. The chart still labels its app version
as 1.31.3.

The [live receipt](receipt.json)
includes the wrong-page refusal and observations before and after delivery.
