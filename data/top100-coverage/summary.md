# Top-100 Coverage

This generated report applies the top-100 coverage contract to every maintained
chart. It shows where the corpus is complete and where the next work is
required.

## Summary

~~~text
charts: 122
covered: 20
partial: 102
average coverage: 85%
~~~

## Coverage By Item

| Item | Requirement | Pass | Todo | N/A |
| --- | --- | ---: | ---: | ---: |
| a | pinned chart version | 122 | 0 | 0 |
| b | reviewed named base variant | 122 | 0 | 0 |
| c | render parity receipt | 122 | 0 | 0 |
| d | pain report and quirk axes | 122 | 0 | 0 |
| e | facts declared | 122 | 0 | 0 |
| f | scan and production disposition | 20 | 102 | 0 |
| g | live witness or routed reason | 72 | 50 | 0 |
| h | catalog and site entry | 122 | 0 | 0 |

## Coverage By Bucket

| Bucket | Charts |
| --- | ---: |
| `try-from-public-catalog` | 20 |
| `needs-useful-variant` | 44 |
| `promote-after-review` | 32 |
| `limitation-decision-first` | 7 |
| `not-ready` | 19 |

## Lowest Coverage Rows

| Chart | Coverage | Bucket | Next action |
| --- | ---: | --- | --- |
| `aqua/trivy-operator@0.39.0` | 75% | `promote-after-review` | run catalog promotion review |
| `argo-cd/argo-events@2.5.1` | 75% | `promote-after-review` | run catalog promotion review |
| `argo-cd/argo-rollouts@2.44.2` | 75% | `promote-after-review` | run catalog promotion review |
| `autoscaler/cluster-autoscaler@9.61.0` | 75% | `promote-after-review` | run catalog promotion review |
| `aws-controllers-k8s/ec2-chart@1.28.0` | 75% | `not-ready` | review chart analysis and create a recipe candidate |
| `aws-controllers-k8s/eks-chart@1.29.2` | 75% | `not-ready` | review chart analysis and create a recipe candidate |
| `aws-controllers-k8s/iam-chart@1.14.0` | 75% | `not-ready` | review chart analysis and create a recipe candidate |
| `aws-ebs-csi-driver/aws-ebs-csi-driver@2.70.0` | 75% | `needs-useful-variant` | add at least one user-shaped variant before catalog promotion |
| `cloudnative-pg/cloudnative-pg@0.30.0` | 75% | `needs-useful-variant` | add at least one user-shaped variant before catalog promotion |
| `cloudpirates/nginx@0.16.23` | 75% | `needs-useful-variant` | add at least one user-shaped variant before catalog promotion |
| `cloudpirates/rabbitmq@0.22.0` | 75% | `not-ready` | review chart analysis and create a recipe candidate |
| `cloudpirates/redis@0.42.11` | 75% | `not-ready` | review chart analysis and create a recipe candidate |
| `coredns/coredns@1.50.8` | 75% | `needs-useful-variant` | add at least one user-shaped variant before catalog promotion |
| `dex/dex@0.24.0` | 75% | `needs-useful-variant` | add at least one user-shaped variant before catalog promotion |
| `dra-driver-nvidia/dra-driver-nvidia-gpu@0.5.1` | 75% | `not-ready` | review chart analysis and create a recipe candidate |

## Files

| File | Use |
| --- | --- |
| [contract.md](./contract.md) | Human-readable definition of covered. |
| [coverage.csv](./coverage.csv) | One row per top-100 chart with item statuses and evidence paths. |
| [work-queue.md](./work-queue.md) | Human-readable queue for the remaining 80 partial rows. |
| [work-queue.csv](./work-queue.csv) | Spreadsheet queue: promotion review, user-shaped variants, and limitation decisions. |
| [decisions-needed.md](./decisions-needed.md) | Human decision memos for limitation-decision rows. |

Regenerate:

~~~sh
npm run top100:coverage
npm run top100:coverage:verify
~~~
