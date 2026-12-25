# nvidia/cluster-readiness-engine v0.12.0 Proof

This is the exact-artifact ConfigHub component package for cluster-readiness-engine@v0.12.0. The NVIDIA Cluster Readiness Engine is a controller that certifies GPU clusters by running training and communication workloads and reporting the nodes that fail.

Variants:

- `default`: chart defaults; 45 Helm objects, 46 cub installer objects including Namespace.
- `aicr-eks-training`: the values the AICR v1.5.0 EKS training recipe supplies (examples/aicr/retained-bundles/eks-h100-training-kubeflow-v1-5-0/argocd-helm-bundle/015-nvcre/values.yaml): the ServiceMonitor off, the manager image pinned by digest, and the manager tolerating every taint; 44 Helm objects, 45 cub installer objects including Namespace.

What this proves:

- the version-specific upstream artifact and SHA are locked, and a moved tag fails the check instead of changing the entry;
- every base renders deterministically and the installer package preserves the rendered object set;
- retention here does not imply publication, live convergence, or production support.

Useful commands:

```sh
npm run nvidia-gpu-stack-coverage:generate -- --only cluster-readiness-engine@v0.12.0
npm run nvidia-gpu-stack-coverage:verify -- --only cluster-readiness-engine@v0.12.0
```
