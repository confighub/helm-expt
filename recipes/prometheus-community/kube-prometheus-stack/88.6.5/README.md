# prometheus-community/kube-prometheus-stack 88.6.5 Proof

This is the promoted proof slice for the kube-prometheus-stack public Helm chart.

Variants:

- `default`: default stack with Grafana admin password bound as a generated fact; 125 Helm objects, 126 cub installer objects including Namespace.
- `no-crds`: CRDs disabled with Grafana admin password bound; 115 Helm objects, 116 cub installer objects including Namespace.
- `existing-secret`: Grafana admin credentials referenced from a target Secret; 124 Helm objects, 125 cub installer objects including Namespace.
- `aicr-eks-training`: the values the AICR v1.5.0 EKS training bundle supplies (examples/aicr/retained-bundles/eks-h100-training-kubeflow-v1-5-0/argocd-helm-bundle/007-kube-prometheus-stack/values.yaml): the operator and one Prometheus, with Grafana, Alertmanager, the exporters, the default rules, the CRDs and the admission webhook all off; 11 Helm objects, 12 cub installer objects including Namespace.

What this proves:

- regular Helm output is preserved by `cub installer setup`, plus the explained Namespace support object;
- default chart render becomes deterministic when grafana.adminPassword is bound before render;
- the no-crds variant deliberately removes the 10 Prometheus Operator CRDs;
- the existing-secret variant records monitoring/grafana-admin-credentials as a target fact instead of rendering admin credentials;
- the aicr-eks-training variant renders the values bytes the AICR v1.5.0 bundle's checksum list records;
- CRD lifecycle, admission webhook, generated Grafana credential, umbrella dependency, and cluster RBAC risks are visible as scan/gate findings instead of hidden Helm behavior.

Useful commands:

```sh
npm run aicr-nested-charts-coverage:generate -- --only kube-prometheus-stack@88.6.5
npm run aicr-nested-charts-coverage:verify -- --only kube-prometheus-stack@88.6.5
```
