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
supported (Level 2, all 6): 208
not yet supported: 6
variant-rich (enhancement, >1 variant): 144
```

## Per-criterion coverage (the 6 support criteria)

- `render_equivalent`: 214/214
- `behaviorally_complete`: 208/214
- `readable`: 214/214
- `usable`: 214/214
- `verifiable`: 214/214
- `honestly_scoped`: 214/214
- _enhancement_ `variant_complete`: 144/214  (not a support criterion)

## Gap by criterion (how many charts each one blocks)

- `behaviorally_complete`: 6

## Not yet supported (the work queue)

| Chart | Score | Missing support criteria |
| --- | ---: | --- |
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
