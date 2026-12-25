# prometheus-community/kube-prometheus-stack 88.6.5

This package contains 4 ready-to-use preset configs:

- `default` includes the ten Prometheus Operator CRDs.
- `no-crds` leaves CRD ownership with the platform.
- `existing-secret` includes CRDs and references target-owned Grafana admin credentials.
- `aicr-eks-training` is the operator and one Prometheus with the AICR v1.5.0 EKS training values. It holds no CRDs and needs no admission-webhook setup. The cluster must have the ten CRDs first; the package carries them in `prerequisites/kube-prometheus-stack-lifecycle/default-crds.yaml`.


The first three presets carry the chart's real admission-webhook setup work. The package
includes the CRDs, the certificate creation and webhook patch Jobs, their
temporary RBAC, direct scripts, and a lifecycle action record under
`prerequisites/kube-prometheus-stack-lifecycle/`.

`cub installer setup` renders the checked Kubernetes objects. It does not
silently run the lifecycle actions. Use the generated public `try.sh`, or read `prerequisites/kube-prometheus-stack-lifecycle/README.md` and run the steps with your delivery system.

The hook image is pinned by digest. The generation receipt ties every packaged
route file to the locked upstream chart.
