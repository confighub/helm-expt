# Can the installed Metrics Server keep using its TLS setup after a CA rotation?

When the serving certificate moves to a new CA, the aggregated Kubernetes API must trust that CA. The Metrics Server image can stay in place. This trial used chart 3.13.0, the external-tls-ca preset, installer v0.7.0 and a disposable single-node cluster.

## What the operator saw

The live collector passed even with stale trust. A fresh TLS connection to the Service using its DNS name failed with the installed CA and succeeded with the new one. A warm metrics connection still worked. After requesting a reconnect to this Service in the trial cluster, the metrics query returned `ServiceUnavailable` while the APIService still reported `Available=True`. The trial also annotated the APIService to request a status recheck.

Passing the new CA to setup changed one field in one of ten objects, `APIService.spec.caBundle`. Applying that APIService restored node metrics with a newer sample. The Deployment stayed at generation 1, and the Pod, Service and APIService kept their UIDs. [Live observations](receipt.json)

## Repeat the observation

1. Supply a TLS Secret named `metrics-server-tls` in `kube-system`. Use a serving certificate valid for `metrics-server.kube-system.svc`. Set `apiServiceCaBundle` to the base64-encoded PEM for its issuing CA. Enable the package collector with `TARGET_FACT_CHECK_MODE=live` and run `cub installer setup` with the external-tls-ca base. Apply the rendered manifests in a disposable cluster.
2. Read node metrics through `kubectl get --raw /apis/metrics.k8s.io/v1beta1/nodes`. Check the APIService's Available condition. Record the serving Pod, Deployment, Service and APIService identities.
3. Rotate the existing Secret to a new serving certificate and private key issued by a different CA for the same service name. Keep the installed CA bundle. Rerun setup with `--reuse` and compare every rendered manifest to the baseline. Wait for the projected certificate to take effect. Use a Service port-forward and a fresh TLS handshake with hostname verification against each CA. Record a warm metrics read, reconnect in the disposable cluster, and record the condition and the new metrics read.
4. Run setup with the new `--input apiServiceCaBundle`. Diff the ten manifests, deliver the changed APIService and repeat the metrics query. Check whether a newer node metrics sample is served and whether the Pod or Deployment changed.
5. Point a separate live setup at an unreachable test API endpoint. The collector exits before rendering. Its error mentions a missing Secret. The connection error from an independent read establishes that the Secret's presence is unknown.

The direct-apply trial deliberately exposed a trust mismatch. It tests recovery with one APIService change. A planned rotation with overlapping trust and uninterrupted service would require a separate trial. Keep private keys and kubeconfigs outside the receipts.

## Installer diagnosis

A second live trial used the build from [installer PR #124](https://github.com/confighub/installer/pull/124). The explicit check identified a CA mismatch, an incorrect Service hostname, a missing serving Secret and an unreachable target. After the correct CA was delivered, the check verified the serving certificate on a fresh connection. The same install request assessed the target and stopped before any ConfigHub Unit changed. The external TLS preset still requires review before an image update. [Commands and results](installer-trust-check.json)

The [released v0.7.2 replay](../../installer-release-verification/v0.7.2/README.md) repeats the check and install requests with the public plugin and adds a Secret missing its private key.
