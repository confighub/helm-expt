# Model Support Report (Level 2)

Generated from recipe / pain-report / receipt / catalog-status artifacts. A chart is **supported (Level 2)**
when all 6 support criteria pass — every Helm quirk modeled or explicitly disclosed (`needs-operator-decision`
/ `blocked` are honest dispositions, not gaps).

This is a model-support report, not the whole live outcome. Full chart-choice support still needs the
outcome coverage: Helm-equivalence, ConfigHub proof, local live observation, ConfigHub OCI/Argo or Flux,
and live Helm-vs-ConfigHub parity for each supported default or declared main choice.

**Variant richness is a separate enhancement metric** until a choice is declared supported. Once declared
supported, that choice must be tracked as its own chart-recipe-variant row in `data/lane-test-matrix/`.

## Headline

```text
charts: 214
supported (Level 2, all 6): 186
not yet supported: 28
variant-rich (enhancement, >1 variant): 144
```

## Per-criterion coverage (the 6 support criteria)

- `render_equivalent`: 214/214
- `behaviorally_complete`: 208/214
- `readable`: 192/214
- `usable`: 214/214
- `verifiable`: 214/214
- `honestly_scoped`: 214/214
- _enhancement_ `variant_complete`: 144/214  (not a support criterion)

## Gap by criterion (how many charts each one blocks)

- `readable`: 22
- `behaviorally_complete`: 6

## Not yet supported (the work queue)

| Chart | Score | Missing support criteria |
| --- | ---: | --- |
| `argo-cd/argo-cd@10.20.9` | 5/6 | readable |
| `argo-cd/argocd-image-updater@1.5.1` | 5/6 | readable |
| `aws-controllers-k8s/eks-chart@1.29.0` | 5/6 | readable |
| `aws-ebs-csi-driver/aws-ebs-csi-driver@2.69.0` | 5/6 | readable |
| `bitnami/memcached@8.8.10` | 5/6 | readable |
| `bitnami/mongodb@20.0.26` | 5/6 | readable |
| `bitnami/nginx@25.2.22` | 5/6 | readable |
| `bitnami/postgresql@18.12.33` | 5/6 | readable |
| `dra-driver-nvidia/dra-driver-nvidia-gpu@0.5.1` | 5/6 | readable |
| `external-secrets/external-secrets@2.10.0` | 5/6 | behaviorally_complete |
| `external-secrets/external-secrets@2.15.0` | 5/6 | behaviorally_complete |
| `external-secrets/external-secrets@2.5.0` | 5/6 | behaviorally_complete |
| `external-secrets/external-secrets@2.7.0` | 5/6 | behaviorally_complete |
| `external-secrets/external-secrets@2.8.0` | 5/6 | behaviorally_complete |
| `jetstack/cert-manager@v1.20.2` | 5/6 | behaviorally_complete |
| `jetstack/cert-manager@v1.20.5` | 5/6 | readable |
| `k8s-ephemeral-storage-metrics/k8s-ephemeral-storage-metrics@1.21.3` | 5/6 | readable |
| `kai-scheduler/kai-scheduler@v0.18.8` | 5/6 | readable |
| `kubeflow/kubeflow-trainer@2.4.0` | 5/6 | readable |
| `node-feature-discovery/node-feature-discovery@0.20.1` | 5/6 | readable |
| `nvidia/cluster-readiness-engine@v0.12.0` | 5/6 | readable |
| `nvidia/gpu-operator@v26.7.3` | 5/6 | readable |
| `nvidia/k8s-nim-operator@3.1.4` | 5/6 | readable |
| `nvidia/nodewright@v0.22.0` | 5/6 | readable |
| `nvidia/nvsentinel@v1.36.0` | 5/6 | readable |
| `prometheus-community/kube-prometheus-stack@88.6.5` | 5/6 | readable |
| `prometheus-community/prometheus-adapter@5.4.3` | 5/6 | readable |
| `prometheus-community/prometheus-operator-crds@31.0.1` | 5/6 | readable |

## Notes

- **Supported (Level 2)** = the 6 criteria above all pass: render-equivalent · quirks accounted (pain report,
  no unknown/unhandled) · readable · usable · verifiable · honestly scoped. Quirks left as
  `needs-operator-decision` are *disclosed*, not silent — the human-review residue, tracked per chart in
  `helm-pain-report.yaml`; they do not block Level-2 support.
- **`variant_complete` is an ENHANCEMENT for the Level-2 model report.** A default-only chart can have a
  complete model for its declared scope, but it is not fully live-supported for unbuilt or undeclared
  main choices. Once a non-default choice is declared supported, it must get its own lane evidence.
- Re-run `npm run completeness:generate` after any chart's pain report, receipts, or catalog-status change.
