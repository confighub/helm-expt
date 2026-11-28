# ingress-nginx 4.15.1-r1: webhook certificate observed

These receipts record that the default base of `ingress-nginx:v4.15.1-r1` gets a working admission webhook when Argo CD syncs it:

- **lifecycle-operation-receipt.yaml**: the create and patch Jobs ran as Argo CD Sync hooks and succeeded.
- **secret-preflight-receipt.yaml**: the Secret `ingress-nginx-admission` exists with `ca`, `cert` and `key`, and the controller mounted it.
- **admission-webhook-observation-receipt.yaml**: the webhook's `caBundle` matches the Secret, the admission Service has a ready endpoint, and the webhook admits a valid Ingress and rejects an invalid one.

The raw output each check cites is in `observed/`. The run used a kind cluster with Kubernetes v1.35.0, delivered through ConfigHub and Argo CD.
