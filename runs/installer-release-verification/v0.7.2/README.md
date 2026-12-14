# Released Metrics Server trust diagnostics

This trial used the public v0.7.2 Darwin arm64 plugin for setup, upload, check and install. Its binary checksum matched the GitHub release checksum before and after the trial. The target was Metrics Server 3.13.0 with the external TLS preset on a disposable single-node cluster. [Release identity and command output](receipt.json)

| Target condition | Read-only decision |
| --- | --- |
| Original serving certificate trusted by the APIService | `inspect`, with a verified handshake |
| Serving Secret rotated to a different CA, installed CA unchanged | `serving-ca-mismatch` |
| Setup refreshed with the new CA, only the APIService delivered | `inspect`, with a verified handshake |
| Certificate signed by the trusted CA for a different DNS name | `serving-hostname-mismatch` |
| Serving Secret deleted | `missing-serving-secret` |
| Secret restored with a certificate but no private key | `incomplete-serving-secret` |
| Kubernetes context pointing at an unreachable API | `target-unavailable` |

Each check produced a report and exited 0. For each target condition the same image update request ran the assessment, printed the next action and exited 1. All eleven ConfigHub Unit revisions and data hashes remained unchanged. The check verifies one backend through a fresh TLS connection. The external TLS preset still requires review before an image change.

The [original CA rotation trial](../../metrics-server-image-update/3.13.0-external-tls-ca/README.md) separately measured the aggregated API serving fresh node metrics after recovery.
