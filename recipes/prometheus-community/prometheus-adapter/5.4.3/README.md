# prometheus-community/prometheus-adapter 5.4.3 Proof

This is the exact-artifact ConfigHub component package for prometheus-adapter@5.4.3. prometheus-adapter answers the Kubernetes custom metrics API from Prometheus queries, so a HorizontalPodAutoscaler can scale on them.

Variants:

- `default`: chart defaults, rendered for a cluster that serves apiregistration.k8s.io/v1; 11 Helm objects, 12 cub installer objects including Namespace.
- `apiservice-v1-capability`: chart defaults, the same as the default base; kept so an install that chose this base in 5.3.0 keeps upgrading; 11 Helm objects, 12 cub installer objects including Namespace.
- `cluster-metrics-readonly`: chart defaults, the same as the default base; kept so an install that chose this base in 5.3.0 keeps upgrading; 11 Helm objects, 12 cub installer objects including Namespace.
- `aicr-eks-training`: the values the AICR v1.5.0 EKS training bundle supplies (examples/aicr/retained-bundles/eks-h100-training-kubeflow-v1-5-0/argocd-helm-bundle/018-prometheus-adapter/values.yaml): the chart's default rules replaced by six custom metrics and three external metrics for GPUs, the Prometheus address set to http://kube-prometheus-prometheus, the custom metrics role narrowed to six named pod metrics, resource requests and limits set, and the pod tolerating every taint; 14 Helm objects, 15 cub installer objects including Namespace.

What this proves:

- the version-specific upstream artifact and SHA are locked, and a moved tag fails the check instead of changing the entry;
- every base renders deterministically and the installer package preserves the rendered object set;
- retention here does not imply publication, live convergence, or production support.

Useful commands:

```sh
npm run aicr-nested-charts-coverage:generate -- --only prometheus-adapter@5.4.3
npm run aicr-nested-charts-coverage:verify -- --only prometheus-adapter@5.4.3
```
