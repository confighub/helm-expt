# kubeflow/kubeflow-trainer 2.4.0 Proof

This is the exact-artifact ConfigHub component package for kubeflow-trainer@2.4.0. Kubeflow Trainer runs distributed training jobs from TrainJob custom resources. The chart installs the trainer controller manager and, as a subchart, the JobSet controller, with five CRDs, their RBAC, Services, ConfigMaps, four webhook configurations and two empty webhook certificate Secrets.

Variants:

- `default`: chart defaults; 37 Helm objects, 38 cub installer objects including Namespace.
- `aicr-eks-training-v1-5-0`: the values the AICR v1.5.0 EKS training bundle supplies (examples/aicr/retained-bundles/eks-h100-training-kubeflow-v1-5-0/argocd-helm-bundle/012-kubeflow-trainer/values.yaml): the full name set to kubeflow-trainer, the manager given resource requests and limits and a container security context, the manager and the JobSet controller tolerating every taint, and JobSet's Prometheus monitoring on. The acceleratedNodeSelector and acceleratedTolerations keys are not defined in the chart's values.yaml; 40 Helm objects, 41 cub installer objects including Namespace.

What this proves:

- the version-specific upstream artifact and SHA are locked, and a moved tag fails the check instead of changing the entry;
- every base renders deterministically and the installer package preserves the rendered object set;
- retention here does not imply publication, live convergence, or production support.

Useful commands:

```sh
npm run aicr-nested-charts-coverage:generate -- --only kubeflow-trainer@2.4.0
npm run aicr-nested-charts-coverage:verify -- --only kubeflow-trainer@2.4.0
```
