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
charts: 238
supported (Level 2, all 6): 224
not yet supported: 14
variant-rich (enhancement, >1 variant): 161
```

## Per-criterion coverage (the 6 support criteria)

- `render_equivalent`: 238/238
- `behaviorally_complete`: 232/238
- `readable`: 230/238
- `usable`: 238/238
- `verifiable`: 238/238
- `honestly_scoped`: 238/238
- _enhancement_ `variant_complete`: 161/238  (not a support criterion)

## Gap by criterion (how many charts each one blocks)

- `readable`: 8
- `behaviorally_complete`: 6

## Not yet supported (the work queue)

| Chart | Score | Missing support criteria |
| --- | ---: | --- |
| `argo-cd/argo-cd@10.21.2` | 5/6 | readable |
| `argo-cd/argo-rollouts@2.44.3` | 5/6 | readable |
| `bitnami/memcached@8.8.12` | 5/6 | readable |
| `bitnami/nginx@25.2.23` | 5/6 | readable |
| `bitnami/postgresql@19.0.0` | 5/6 | readable |
| `cloudpirates/rabbitmq@0.22.1` | 5/6 | readable |
| `cloudpirates/redis@0.42.16` | 5/6 | readable |
| `coredns/coredns@1.50.10` | 5/6 | readable |
| `external-secrets/external-secrets@2.10.0` | 5/6 | behaviorally_complete |
| `external-secrets/external-secrets@2.15.0` | 5/6 | behaviorally_complete |
| `external-secrets/external-secrets@2.5.0` | 5/6 | behaviorally_complete |
| `external-secrets/external-secrets@2.7.0` | 5/6 | behaviorally_complete |
| `external-secrets/external-secrets@2.8.0` | 5/6 | behaviorally_complete |
| `jetstack/cert-manager@v1.20.2` | 5/6 | behaviorally_complete |

## Notes

- **Supported (Level 2)** = the 6 criteria above all pass: render-equivalent · quirks accounted (pain report,
  no unknown/unhandled) · readable · usable · verifiable · honestly scoped. Quirks left as
  `needs-operator-decision` are *disclosed*, not silent — the human-review residue, tracked per chart in
  `helm-pain-report.yaml`; they do not block Level-2 support.
- **`variant_complete` is an ENHANCEMENT for the Level-2 model report.** A default-only chart can have a
  complete model for its declared scope, but it is not fully live-supported for unbuilt or undeclared
  main choices. Once a non-default choice is declared supported, it must get its own lane evidence.
- Re-run `npm run completeness:generate` after any chart's pain report, receipts, or catalog-status change.
