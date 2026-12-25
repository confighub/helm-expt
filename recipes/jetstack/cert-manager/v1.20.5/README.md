# jetstack/cert-manager v1.20.5 Proof

This is the promoted proof slice for the cert-manager public Helm chart.

Variants:

- `default`: cert-manager CRDs included; 48 Helm objects, 49 cub installer objects including Namespace.
- `crds-enabled`: cert-manager CRDs included, the same as default; 48 Helm objects, 49 cub installer objects including Namespace.
- `no-crds`: chart defaults, which leave the CRDs out; 42 Helm objects, 43 cub installer objects including Namespace.
- `aicr-eks-training`: the values the AICR v1.5.0 EKS training bundle supplies (examples/aicr/retained-bundles/eks-h100-training-kubeflow-v1-5-0/argocd-helm-bundle/006-cert-manager/values.yaml): the CRDs and a ServiceMonitor on, resource requests and limits set, and every pod tolerating every taint; 49 Helm objects, 50 cub installer objects including Namespace.

What this proves:

- regular Helm output is preserved by `cub installer setup`, plus the explained Namespace support object;
- default chart render is deterministic under the pinned Kubernetes capability profile;
- the default and crds-enabled variants render the six cert-manager CRDs, and the no-crds variant leaves them out;
- CRD lifecycle, admission webhook, Helm hook lifecycle, and cluster RBAC risks are visible as scan/gate findings instead of hidden Helm behavior.

Useful commands:

```sh
npm run aicr-nested-charts-coverage:generate -- --only cert-manager@v1.20.5
npm run aicr-nested-charts-coverage:verify -- --only cert-manager@v1.20.5
```
