EXPERIMENTAL

# Documentation Map

The public website is the starting point for people who want to use the project.
This directory holds the detailed guides and the evidence behind that site.

## Human Route

Use these pages in order for the shortest introduction.

| Page | Purpose |
| --- | --- |
| [Try Redis](https://confighub.github.io/helm-expt/site/try.html) | Inspect one checked package without a ConfigHub account, server, or Kubernetes cluster. |
| [Examples](https://confighub.github.io/helm-expt/site/testing.html) | Start from Helm, AICR, OCI, or YAML, then explore promotions, fleets, policy, and Apps. |
| [Catalog](https://confighub.github.io/helm-expt/site/charts/index.html) | Choose a tested starting configuration for a public Helm chart. |
| [Deployment](https://confighub.github.io/helm-expt/site/how-it-works.html) | Choose files, OCI, ConfigHub, Argo CD, Flux, or direct Kubernetes delivery. |
| [Docs](https://confighub.github.io/helm-expt/site/docs.html) | Find instructions for the current step. |
| [ConfigHub](https://confighub.github.io/helm-expt/site/confighub.html) | Save, change, approve, promote, and roll out reviewed configuration. |

The rest of this file is a reference index. You do not need to read it from top
to bottom. Most Markdown files in the repository are generated catalog, recipe,
package, test, or run records.

Each section groups documents by the question a reader arrives with rather than
by where the file happens to live, so the same document can appear under two
questions when it genuinely answers both. It never appears twice under one.

## User Guide Index

The manual user documentation, grouped by what a reader is trying to do. `user/README.md` keeps the serial reading order for anyone who would rather read it straight through.

### Start here

The shortest path from arriving to running something.

| Document | Purpose |
| --- | --- |
| [Guide design review](./planning/workshop-guide-design-review.md) | Comparable-page observations, Guide layout decisions, first-result improvements and validation boundaries. |
| [Agent configuration work plan](./planning/agent-configuration-work-plan.md) | Active plan for deterministic manual and agent configuration work, role discovery, composition, patches and rollout evidence. |
| [Stack manifest contract](./reference/stack-manifest-contract.md) | Public schema and manual or agent path for selecting parts, authoring a Stack, checking it and rendering local objects. |
| [../AGENTS.md](../AGENTS.md) | Working agreement for coding agents: who owns which surfaces, the gates every change runs, and the traps already paid for. |
| [../CATALOG.md](../CATALOG.md) | Generated chart catalog: charts first, recommended variants underneath. |
| [../README.md](../README.md) | Main user introduction: why the repo exists, what is proven, and how to try it. |
| [../WEBSITE_UX_TEST.md](../WEBSITE_UX_TEST.md) | Local static-site UX test runbook for walking a fresh user through the public website. |
| [choose-your-path.md](./user/choose-your-path.md) | Route picker for Helm, AICR, OCI, or YAML; local, anonymous, or managed use; and the official ConfigHub tutorial handoff. |
| [expected-results-and-clusters.md](./user/expected-results-and-clusters.md) | Practical guide for what users should see after each step, when they need a Kubernetes cluster, when to use kind or `cub cluster up`, and when npm verifiers are optional. |
| [first-run-walkthrough.md](./user/first-run-walkthrough.md) | Captured real serverless try-out (render → kubectl apply → running pod) with the honest namespace rough edge; tested-UX companion to try-now. |
| [offering.md](./user/offering.md) | Public offering overview: why visible Helm stages matter, what is free to try, and where managed ConfigHub workflows begin. |
| [try-now.md](./user/try-now.md) | Walkthrough capture and reference links behind the short public package exercise; the Helm-parity comparison now lives on Try Redis. |
| [tutorial-sequence.md](./user/tutorial-sequence.md) | Detailed repository proof sequence for Redis, variants, overlays, GitOps, and bulk operations; not the ConfigHub product tutorial. |
| [user/README.md](./user/README.md) | Serial reading order for the manual user docs. |
| [what-you-get.md](./user/what-you-get.md) | Compact product model: what ConfigHub adds around Helm output, what is proven, and what remains product work. |
| [why-this-exists.md](./user/why-this-exists.md) | Skeptical entry point: why this is more than a one-shot upload or GitOps import, and what the catalog/proof path adds. |
| [Walk the whole model once, with Redis](./user/workshop-redis-intro-guide.md) | The flagship intro Guide: one chart, Redis, walked through catalog, flattening, OCI, variants, promotion, policy, and stacks in one pass, marking which steps are free and local and which start `cub server`. |
| [Answer the ten questions Helm users ask](./user/workshop-helm-questions-guide.md) | The known path for a Helm user: ten questions, the pain point under each one, the local command that answers it, and the check you run on your agent. |
| [Answer the questions Timoni users ask](./user/workshop-timoni-guide.md) | The known path for a Timoni user: build the exact objects, check what they need, and see which lifecycle work has to travel with them, using the retained Redis and Flux All-In-One entries. |
| [Answer the questions plain Kubernetes YAML users ask](./user/workshop-yaml-guide.md) | The known path for a plain-YAML user: check what four files will install, compare two versions, and read why this base's lifecycle-route status is a recorded gap. |
| [Answer the questions AICR users ask](./user/workshop-aicr-guide.md) | The known path for an AICR user: compose an H100 training recipe's exact objects, compare versions, read the recorded accelerator-fit route, and see the component order and nested sources it carries. |
| [Answer the questions Kubara users ask](./user/workshop-kubara-guide.md) | The known path for a Kubara user: check what a generated platform contains, read its recorded CRD, secret, and bootstrap routes, and see why a fleet-wide placement is still the pending step. |
| [Can I update my app without reinstalling it?](./user/workshop-byo-charts-guide.md) | Check a running Metrics Server installation, patch its image and see when it is up to date. |
| [Compose a platform with an app](./user/workshop-compose-guide.md) | Complete local cub and assistant Guide: save, move, edit and refuse an incompatible API in the pinned Kubara/Argo/app selection. |
| [Make a stack from Catalog entries](./user/workshop-stack-from-catalog-guide.md) | Compose NVIDIA's gpu-operator, nvsentinel and cluster-readiness-engine entries into one local stack, check them together, swap one entry and check again, and read what the check leaves out. |
| [Test whether a Helm value changes the output](./user/workshop-values-guide.md) | Controlled local renders with a misspelled key, corrected key, transformation and retained comparisons. |
| [Harden Argo CD before production](./user/workshop-argocd-hardening-guide.md) | Turn security advice into a values variant of the Catalog's Argo CD base, check every key, compare it with the base, and keep it with a staging and production path. |
| [Review a chart upgrade](./user/workshop-upgrade-guide.md) | Pinned candidate comparison, unexpected replacement and a review packet that names missing promotion evidence. |
| [See what a gpu-operator upgrade changes](./user/workshop-gpu-operator-upgrade-guide.md) | Render three versions of NVIDIA's public gpu-operator chart with Helm. Compare a version upgrade, a patch upgrade and a driver version change field by field, and read what the diff leaves out. |
| [Review one change before it ships](./user/workshop-review-a-change-guide.md) | Take one image tag change to a small app with a dev and a prod environment. List the objects it affects in each environment with no account, then propose it in ConfigHub, see the gate refuse it, approve it, release it and read the record. |
| [Find hook and CRD work](./user/workshop-lifecycle-guide.md) | Render a hook without executing it, retain a served-API refusal, and complete the lifecycle checklist. |
| [Add a field and restore the source](./user/workshop-field-restore-guide.md) | Local cub and assistant Guide: preserve source bytes, inspect a label addition, detect an object replacement and restore an exact copy. |
| [Adapt and review a configuration](./user/workshop-adapt-guide.md) | Complete local cub and assistant Guide: retain an exact replica diff and detect an unexpected second change. |
| [Match a GPU workload to supplied facts](./user/workshop-match-guide.md) | Complete local cub and assistant Guide: retain candidate, mismatch and unknown results against illustrative Node inputs. |

### Worked examples

Complete journeys someone has already run end to end.

| Document | Purpose |
| --- | --- |
| [AI change review example](./demo/apps/ai-change-review.md) | A real AICR training object, an unsafe proposed change, the corrected candidate, and an honest receipt showing which checks and live steps did or did not run. |
| [AICR CPU starter example](./demo/aicr/cpu-starter.md) | Pull the public AICR configuration anonymously, reproduce and hash-check the seven-Application CPU starter, write a local OCI, then follow its ConfigHub and bounded kind proofs. No GPU, cloud account, or NGC key is needed for the first run. |
| [AICR GPU-node snapshot comparison](./demo/aicr/snapshot-diff.md) | Compare two observed GPU-node snapshots, bind each node to its intended networking profile, keep the exact review as files or OCI, and optionally retain it in ConfigHub without treating the review as deployable configuration. |
| [AICR platform variant parity](../data/aicr-platform-variant/summary.md) | One AI-proposed StorageClass change accepted only after object identities, affected Applications, and the exact changed field pass; one over-broad request refused with a receipt and no candidate. |
| [AICR H100 training example](./demo/aicr/eks-h100-training-kubeflow.md) | The retained EKS + H100 + Kubeflow entry: committed bundles and receipts, the digest-bound platform index, OCI round trip, ConfigHub upload, and the development-to-staging promotion. |
| [AICR v0.20.0 H100 training entry](./demo/aicr/eks-h100-training-kubeflow-v0-20-0.md) | Pull and inspect the newest retained EKS + H100 + Kubeflow source package and 17 exact Argo CD Applications, then see what changed from v0.19.0 and which ConfigHub, delivery, and runtime steps remain. |
| [AICR v1.0.0 H100 training entry](./demo/aicr/eks-h100-training-kubeflow-v1-0-0.md) | Read what NVIDIA's v1.0.0 release produces for the same EKS + H100 + Kubeflow choices: 17 exact Argo CD Applications, the plan, what changed from v0.20.0, and what has not been run for this version. |
| [AICR KServe NIM inference example](./demo/aicr/kserve-nim-inference.md) | The retained NIM-on-KServe entry: the Apache-2.0 nim-deploy KServe subtree at an exact commit, the digest-bound index with licensing-boundary refusal rules, and the first model profile described as data. |
| [AICR catalog overview](./demo/aicr/index.md) | The three AICR entry classes (training, inference, CPU starter), what exists against what is planned, the retained-versions discipline while upstream moves, and the config-plane-only boundary. |
| [AICR-native NIM inference example](./demo/aicr/eks-h100-inference-nim.md) | The platform-level inference entry generated by AICR itself with `platform: nim`, held next to the KServe entry, with the training-to-inference component diff and a direct comparison of the two inference sources. |
| [AICR a100-aks-training example](./demo/aicr/a100-aks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-aks-ubuntu-training example](./demo/aicr/a100-aks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-aks-ubuntu-training-kubeflow example](./demo/aicr/a100-aks-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-any example](./demo/aicr/a100-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-eks-training example](./demo/aicr/a100-eks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-eks-ubuntu-training example](./demo/aicr/a100-eks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-eks-ubuntu-training-kubeflow example](./demo/aicr/a100-eks-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-gke-cos-training example](./demo/aicr/a100-gke-cos-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-gke-cos-training-kubeflow example](./demo/aicr/a100-gke-cos-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-oke-training example](./demo/aicr/a100-oke-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-oke-ubuntu-training example](./demo/aicr/a100-oke-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR a100-oke-ubuntu-training-kubeflow example](./demo/aicr/a100-oke-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR aks example](./demo/aicr/aks.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR aks-inference example](./demo/aicr/aks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR aks-training example](./demo/aicr/aks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR aks-ubuntu example](./demo/aicr/aks-ubuntu.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR b200-any example](./demo/aicr/b200-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR b200-gke-cos-inference example](./demo/aicr/b200-gke-cos-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR b200-gke-cos-inference-dynamo example](./demo/aicr/b200-gke-cos-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 22 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR b200-gke-cos-training example](./demo/aicr/b200-gke-cos-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR b200-gke-cos-training-kubeflow example](./demo/aicr/b200-gke-cos-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR b300-any example](./demo/aicr/b300-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR b300-mk8s-ubuntu-inference-dynamo example](./demo/aicr/b300-mk8s-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 7 components resolved into 9 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR bcm example](./demo/aicr/bcm.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR bcm-inference example](./demo/aicr/bcm-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR bcm-training example](./demo/aicr/bcm-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR cks example](./demo/aicr/cks.md) | Mirrored from NVIDIA AICR's recipe catalog: 7 components resolved into 8 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR eks example](./demo/aicr/eks.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR eks-inference example](./demo/aicr/eks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR eks-training example](./demo/aicr/eks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR eks-ubuntu example](./demo/aicr/eks-ubuntu.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb10-nvke-ubuntu-inference example](./demo/aicr/gb10-nvke-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb10-nvke-ubuntu-inference-dynamo example](./demo/aicr/gb10-nvke-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb10-nvke-ubuntu-training example](./demo/aicr/gb10-nvke-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb10-nvke-ubuntu-training-kubeflow example](./demo/aicr/gb10-nvke-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-any example](./demo/aicr/gb200-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-eks-amazonlinux-inference example](./demo/aicr/gb200-eks-amazonlinux-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-eks-inference example](./demo/aicr/gb200-eks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-eks-training example](./demo/aicr/gb200-eks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-eks-ubuntu-inference example](./demo/aicr/gb200-eks-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-eks-ubuntu-inference-dynamo example](./demo/aicr/gb200-eks-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 20 components resolved into 23 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-eks-ubuntu-training example](./demo/aicr/gb200-eks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-eks-ubuntu-training-kubeflow example](./demo/aicr/gb200-eks-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-eks-ubuntu-training-slurm example](./demo/aicr/gb200-eks-ubuntu-training-slurm.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-gke-cos-inference example](./demo/aicr/gb200-gke-cos-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-gke-cos-inference-dynamo example](./demo/aicr/gb200-gke-cos-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 20 components resolved into 24 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-gke-cos-training example](./demo/aicr/gb200-gke-cos-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-gke-cos-training-kubeflow example](./demo/aicr/gb200-gke-cos-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-gke-cos-training-slurm example](./demo/aicr/gb200-gke-cos-training-slurm.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-nvke-ubuntu-inference example](./demo/aicr/gb200-nvke-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-nvke-ubuntu-inference-dynamo example](./demo/aicr/gb200-nvke-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-nvke-ubuntu-training example](./demo/aicr/gb200-nvke-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-nvke-ubuntu-training-kubeflow example](./demo/aicr/gb200-nvke-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-oke-inference example](./demo/aicr/gb200-oke-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-oke-training example](./demo/aicr/gb200-oke-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-oke-ubuntu-inference example](./demo/aicr/gb200-oke-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-oke-ubuntu-inference-dynamo example](./demo/aicr/gb200-oke-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-oke-ubuntu-training example](./demo/aicr/gb200-oke-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb200-oke-ubuntu-training-kubeflow example](./demo/aicr/gb200-oke-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-any example](./demo/aicr/gb300-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-eks-amazonlinux-inference example](./demo/aicr/gb300-eks-amazonlinux-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-eks-inference example](./demo/aicr/gb300-eks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-eks-training example](./demo/aicr/gb300-eks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-eks-ubuntu-inference example](./demo/aicr/gb300-eks-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-eks-ubuntu-inference-dynamo example](./demo/aicr/gb300-eks-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 20 components resolved into 23 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-eks-ubuntu-training example](./demo/aicr/gb300-eks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-eks-ubuntu-training-kubeflow example](./demo/aicr/gb300-eks-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-eks-ubuntu-training-slurm example](./demo/aicr/gb300-eks-ubuntu-training-slurm.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-generic-ubuntu-training example](./demo/aicr/gb300-generic-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-gke-cos-inference example](./demo/aicr/gb300-gke-cos-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-gke-cos-inference-dynamo example](./demo/aicr/gb300-gke-cos-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 22 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-gke-cos-training example](./demo/aicr/gb300-gke-cos-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-gke-cos-training-kubeflow example](./demo/aicr/gb300-gke-cos-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-mistral-ubuntu-training example](./demo/aicr/gb300-mistral-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 11 components resolved into 11 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-nvke-ubuntu-inference example](./demo/aicr/gb300-nvke-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-nvke-ubuntu-inference-dynamo example](./demo/aicr/gb300-nvke-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-nvke-ubuntu-training example](./demo/aicr/gb300-nvke-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-nvke-ubuntu-training-kubeflow example](./demo/aicr/gb300-nvke-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gb300-oke-ubuntu-training example](./demo/aicr/gb300-oke-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gke-cos example](./demo/aicr/gke-cos.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gke-cos-inference example](./demo/aicr/gke-cos-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR gke-cos-training example](./demo/aicr/gke-cos-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-aks-inference example](./demo/aicr/h100-aks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-aks-training example](./demo/aicr/h100-aks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-aks-ubuntu-inference example](./demo/aicr/h100-aks-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-aks-ubuntu-inference-dynamo example](./demo/aicr/h100-aks-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 22 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-aks-ubuntu-training example](./demo/aicr/h100-aks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-aks-ubuntu-training-kubeflow example](./demo/aicr/h100-aks-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-aks-ubuntu-training-slurm example](./demo/aicr/h100-aks-ubuntu-training-slurm.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-any example](./demo/aicr/h100-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-bcm-training example](./demo/aicr/h100-bcm-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-bcm-ubuntu-training example](./demo/aicr/h100-bcm-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-bcm-ubuntu-training-kubeflow example](./demo/aicr/h100-bcm-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-cks-ubuntu-training example](./demo/aicr/h100-cks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 7 components resolved into 8 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-amazonlinux-inference example](./demo/aicr/h100-eks-amazonlinux-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-amazonlinux-inference-dynamo example](./demo/aicr/h100-eks-amazonlinux-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-inference example](./demo/aicr/h100-eks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-training example](./demo/aicr/h100-eks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-ubuntu-inference example](./demo/aicr/h100-eks-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-ubuntu-inference-dynamo example](./demo/aicr/h100-eks-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 20 components resolved into 22 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-ubuntu-inference-nim example](./demo/aicr/h100-eks-ubuntu-inference-nim.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-ubuntu-training example](./demo/aicr/h100-eks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-ubuntu-training-kubeflow example](./demo/aicr/h100-eks-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-ubuntu-training-kueue example](./demo/aicr/h100-eks-ubuntu-training-kueue.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-eks-ubuntu-training-slurm example](./demo/aicr/h100-eks-ubuntu-training-slurm.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-gke-cos-inference example](./demo/aicr/h100-gke-cos-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-gke-cos-inference-dynamo example](./demo/aicr/h100-gke-cos-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 20 components resolved into 23 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-gke-cos-training example](./demo/aicr/h100-gke-cos-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-gke-cos-training-kueue example](./demo/aicr/h100-gke-cos-training-kueue.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-gke-cos-training-slurm example](./demo/aicr/h100-gke-cos-training-slurm.md) | Mirrored from NVIDIA AICR's recipe catalog: 20 components resolved into 22 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-kind-inference example](./demo/aicr/h100-kind-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-kind-inference-dynamo example](./demo/aicr/h100-kind-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-kind-training example](./demo/aicr/h100-kind-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-kind-training-kubeflow example](./demo/aicr/h100-kind-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-kind-training-kueue example](./demo/aicr/h100-kind-training-kueue.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h100-kind-training-slurm example](./demo/aicr/h100-kind-training-slurm.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h200-any example](./demo/aicr/h200-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h200-eks-inference example](./demo/aicr/h200-eks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h200-eks-training example](./demo/aicr/h200-eks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h200-eks-training-kubeflow example](./demo/aicr/h200-eks-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR h200-k0s-ubuntu-training example](./demo/aicr/h200-k0s-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR k0s example](./demo/aicr/k0s.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR k0s-training example](./demo/aicr/k0s-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR kind example](./demo/aicr/kind.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR kind-inference example](./demo/aicr/kind-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR l4-any example](./demo/aicr/l4-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR l4-eks-inference example](./demo/aicr/l4-eks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR l4-eks-ubuntu-inference example](./demo/aicr/l4-eks-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR l40-any example](./demo/aicr/l40-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR l40s-any example](./demo/aicr/l40s-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR l40s-oke-inference example](./demo/aicr/l40s-oke-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR l40s-oke-training example](./demo/aicr/l40s-oke-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR l40s-oke-training-kubeflow example](./demo/aicr/l40s-oke-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR lke example](./demo/aicr/lke.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR lke-inference example](./demo/aicr/lke-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR lke-training example](./demo/aicr/lke-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR mk8s example](./demo/aicr/mk8s.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR mk8s-inference example](./demo/aicr/mk8s-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR nvke example](./demo/aicr/nvke.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR ocp example](./demo/aicr/ocp.md) | Mirrored from NVIDIA AICR's recipe catalog: 11 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR ocp-inference example](./demo/aicr/ocp-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 11 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR ocp-inference-nim example](./demo/aicr/ocp-inference-nim.md) | Mirrored from NVIDIA AICR's recipe catalog: 12 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR ocp-training example](./demo/aicr/ocp-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 11 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rke2 example](./demo/aicr/rke2.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rke2-inference example](./demo/aicr/rke2-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rke2-sles example](./demo/aicr/rke2-sles.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 14 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rke2-training example](./demo/aicr/rke2-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-any example](./demo/aicr/rtx-pro-6000-any.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-cks-ubuntu-training example](./demo/aicr/rtx-pro-6000-cks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 7 components resolved into 8 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-eks-amazonlinux-inference example](./demo/aicr/rtx-pro-6000-eks-amazonlinux-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-eks-inference example](./demo/aicr/rtx-pro-6000-eks-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-eks-training example](./demo/aicr/rtx-pro-6000-eks-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-eks-ubuntu-inference example](./demo/aicr/rtx-pro-6000-eks-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 18 components resolved into 20 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-eks-ubuntu-inference-dynamo example](./demo/aicr/rtx-pro-6000-eks-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 20 components resolved into 22 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-eks-ubuntu-inference-nim example](./demo/aicr/rtx-pro-6000-eks-ubuntu-inference-nim.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-eks-ubuntu-training example](./demo/aicr/rtx-pro-6000-eks-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 16 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-eks-ubuntu-training-kubeflow example](./demo/aicr/rtx-pro-6000-eks-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 18 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-lke-inference example](./demo/aicr/rtx-pro-6000-lke-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-lke-training example](./demo/aicr/rtx-pro-6000-lke-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-lke-ubuntu-inference example](./demo/aicr/rtx-pro-6000-lke-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-lke-ubuntu-training example](./demo/aicr/rtx-pro-6000-lke-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 13 components resolved into 13 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR rtx-pro-6000-lke-ubuntu-training-kubeflow example](./demo/aicr/rtx-pro-6000-lke-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 14 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR vera-rubin-nvl72-nvke-ubuntu-inference example](./demo/aicr/vera-rubin-nvl72-nvke-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR vera-rubin-nvl72-nvke-ubuntu-inference-dynamo example](./demo/aicr/vera-rubin-nvl72-nvke-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR vera-rubin-nvl72-nvke-ubuntu-training example](./demo/aicr/vera-rubin-nvl72-nvke-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR vera-rubin-nvl72-nvke-ubuntu-training-kubeflow example](./demo/aicr/vera-rubin-nvl72-nvke-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR vera-rubin-nvl72-rke2-ubuntu-inference example](./demo/aicr/vera-rubin-nvl72-rke2-ubuntu-inference.md) | Mirrored from NVIDIA AICR's recipe catalog: 17 components resolved into 19 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR vera-rubin-nvl72-rke2-ubuntu-inference-dynamo example](./demo/aicr/vera-rubin-nvl72-rke2-ubuntu-inference-dynamo.md) | Mirrored from NVIDIA AICR's recipe catalog: 19 components resolved into 21 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR vera-rubin-nvl72-rke2-ubuntu-training example](./demo/aicr/vera-rubin-nvl72-rke2-ubuntu-training.md) | Mirrored from NVIDIA AICR's recipe catalog: 15 components resolved into 15 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [AICR vera-rubin-nvl72-rke2-ubuntu-training-kubeflow example](./demo/aicr/vera-rubin-nvl72-rke2-ubuntu-training-kubeflow.md) | Mirrored from NVIDIA AICR's recipe catalog: 16 components resolved into 17 rendered Argo CD Applications, with the bundle retained and the shape digest-pinned, generated by `scripts/generate-aicr-from-overlay.mjs`. |
| [Current Kubara + ConfigHub technical mini-IDP](./demo/kubara/single-platform.md) | Complete v0.13.0 maintainer and release path: catalogs, config, overlays, hub/spoke topology, component-first OCI, governed definitions and instances, matrix, wiring, platform delivery, and two applications. |
| [c3agent fleet configuration](./demo/c3agent/fleet-config.md) | A bounded AI-agent infrastructure example: compact settings become exact objects, companion OCI records, ConfigHub variants, a promoted release, and Argo delivery while the private runtime remains disabled. |
| [Configuration decision chain](../data/config-review-decision-chain/summary.md) | Worked NGINX case from AI-written values through six accepted fixes, one narrow exception, a retained ConfigHub decision Unit, development-to-staging promotion, and two Argo CD test deployments. |
| [Website and command-line contract](../data/config-workshop-command-contract/summary.md) | Generated Helm and literal-YAML examples for the same three user jobs, one source-neutral WorkshopResult, exact object identity, ConfigHub continuation commands, and one bounded live retention-and-promotion proof. |
| [Pull-request reports](../data/config-workshop-ci-report/summary.md) | Source-neutral Markdown and JSON reports generated from WorkshopResult, including exact object identity, findings, lifecycle requirements, omitted checks, and bounded CI exit behavior. |
| [Historical Kubara v0.12.0 proof](./demo/kubara/local-platform.md) | **Historical.** Read-only compatibility evidence for the original one-cluster generation, 77-object bootstrap render, lifecycle route, OCI delivery, and dated live receipt. |
| [Hooks and CRDs example](./demo/hooks-crds/kube-prometheus-stack.md) | Plain-English Kube Prometheus Stack install order, chart-specific route records, Argo CD and Flux choices, live evidence, and the remaining manual boundary. |
| [Kubara six-step adoption tutorial](./demo/kubara/adoption.md) | One linear path from Kubara component selection and generation through Git, OCI, the user-selected ConfigHub organization, and application delivery with Argo CD. |
| [Kubara with ConfigHub](./demo/kubara/index.md) | Buyer overview: what remains Kubara, what becomes better, the measured evidence, honest boundaries, and the path to a future dedicated repository. |
| [RBAC review example](./demo/apps/rbac-review.md) | One exact permission correction: find unnecessary Secret access, require approval, publish the reviewed objects as OCI, and let Argo CD check the result on an isolated cluster. |
| [Sveltos Kyverno fleet example](./demo/sveltos/kyverno-fleet.md) | Two-wave example: ConfigHub approves a pilot and one selector expansion at different OCI digests; Argo CD and Sveltos deliver Kyverno to one cluster, then two, and Sveltos restores drift on each target. |
| [The Sveltos fleet chapters](./demo/sveltos/fleet-chapters.md) | One page tying the fleet chapters together, frozen at five here; the maintained story lives in [confighub/sveltos-confighub](https://github.com/confighub/sveltos-confighub), where all chapters are recorded live and a sixth, the held cluster, has joined them. |
| [aicr-catalog-brief.md](./planning/aicr-catalog-brief.md) | Brief for the AICR catalog: three entry classes, the OCI digest spine ported from the Kubara importer, retained versions, and the config-plane-only proof boundary. |
| [aicr-composition-model.md](./reference/aicr-composition-model.md) | Maintained reference on how AICR composes a platform (overlays, mixins, the component registry, deployment order) and where its command surface overlaps this catalog's own concepts, plus what the study settled about our two sourcing choices. |
| [how-the-catalog-is-built.md](./reference/how-the-catalog-is-built.md) | Why the records are shaped this way: retained versions and what retention buys, the matrix taxonomy, and what a passing verifier does and does not mean. |
| [aicr-evidence-and-our-receipts.md](./reference/aicr-evidence-and-our-receipts.md) | How AICR's own evidence machinery compares with this project's receipts, which tool is authoritative for which question, and the three public claims that were corrected once upstream's evidence surface was read. |
| [aicr-track-conclusion.md](./planning/aicr-track-conclusion.md) | The closing record for the AICR track: the five entries that exist, what they prove, what they refuse to claim, the four lessons that outlived them, and the work deliberately left for whoever picks it up. |
| [aicr-nim-track-backlog.md](./planning/aicr-nim-track-backlog.md) | The next fifty tasks in the AICR and NIM track, grouped by theme, with the ones that change shared Catalog and ConfigHub Workshop surfaces marked and the four gating tasks named. |
| [stacks-platforms-apps-taxonomy.md](./planning/stacks-platforms-apps-taxonomy.md) | The settled taxonomy for stacks, platforms, and apps: the menu of four ways to get a stack, altitude and planes, the certify loop, two-layer adapt, apps operated in ConfigHub, platform as an outcome; the spec the Stacks and Apps pages are rebuilt from. |
| [aicr-pilot-variants-brief.md](./planning/aicr-pilot-variants-brief.md) | Brief for applying the Pilot variant model to AICR platform shapes: what parity means when the unit of change is a platform, the blast-radius level the entries' receipts already record, and the control-point map each entry needs. |
| [aicr-signature-verification.md](./reference/aicr-signature-verification.md) | Maintained decision for verifying upstream AICR signatures: pinned cosign in a container, a committed sigstore trust root, signed timestamps for Rekor v2 era entries, offline execution, and what the check does not cover. |
| [installer-package-signing.md](./reference/installer-package-signing.md) | How every published installer package is signed at its immutable OCI manifest digest, how users verify the catalog publisher, and what a valid signature does not say about cluster suitability. |
| [catalog-oci-on-ghcr.md](./reference/catalog-oci-on-ghcr.md) | Where the certified bundles, NVIDIA literal bundles, NIMService variants and Timoni configuration are published on GitHub's registry, how the workflow rebuilds and signs them, how to verify a signature, and when the pages switch from the earlier Google location. |
| [package-updates.md](./reference/package-updates.md) | How the nightly package update keeps every chart package current with upstream: the families it updates and the ones it reports, the recorded expectations a reviewer accepts by merging, the catalog-view refresh, the pending-publication register, and each mode on a laptop. |
| [aicr-version-refresh-brief.md](./planning/aicr-version-refresh-brief.md) | Brief for a second retained AICR version: what upstream changed since v0.14.0, why signature verification is the rung that justifies the refresh, what the derived starter costs, and the probe that decides whether to build it. |
| [chart-hooks-what-happens.md](./user/chart-hooks-what-happens.md) | Practical answer to "if my chart has hooks, what happens with the ConfigHub/installer version?": routes, phases, who runs each, and that a known route is not an automatically executed one. |
| [demo/redis/demo-script.md](demo/redis/demo-script.md) | Runnable Redis walkthrough. |
| [demo/redis/function-scan-lane.md](demo/redis/function-scan-lane.md) | Redis ConfigHub function scan lane. |
| [demo/redis/safe-ops-lane.md](demo/redis/safe-ops-lane.md) | Redis safe operation lane. |
| [demo/redis/ux-acceptance.md](demo/redis/ux-acceptance.md) | Redis demo acceptance criteria. |
| [kubara-git-to-confighub-blog-brief.md](./planning/kubara-git-to-confighub-blog-brief.md) | Future public article brief using the same six-step adoption journey, buyer wording, proof boundaries, and GUI evidence order as the website. |
| [nim-ngc-license-read.md](./planning/nim-ngc-license-read.md) | Cited read of the NVIDIA NIM and NGC licensing surfaces with the config-plane verdict for the inference entry: retain the Apache-2.0 scaffolding, never touch the gated runtime artifacts, keys stay target facts. |
| [pathway-route-hooks-transparently.md](./user/pathway-route-hooks-transparently.md) | Test pathway (Helm-user + SecOps × hook/lifecycle): render parity proves the non-hook objects, the hook runs as an explicit non-automatic route with a receipt, shown side-by-side vs. what Helm/Argo/Flux do silently. Anchored on fluent/fluent-bit; live proof via `npm run hook-test:proof`. |
| [sveltos-fleet-brief.md](./planning/sveltos-fleet-brief.md) | Brief for the Sveltos fleet example in the Kubara style: a reference fleet we operate, governed changes with receipts, and a DIY path for readers with their own clusters. Chapters one and two are recorded live; the kyverno, canary, patching, and bulk-operation chapters are proven offline and await their live runs. |
| [remote-url-oci-probe.md](./planning/remote-url-oci-probe.md) | The live probe of the Sveltos remote fetch path: which OCI artifact shapes a ClusterProfile deploys today, which two fail and why, and the Secret type and TLS the fetcher requires. Mirrored from the Sveltos repository. |
| [chapter-three-gateway-rework.md](./planning/chapter-three-gateway-rework.md) | The specification for moving the Sveltos chapters onto the ConfigHub OCI gateway: what each runner becomes, what it deletes, and the two constraints the gateway imposes. Mirrored from the Sveltos repository. |

### The catalog and its contracts

What the catalog promises, and the briefs behind those promises.

| Document | Purpose |
| --- | --- |
| [../data/master-catalog-matrix/matrix.html](../data/master-catalog-matrix/matrix.html) | Browser view of the full chart/version/base matrix: user route, strongest evidence, core lanes, production scope, hooks, quirks, hard gaps, and next action. |
| [catalog-consumer-contract-brief.md](./planning/catalog-consumer-contract-brief.md) | Brief adopting the catalog consumer contract from integrator feedback: fetched-bytes digests, published paths, a change feed, retention and schema-version commitments, and the CORS and object-inventory keep-clauses. |
| [catalog-entry-contract-brief.md](./planning/catalog-entry-contract-brief.md) | Brief proposing one contract for every catalog entry: the three-state rule generalised across every era, plus a permission axis so a forbidden obligation is not read as a gap, a limits axis so each artifact says what it does not prove, and the measured cost of adopting it today. |
| [catalog-refresh-plan.md](./planning/catalog-refresh-plan.md) | The catalog refresh of the top-20 review views, now run by hand since the nightly package update took its schedule: why its schedule was off, the never-delete-published-versions retention rule, the preconditions still worth meeting, and the gaps fixed when it came back. |
| [certified-bundle-track-conclusion.md](./planning/certified-bundle-track-conclusion.md) | The closing record for the certified bundle track: what it proves, what it refuses to claim, the five lessons that became doctrine, and what it deliberately leaves. |
| [certified-bundle-track-backlog.md](./planning/certified-bundle-track-backlog.md) | The next fifty tasks in the certified bundle track, grouped by theme: deciding lanes where evidence sits, extending routes, putting the evidence in front of a reader, finishing the bundle, upstream drift and retention, and the consumers. |
| [chart-successors-brief.md](./planning/chart-successors-brief.md) | Brief for replacing the six single-publisher chart sources: the measured breakage, the live-verified successor per component, the redis engine question, and the operator shape tax. |
| [config-catalog-demo-program.md](./planning/config-catalog-demo-program.md) | Execution plan and acceptance criteria for the shared records, AICR, literal OCI uploads, promotions, fleet paths, and Apps. |
| [config-catalog-demonstrations.md](./user/config-catalog-demonstrations.md) | Generated, plain-English status of the Helm, AICR, cub installer, OCI delivery, promotion, Kubara, and Sveltos pathways and the five planned ConfigHub Apps. |
| [config-catalog-doctrine.md](./reference/config-catalog-doctrine.md) | Canonical business purpose and user journey, including how the Catalog, local advisory checks, promotion checks, and ConfigHub validation find and prevent misconfiguration; also defines the source-neutral model for materializing, flattening, routing, protecting, retaining, and delivering configuration. |
| [Configuration decision contract](./reference/configuration-decisions.md) | Source-neutral contract for deciding every finding as a fix, rejection, or scoped exception while keeping local advice, ConfigHub validation, promotion, and delivery evidence separate. |
| [../data/catalog-shared-checks/summary.md](../data/catalog-shared-checks/summary.md) | Released `cub check` results for every exact maintained Helm base, with scanner and bundle identity, exact input digests, stable controls, and the deliberately partial mapping to chart-specific Catalog reviews. |
| [flattening-alignment.md](./reference/flattening-alignment.md) | Source-neutral decision guide for retaining exact objects, retaining them with recorded setup, or processing the source late. |
| [flattening-across-plugins.md](./reference/flattening-across-plugins.md) | How the cub plugins that materialize live estates (sveltos, kubara, argo, flux, helm) apply one flattening model: the processor for each kind of source, the checks every render passes, where the verdict comes from, how generated values split between Secrets and render late, and one canonical object set. |

### Working with charts

Charts as they actually behave, including when they misbehave.

| Document | Purpose |
| --- | --- |
| [ai-assisted-helm-changes.md](./user/ai-assisted-helm-changes.md) | Plain-English guide to safe AI-assisted Helm changes: propose, diff, gate, approve, deliver, and observe. |
| [broken-chart-triage.md](./user/broken-chart-triage.md) | Practical triage path for broken charts, values files, target prerequisites, lifecycle routes, image pulls, runtime failures, and model gaps. |
| [creating-variants.md](./user/creating-variants.md) | Simple guide to base variants, derived ConfigHub variants, AI assistant tasks, and bulk creation. |
| [cub-variant-command-surface.md](./user/cub-variant-command-surface.md) | Current `cub variant` command surface and how Space/Unit metadata maps to derived variants. |
| [derived-variant-walkthrough.md](./user/derived-variant-walkthrough.md) | Captured real `cub variant create` read back from its receipt: faithful 7-unit clone, no Helm re-render, gates applied, honest intended-state-only scope. |
| [helm-pain-points.md](./user/helm-pain-points.md) | User-facing map from common Helm pain points to current proof, handoffs, and per-chart reports. |
| [helm-user-pain-evidence.md](./reference/helm-user-pain-evidence.md) | Public Helm, chart, GitOps, and operator reports behind the ten configuration questions used by Check my config. |
| [helm-presets-and-values.md](./user/helm-presets-and-values.md) | How public presets map to repo base variants, why the catalog does not claim every values combination, and how AI helps maintain chart-specific choices. |
| [helm-render-intents.md](./user/helm-render-intents.md) | The Helm-specific source-and-intent record, with examples and generated coverage states for render inputs, captured output, lifecycle routes, target prerequisites, runner evidence, freshness, and incomplete contracts. |
| [helm-to-cub-migration.md](./user/helm-to-cub-migration.md) | Helm-fluent dev's cheat-sheet: how Helm habits (--set, -f values.yaml, --set image.tag, --set-string, release names) map to cub's declared-input / named-base model, and why the declared model catches the typo footgun Helm absorbs. |
| [helm-upgrade-crash-example.md](./user/helm-upgrade-crash-example.md) | User-facing day-2 example: how an opaque Helm upgrade becomes staged, reviewed, rehearsed, gated, and observed. |
| [existing-helm-release-diagnostic.md](./user/existing-helm-release-diagnostic.md) | Read-only commands for capturing an existing Helm release, comparing a candidate render, finding upgrade and rollback hazards, and understanding what the files cannot prove. |
| [serious-chart-proof.md](./user/serious-chart-proof.md) | Concise kube-prometheus-stack proof path for the serious chart example. |
| [serious-charts.md](./user/serious-charts.md) | The serious-chart packets: why kube-prometheus-stack, cert-manager, and external-secrets are the hard cases and how to read their status. |
| [variants-after-upload.md](./user/variants-after-upload.md) | The step-by-step walkthrough after `cub installer upload`: why and how to run `cub variant create` (labels, namespace, gates), preview with `cub variant promote --dry-run -o mutations`, promote, and where delivery and rollback pick up. Commands verified against `cub --help`. |

### Packages and delivery

Getting a package, looking inside it, and shipping it.

| Document | Purpose |
| --- | --- |
| [change-routing-before-oci.md](./user/change-routing-before-oci.md) | Short guide for choosing a preset/base variant, derived ConfigHub variant, or delivery prerequisite before OCI handoff. |
| [day2-upgrade-rollback.md](./user/day2-upgrade-rollback.md) | Day-2 explainer: how an opaque helm upgrade becomes a staged/reviewed/rehearsed/observed change, and how versioned-Unit rollback works (with honest irreversible-migration caveats). |
| [ci-render-check.md](./user/ci-render-check.md) | Turn a WorkshopResult into a bounded Markdown or JSON CI report locally, then optionally post it in GitHub, GitLab, Jenkins, or another review system. |
| [nim-coverage.md](./user/nim-coverage.md) | NIM on this catalog in one page: the retained KServe shapes with one readable example, the NGC licensing boundary, and a plain list of what is not covered. |
| [approval-story.md](./user/approval-story.md) | The recorded dev-to-production cycle: preview, revision-bound approval, promotion, one-target rollback — with the approver-identity gap named honestly. |
| [check-and-promote-with-ai.md](./user/check-and-promote-with-ai.md) | Browser-local Check and Promote flows, source-aware field attribution, Catalog lifecycle context, exact target results, AI prompts, and the optional ConfigHub handoff. |
| [anonymous-browser-workshop.md](./user/anonymous-browser-workshop.md) | The bounded no-sign-in browser path: inspect rendered YAML, compare exact objects, run static checks, download one complete result for local AI or CI, and understand which work remains local. |
| [test-candidates-before-promotion.md](./user/test-candidates-before-promotion.md) | Worked NGINX example: test three exact configurations against one fixed workload and destination requirement, select the smallest passing candidate, then promote and deliver that same object set. |
| [example-rendered-diff.md](./user/example-rendered-diff.md) | One real rendered diff, redis 25.5.3 to 27.0.0, computed from the two committed renders: same 14 objects, 85 changed lines, a dropped ACL block, and checksum rotations that restart pods. |
| [day2-upgrade-story.md](./user/day2-upgrade-story.md) | The day-2 upgrade path for catalog configuration and flattened bundles: value-model diffs first, control points and immutable fields checked, verdicts re-read per version, bases recreated in the safe order. |
| [inspect-oci-package.md](./user/inspect-oci-package.md) | One command for identifying an OCI package, resolving its digest, listing exact Kubernetes objects and lifecycle clues, and checking the permanent public NGINX example. |
| [installer-oci-packages.md](./user/installer-oci-packages.md) | Public installer package OCI refs, how users pull them, and how package OCI differs from ConfigHub delivery OCI. |
| [installer-package-signing.md](./reference/installer-package-signing.md) | Verify the publisher and exact manifest digest of a Catalog installer package with cosign. |
| [prometheus-overlay-promotion-example.md](./user/prometheus-overlay-promotion-example.md) | Worked Prometheus example for a values overlay and a ConfigHub-only promotion variant. |
| [ci-rendered-catalog-journey.md](./user/ci-rendered-catalog-journey.md) | For teams whose CI already renders their chart catalog into YAML in git: land those exact files as governed data with variant upload, receipted canonically equal, then the four things text cannot do, a fleet query, a change with its reason in history, a staging variant with a protected choice, and a release by digest, with the commercial boundary for private catalogs at CI scale stated plainly. |
| [real-human-trial-protocol.md](./user/real-human-trial-protocol.md) | The repeatable twenty-minute trial of the public site: who to ask, the unbriefed invitation to send, what one trial yields through the Site trial feedback issue template, how to read stalls and distrust findings, and the boundaries, no analytics, no task score, no names in the record. |
| [serverless-mode.md](./user/serverless-mode.md) | A local path that needs neither ConfigHub Server nor a ConfigHub account. It distinguishes those two choices, compares Helm install with cub render plus apply, and shows how reviewed files can become OCI for GitOps. |
| [transform-oci-package.md](./user/transform-oci-package.md) | Change one field in a literal Kubernetes OCI, preserve the input records, build a new local OCI, and inspect the separately published permanent example. |

### What is proven, and what is not

The honesty surface: evidence, gaps, and refusals.

| Document | Purpose |
| --- | --- |
| [../data/outcome-evidence-contract/summary.md](../data/outcome-evidence-contract/summary.md) | Generated user-outcome contract: question, status, evidence, verifier command, scope, and next action. |
| [../tests/README.md](../tests/README.md) | Test directory map: npm verification scripts and portable runtime tests. |
| [../tests/npm-scripts.md](../tests/npm-scripts.md) | What each npm script family checks, why it exists, and when to run it. |
| [current-proof-status.md](./user/current-proof-status.md) | Short guide to current proof status and the generated summaries that are authoritative. |
| [hard-questions.md](./user/hard-questions.md) | Skeptical user route: hooks, upgrades, overlays, false-green sync, free versus managed, and how to challenge the model. |
| [known-gaps-we-surface.md](./user/known-gaps-we-surface.md) | User-facing guide to current watch findings that the project deliberately surfaces instead of hiding. |
| [question-intake-operation.md](./reference/question-intake-operation.md) | How maintainers turn a public Helm, AICR, OCI, or YAML question into a reproduced Catalog answer, named refusal, or evidence decision. |
| [outcomes-and-tests.md](./user/outcomes-and-tests.md) | User-facing outcome and test map, with links to the front-door CSVs. |
| [verification-lanes.md](./user/verification-lanes.md) | Plain-English definition of each verification lane and the commands that check them. |
| [verification.md](./user/verification.md) | Landing page for npm proof commands, user-side checks, committed evidence, fresh live lanes, and render-record-route. |
| [what-we-refuse-to-claim.md](./user/what-we-refuse-to-claim.md) | Trust boundary: why watchlist rows and strict witness blocks remain visible. |

### Design notes

Where a design is written down before it is built.

| Document | Purpose |
| --- | --- |
| [agent-operated-cross-format-catalog.md](./planning/agent-operated-cross-format-catalog.md) | Plan for an installable ConfigHub Workshop agent skill, task evaluations, a source-neutral Catalog, and the first Timoni source entry. |
| [config-workshop-ai-drift-growth-strategy.md](./planning/config-workshop-ai-drift-growth-strategy.md) | Decision-ready positioning for the Workshop, its AI-assisted question path, the four drift stages, a thirty-day demand test, and the ranked growth backlog. |
| [config-workshop-simulation-findings.md](./planning/config-workshop-simulation-findings.md) | Canonical record of the deterministic and qualitative website journey checks, the August 23 three-click results, the remaining managed-operation journey, their limits, and the human tests still required. |
| [custom-stacks-and-apps.md](./planning/custom-stacks-and-apps.md) | Proposal for custom stacks and the cub-noun vocabulary. cub app names the workload spine, cub stack installs a certified composition by name, the platform is the governed keystone, and cub server is self-hosted ConfigHub. The certify step is the moat, and it reuses the certified bundle engine. |
| [cub-noun-vocabulary.md](./planning/cub-noun-vocabulary.md) | The cub noun and verb table, using the get-started tutorial's own commands. A config is checked and deployed for free, then uploaded into ConfigHub, released to go live, and promoted across environments. A stack adds certify and sandbox like eks-inference. upload (cub variant upload) is where public config chains into your private org, and it is the account line; upload keeps install out of the table so it never collides with cub installer. deploy consumes an existing OCI, while release produces ConfigHub's governed one. |
| [site-ia-phase-2.md](./planning/site-ia-phase-2.md) | The second-pass execution plan for the website's structure: the three decisions of 6 September 2026 (the site is what a user reads and runs, five buttons Catalog · Config · Stacks · Operate · Docs, what Config must explain), the target page map, who defines each term, ten steps each naming its page, sources, satellites and gates, the new writing ranked, and the open questions. |
| [site-ia-phase-3.md](./planning/site-ia-phase-3.md) | The third-pass plan for the content and wayfinding on the pages a reader lands on: the purpose (earn trust, prompt action), the code-block doctrine (comment above the command, no wrapped lines), the left and right column redesign, the top pages hand-crafted by the maintainer with the site session implementing, and the home page fully specified from the maintainer's notes as the first worked page. |
| [site-ia-phase-4.md](./planning/site-ia-phase-4.md) | The fourth-pass plan, from the decisions of 27 September 2026: why the site exists, the five journeys as the front door, the rules for agents, a flat Catalog as the top navigation (Configs, Stacks, Apps, Plugins, Guides, Docs), a machine-readable file behind every section, Guides written for an agent and the person beside it, human docs in Simplified Technical English, how each current page is refactored into landing content, Guides and Docs, the user problems and where each is answered, nine steps, and the headline with the text under it. |
| [workshop-ux-readiness.md](./planning/workshop-ux-readiness.md) | Pinned UX preparation protocol, six mission briefs, scoring, and complete Guide portfolio gap accounting. |
| [argo-install-recipes.md](./planning/argo-install-recipes.md) | Argo recipe implementation sequence, evidence boundaries and reuse across platform components. |
| [workshop-adoption-execution-plan.md](./planning/workshop-adoption-execution-plan.md) | Current adoption doctrine and executable five-journey delivery sequence, Guides, GitOps and keystone acceptance, user trials and cost discipline. |
| [workshop-journey-acceptance.md](./planning/workshop-journey-acceptance.md) | Agent acceptance of the five Workshop journeys and the platform and GPU routes, the open blockers with owners, and the facilitator script for the first human trials. Human acceptance is pending. |
| [workshop-execution-plan.md](./planning/workshop-execution-plan.md) | Single active Catalog and Workshop execution plan: all 42 backend tasks, eight journey acceptance blocks, evidence ledger, priorities and dependencies. |
| [cross-format-change-model.md](./planning/cross-format-change-model.md) | How to review a local change, retain or retire an override, and verify the next base promotion across package formats. |
| [workshop-frictionless-entry-plan.md](./planning/workshop-frictionless-entry-plan.md) | The umbrella plan for a frictionless entry point for individual developers and for ConfigHub Workshop: the leadership thread and the mission, config as data as the position, the Workshop as catalog plus tools plus a frictionless doorway into ConfigHub (the Moat around the Castle), the ladder framings we have looked at listed as options rather than chosen, the engine behind the door, the pull-and-make flywheel, the cohort at each band, a proposed sequence, what is already proven, and the open decisions with their options. Two companion documents carry the detail. |
| [workshop-stories-entry-mid-keystone.md](./planning/workshop-stories-entry-mid-keystone.md) | Companion to the Workshop plan: the stories behind each band, written in full and anonymised. For entry, spine, and keystone, the doctrine's worked examples (the assistant does the easy part, the gate does the safe part), the six personas' success signals, the app proofs, and the three real wins of the first cohort, each mapped to the gap it named and the ladder options it exemplifies, with a reference table and sources. |
| [workshop-ai-api-plan.md](./planning/workshop-ai-api-plan.md) | Companion to the Workshop plan: the API for AI use cases. The premise that the user is AI-first and the agent is both maker and buyer, the nine things an agent needs to do and where each lives, the machine surface that exists today, the concrete gaps, the static-or-SaaS split, every marketplace motion mapped to a ConfigHub primitive, the AI-first flywheel, Dan's ladder of progressive disclosure, a machine-card format per listing, and the delivery options listed as options with a cost and risk table and a proposed sequence. |
| [workshop-context-and-handoff.md](./planning/workshop-context-and-handoff.md) | Handoff package for the catalog backend session to take the Workshop strategy on: what to take on and the working agreements, pointers to the three plan docs, the mission and leadership context, a decision log of the framing developed and corrected turn by turn, the entry-point and first-step-to-value inventory with what is really missing, the open decisions the maintainer holds, and what has shipped since the review (site work, the plan amendments, and the AICR NVIDIA-catalog mirror in flight). |
| [site-information-architecture.md](./planning/site-information-architecture.md) | The plan that maps every one of the site's 45 pages to the three things the definition names, a verified catalog, platforms and stacks on demand, and operating with ConfigHub, with a disposition for each: keep, merge, retire as a redirect. Five nav items, one hub per section with a Run it block that links the plugin at stable paths, the leftover prototypes to remove from this repository, and the order it lands in with a definition of done. |
| [ladder-on-spine.md](./planning/ladder-on-spine.md) | A three-lens site review found the value ladder is not on the site's spine: the site jumps check to promote and skips upload, release, and the composition rung. The plan puts the ladder on the deployment page, reframes the ConfigHub page as the account spine with the chaining story, gives the stack and inference rungs an honest home, and keeps the composition certify gate marked roadmap. All of it from shipped verbs. |
| [package-quality-plan.md](./planning/package-quality-plan.md) | Proposal answering #2521: where as-is entries, hardened presets and guardrail receipts sit in the existing model, what the records show today, how publishing would follow from a receipt, and the points on which the ConfigHub packages maintainers' advice is asked. |
| [composition-certification.md](./planning/composition-certification.md) | Proposal for the composition certify step a cub stack verb needs: the eight-check composition verdict, the three producers that already enforce slices of it at three strengths, the composition digest they already compute, a staged plan that proves the verdict on eks-inference and a Kubara platform before hardening it on a broken one, and the boundary where the assistant composes while the engine certifies. |
| [roadmap-2026-09.md](./planning/roadmap-2026-09.md) | The work queue going into September 2026, written so any operator can continue from a cold start. Orders the replica track by issue, lists the delivery and proof follow-ups, the vocabulary alignment, the human-gated proofs with their owner steps, the engineering builds and their owners, and the parked migration PRs that stay with the review loop. |
| [website-ladder-review-2026-09-01.md](./planning/website-ladder-review-2026-09-01.md) | Review brief gathering one arc for the review loop: the stack manifest becoming a runnable surface, the prototypes becoming the workshop plugin with all four nouns, the ten-cluster fleet generated through the governed verbs up to a named capacity boundary, and the homepage change that puts the ladder on display. Focuses the reviewer on what an arriving user can do, what the OCI catalog is worth, and whether the journeys stand alone well enough to carry posts, with a by-hand checklist. |
| [oci-design-center.md](./planning/oci-design-center.md) | The design center stated once: every result is an OCI image, every stack an index of images, every release a flattened image, one receipt linking them, and no choice without a digest. Fixes the artifact shape the workshop plugin publishes and verifies, the digest rule, what the Catalog holds, the migration path for shipped examples, and the open items including the product half. |
| [stack-manifest-spec.md](./planning/stack-manifest-spec.md) | The stack manifest specified as the neutral artifact every producer emits and the shared verbs consume: three component forms, bundle by digest with receipt verification, committed render, and first-class authored YAML, plus planes and order, the declared bindings the single-owner check and the generic upload read, and the armed regression gate that refuses a new finding, a regressed check, or an unrecorded digest change. |
| [eks-inf-replica-plan.md](./planning/eks-inf-replica-plan.md) | Staged plan to manufacture the hand-built EKS inference platform from certified Catalog parts and match the original or name its departures. Stage A.1 is done: a derived closure map shows all eight components resolve to retained supply, three rebuilding from certified eks-inference chart variants and five selecting literal bundles by digest. Later stages rebuild and compare objects, judge the whole composition, rebuild the ConfigHub organization with generic tooling, and accept the inference workload on simulated GPU capacity, with the real-GPU run kept as the final rung. |
| [demand-to-verbs.md](./planning/demand-to-verbs.md) | The demand map grounding the site's journey and the proposed cub verbs in written users and questions: six personas, the ten research-counted practical questions, the five ConfigHub Apps and three stack families that answer them, the who-asks-what-answers-which-verb chain, the measured entry-spine-keystone funnel, and the build order the counts dictate. |
| [promotion-workshop-test-program.md](./planning/promotion-workshop-test-program.md) | Adversarial test program for a public promotion review: exact candidates, destination differences, flattening refusals, lifecycle routes, stale evidence, partial fan-out, and the ConfigHub handoff. |
| [what-config-workshop-is.md](./user/what-config-workshop-is.md) | ConfigHub Workshop in three parts: a verified catalog of tested configuration in one OCI form, where every image works in ConfigHub, updates reach you without losing your changes, and each image is verified, certified, and signed; platforms and stacks on demand for people and their assistants, checked before anything runs; and a ConfigHub plugin to operate apps, platforms, and stacks correctly. Each part ends with what you can do and what problem it solves. |
| [confighub-data-model.md](./user/confighub-data-model.md) | How Helm, AICR, generators, OCI, YAML, and ConfigHub fit one processing model: materialize exact objects, decide whether to flatten, attach lifecycle routes, retain variants, publish, reconcile, and observe. |
| [cub-scout-diff-design.md](./user/cub-scout-diff-design.md) | User-facing design for one field-level desired-vs-live differ that can serve dry-run and drift across Argo, Flux, or cub-direct delivery. |
| [generative-gitops-fit.md](./user/generative-gitops-fit.md) | User-facing boundary between the broader Generative GitOps thesis and what helm-expt proves today. |
| [model-and-vocabulary.md](./user/model-and-vocabulary.md) | The one explainer for how the Catalog treats configuration: flatten, bundle and load; install versus customise; the two ways into ConfigHub and the installer record; and the Catalog's installer packages, their names under `ghcr.io/confighub/workshop-packages`, the two Argo CD packages, and how packages are published and signed. |
| [model-reference.md](./user/model-reference.md) | The model in detail: the four questions, the flattening sequence, the record layers, the digest roles, and how each source answers the four questions. Read the model page first. |
| [configuration-question-workflow.md](./user/configuration-question-workflow.md) | The decision-led workflow for checking an unknown configuration, comparing it with known or current config, retaining the reviewed result, and turning accepted public cases into Catalog entries. |
| [reverse-reconcile-design.md](./user/reverse-reconcile-design.md) | User-facing design for the reverse live-to-desired frontier: authority policy, bounds check, fixture receipt, and the missing `cub` write-back capability. |
| [runtime-drift-boundaries.md](./user/runtime-drift-boundaries.md) | What local files, kubectl, Argo CD or Flux, and ConfigHub can each say about live state, pruning, conflicts, convergence, and workload health. |

### Understanding the harness

What the machinery is and why it holds together.

| Document | Purpose |
| --- | --- |
| [chain-of-proof.md](./user/chain-of-proof.md) | Which tool proves each boundary, plus the generated source-to-observation record for Helm, AICR, cub installer, Kubara, Sveltos, and literal Kubernetes configuration. |
| [choosing-commands.md](./user/choosing-commands.md) | Guide to the distinct roles of `cub helm template`, `cub helm install`, `cub installer`, ConfigHub upload and variant commands, and repo verifiers. |
| [how-it-works.md](./user/how-it-works.md) | The "how it works" hub: the four-move mental model (render → route → deliver → observe) plus customize/promote, day-1, day-2, secrets, and free-vs-managed — an organized index into the mechanism docs. |
| [how-the-harness-works.md](./user/how-the-harness-works.md) | Short technical explanation of the harness lifecycle and where user value is created. |
| [introduction-to-the-harness.md](./user/introduction-to-the-harness.md) | Detailed recipe-generation workflow and the table for where Helm pieces belong. |
| [why-this-does-not-collapse.md](./user/why-this-does-not-collapse.md) | Skeptic-facing explanation of how hooks, quirks, config volume, and blocked rows are routed. |

### Adopting and operating it

Bringing existing work in, and running it afterwards.

| Document | Purpose |
| --- | --- |
| [adopting-existing-apps.md](./user/adopting-existing-apps.md) | How existing Argo, Flux, KRM, rendered-manifest, and live-resource apps enter the ConfigHub model. |
| [app-to-live-walkthrough.md](./user/app-to-live-walkthrough.md) | The full chain from plain YAML into a base Space, staging and production variants, release OCI, Argo CD delivery, and staged promotion. It links to the smaller four-object fixture when import is the only question. |
| [cub-deployment-path.md](./user/cub-deployment-path.md) | How deployment works on the cub path: source package → ConfigHub Units → release OCI → Argo or Flux, with direct local apply kept as a portability test; also covers OCI pull credentials and application Secrets. |
| [custom-overlays.md](./user/custom-overlays.md) | Plain-English ExternalDNS example for wrapper charts, platform values, customer overlay values, and target facts. |
| [extension-slots.md](./user/extension-slots.md) | General guide for raw manifests, tpl snippets, sidecars, config blocks, and other NGINX-like extension slots. |
| [gitops-adopter-guide.md](./user/gitops-adopter-guide.md) | For Argo/Flux teams: what changes (the source becomes one OCI bundle) and what doesn't (your controller); Argo proven, Flux/cub-direct in progress; vs raw Helm-through-Argo; hooks as explicit routes. |
| [image-registry-migration.md](./user/image-registry-migration.md) | Move a digest-pinned image to another registry, promote it to three environments, keep one environment pending, and verify the current ConfigHub records with a live or offline command. |
| [large-config-operations.md](./user/large-config-operations.md) | User-facing guide for watching large ConfigHub upload/apply/GitOps paths without collapsing them into a vague hang. |
| [maintenance-sla.md](./user/maintenance-sla.md) | How catalog entries are refreshed, patched, and supported. |
| [product-support-tiers.md](./user/product-support-tiers.md) | Which Helm scenarios fit the public catalog, managed imports, or commercial support. |
| [production-support-decisions.md](./user/production-support-decisions.md) | How a review-ready chart becomes production-supported for one target scope. |
| [target-prerequisites-before-rerun.md](./user/target-prerequisites-before-rerun.md) | The action packets for a non-green row's target prerequisite: create-namespace / stage-secret / install-crds / provide-external-service / provide-storage-or-topology / operator-review, with required inputs and the rerun command. |
| [target-prerequisites.md](./user/target-prerequisites.md) | Hard-chart guide: CRDs, Secrets, lifecycle checks, and target facts that must be staged or observed beyond YAML parity. |

### Reading the evidence

Where to look, and how to check it yourself.

| Document | Purpose |
| --- | --- |
| [live-run-log-2026-10-08.md](./user/live-run-log-2026-10-08.md) | Dated log of one live run with cub v0.8.7 against a hosted ConfigHub organization. It holds every command with its real output for upload, variants, promotion, approval, protection and diff, a gpu-operator version walk, and what went wrong. |
| [live-walk-cub-package-install-2026-11-26.md](./user/live-walk-cub-package-install-2026-11-26.md) | Dated log of one run of `cub package install` for a Helm entry's signed installer package against a throwaway local ConfigHub server, compared with the two-step `cub installer setup` and `cub installer upload` form in a second Space. |
| [live-walk-entry-deploy-promote-2026-11-27.md](./user/live-walk-entry-deploy-promote-2026-11-27.md) | Dated log of one run of the deploy and promote steps of an installer-package Helm entry, against a throwaway local ConfigHub server and a kind cluster with Argo CD. It found the hidden `installer` Unit stays out of the Release, so neither step deletes it. |
| [live-walk-release-gate-cleanup-2026-12-08.md](./user/live-walk-release-gate-cleanup-2026-12-08.md) | Dated log of one run of the clean-up and roll-back steps on ConfigHub v0.11.33, after a published Release started to protect the Units it deployed, against a throwaway local ConfigHub server and a kind cluster. |
| [live-walk-scout-v3-2026-12-08.md](./user/live-walk-scout-v3-2026-12-08.md) | Dated log of one run of the Scout Guide's read-only commands on cub-scout v3.3.0, against a kind cluster with Argo CD and one deployed Catalog entry. |
| [live-walk-bundle-sample-2026-11-02.md](./user/live-walk-bundle-sample-2026-11-02.md) | Dated log of twelve randomly chosen Helm OCI bundle entries run through Argo CD, with seven delivered, one failed and four not tested, and one entry through Flux. |
| [live-walk-plan-step-2026-11-02.md](./user/live-walk-plan-step-2026-11-02.md) | Dated log of one run that watched Argo CD carry out a CRD ordering plan step for a GPU Operator OCI bundle, and found the plan documents must stay out of a Release. |
| [live-walk-bundle-route-2026-11-02.md](./user/live-walk-bundle-route-2026-11-02.md) | Dated log of one run of the commands a Helm entry page prints for its OCI bundle, from upload to a change that reached a local kind cluster through Argo CD. |
| [live-walk-entry-steps-2026-10-08.md](./user/live-walk-entry-steps-2026-10-08.md) | Dated log of a live walk of steps 3 to 5 of the Catalog entry pages for two Helm entries, against a hosted ConfigHub organization, a local kind cluster and Argo CD. It holds every command with its real output and what went wrong. |
| [eks-inference-sandbox-run-2026-10-27.md](./user/eks-inference-sandbox-run-2026-10-27.md) | Dated log of one run of `cub stack sandbox eks-inference` with cub v0.9.0 and the workshop plugin 0.6.61, on a laptop with no account, cluster or GPU. The page that shows the EKS GPU inference platform prints its output from this log. |
| [live-walk-gpu-operator-dev-qa-2026-10-09.md](./user/live-walk-gpu-operator-dev-qa-2026-10-09.md) | Dated log of a live walk that moved NVIDIA's GPU Operator from v26.3.2 to v26.3.3, and then one driver version, from a base through a dev variant to a QA variant in a hosted ConfigHub organization. It used no cluster. It holds every command with its real output and what went wrong. |
| [live-walk-change-review-2026-10-09.md](./user/live-walk-change-review-2026-10-09.md) | Dated log of a live walk that took one image tag change to a small app through a review gate in a hosted ConfigHub organization and onto a throwaway local cluster. It holds every command with its real output, the approval record, the two Releases and seventeen findings on what went wrong. |
| [live-walk-test-a-plan-gpu-operator-2026-10-10.md](./user/live-walk-test-a-plan-gpu-operator-2026-10-10.md) | Dated log of one run of the script the site ships for the GPU Operator v26.7.1 default base, on a throwaway local cluster with no GPUs and no account. It holds every command with its real output, what went wrong and what the run did not cover. |
| [live-walk-gpu-operator-upgrade-delete-2026-10-11.md](./user/live-walk-gpu-operator-upgrade-delete-2026-10-11.md) | Dated log of the GPU Operator's upgrade and delete steps carried out by hand on a throwaway local cluster, from v26.3.3 to v26.7.1, with no GPUs and no account. It holds every command with its real output, four findings, and a test of the script's check for older CRDs. |
| [live-walk-kai-scheduler-install-hooks-2026-10-11.md](./user/live-walk-kai-scheduler-install-hooks-2026-10-11.md) | Dated log of two runs of kai-scheduler v0.16.9 on throwaway local clusters. The first shows the install left unfinished without the chart's install hooks. The second shows the test script carrying the hooks out and the scheduler coming up. |
| [deploy-gpu-operator-from-catalog.md](./user/deploy-gpu-operator-from-catalog.md) | Install NVIDIA's GPU Operator from the Catalog in two commands, then store it in ConfigHub, make a variant for each environment, and promote a new version. Four steps, each with the command and the output it printed. |
| [live-walk-test-plain-objects-2026-10-11.md](./user/live-walk-test-plain-objects-2026-10-11.md) | Dated log of a live walk that ran seven of the site's `try-objects.sh` scripts on two throwaway local clusters, with no `cub` CLI and no account. Each script fetches an entry's retained objects, checks their SHA-256 and applies them with `kubectl`. It holds every command with its real output, the two cases where a script stops before it applies anything, and what the walk did not cover. |
| [live-walk-plan-step-readings-2026-10-11.md](./user/live-walk-plan-step-readings-2026-10-11.md) | Dated log of a live walk that read what one plan step asks of each of twelve entries and then ran each entry's `try-objects.sh` on a throwaway local cluster. Nine steps were a webhook certificate and four were hooks. It holds each reading, every command with its real output, how long each workload took to fill its own `caBundle`, what went wrong, and what the walk did not cover. The readings are in `data/plan-step-readings/readings.yaml`. |
| [live-walk-aicr-kind-argocd-2026-10-11.md](./user/live-walk-aicr-kind-argocd-2026-10-11.md) | Dated log of a live walk that installed Argo CD on a throwaway local cluster and applied the 12 component Applications of the AICR `kind` recipe by hand, with what synced, what failed and why. |
| [live-parity.md](./user/live-parity.md) | User-facing guide to pass, watch, blocked, and rerun rows in the live parity lanes. |
| [reading-the-matrix.md](./user/reading-the-matrix.md) | How to read the master catalog matrix: the lanes, the G/P/K shorthands, the cell states (pass/watch/blocked/n-a/blank), and where to look when a row is not green. |
| [top100-readiness.md](./user/top100-readiness.md) | User-facing guide to the top-100 corpus buckets and generated readiness data. |
| [top100-status.md](./user/top100-status.md) | Plain-English top-100 answers: what works today, what needs prerequisites or review, and how it differs from plain Helm. |
| [verify-it-yourself.md](./user/verify-it-yourself.md) | Reader verification commands for corpus checks, rendered installs, parity receipts, and cub-scout receipts. |
| [why-synced-is-not-working.md](./user/why-synced-is-not-working.md) | Runtime false-green explanation: why sync/object presence does not prove workload health. |

### Specific charts, scale, and security

Notes that answer a narrower question than the guides above.

| Document | Purpose |
| --- | --- |
| [../data/chart-use-guide/summary.md](../data/chart-use-guide/summary.md) | Generated chart-use guide: one short answer per top-100 chart for use now, promotion review, base-variant work, or limitation decision. |
| [../data/claims-register/summary.md](../data/claims-register/summary.md) | Generated claim-to-evidence register for checking whether a public claim is backed, partial, planned, or refused. |
| [../data/confighub-example-guides/summary.md](../data/confighub-example-guides/summary.md) | Generated plain-English guides for each public chart preset config: what was rendered, why it is the right starting point, how to repeat it, and what prerequisites or lifecycle work remain visible. |
| [../data/cub-adoption-caveats/summary.md](../data/cub-adoption-caveats/summary.md) | Per-chart adoption caveats: for each of the 100 charts, which "worse-than / more-confusing-than plain Helm" rough edges apply (baked shared password, CRD-first ordering) with the exact remediation, plus the three universal cub-direct caveats — the per-chart companion to the adoption audit. CSV + colored HTML alongside. |
| [enterprise-parity-contract.md](./reference/enterprise-parity-contract.md) | Reference contract for private enterprise estates that combine first-party Helm charts, values-only repositories, and Argo ApplicationSet fan-out. |
| [hook-lifecycle-strategy.md](./user/hook-lifecycle-strategy.md) | How Helm hooks are inventoried, classified, translated, or blocked. |
| [nginx-configuration-files.md](./user/nginx-configuration-files.md) | NGINX-specific guide for config-file extension slots, base variants, derived variants, and future `nginx -t` checks. |
| [prometheus-high-fanout.md](./user/prometheus-high-fanout.md) | Kube-prometheus-stack example showing how one base choice changes many objects and target prerequisites. |
| [remote-images-and-supported-bases.md](./user/remote-images-and-supported-bases.md) | What to do when a catalog base is watch-grade because an upstream image disappeared: refresh the chart/base, override the image, pin/mirror a digest, route a lifecycle image, or watch/refuse. |
| [security-end-to-end.md](./user/security-end-to-end.md) | The "no silent privileged step" story end to end: app secrets (generated/existing/target-fact), delivery creds (copied not printed), RBAC visible in the recipe, and the scan + F/G adversarial lanes. |

## Maintained Orientation Layer

The [project knowledge index](../knowledge/index.md) is a short maintained
orientation layer for humans and agents. It summarizes the current model and
routes to authoritative evidence. It is not a second source of truth; generated
data, receipts, recipes, current issues, and verifiers remain authoritative.

The [delivery-pattern survey](../knowledge/wiki/delivery-patterns.md) maps seven
Flux and Argo CD pattern families onto the catalog OCI shapes, with source links,
assumptions and route limitations. The d2 family awaits the maintainer's layout list.

## Agent And Operator Docs

These files are for agents and maintainers operating the repo. Keep public
website pages and `docs/user` pages human-readable; put command routing,
recovery steps, and repo-specific AX notes here.

| File | Role |
| --- | --- |
| [agent/README.md](./agent/README.md) | Canonical start page for agents and maintainers working in this repo. |
| [agent/tasks.md](./agent/tasks.md) | Task-to-command recipes for common repo operations. |
| [agent/recovery.md](./agent/recovery.md) | Recovery guide for stale generated files, broken links, command-surface failures, and live-lane failures. |
| [agent/verification.md](./agent/verification.md) | Agent-focused map from claims to the narrowest useful verifier. |
| [agent/catalog.md](./agent/catalog.md) | Read-only catalog guide for inspecting chart evidence without redesigning the catalog. |
| [agent/human-agent-doctrine.md](./agent/human-agent-doctrine.md) | Rules for keeping human-facing pages and agent/operator pages consistent without copying the same text. |
| [agent/terms.md](./agent/terms.md) | Compact glossary for repo-specific product, proof, catalog, and lane terms. |
| [agent/operating-with-cub.md](./agent/operating-with-cub.md) | Command recipes for verifying an install and for viewing, operating, and delivering stored configurations, moved from the README. |
| [reference/workshop-in-depth.md](./reference/workshop-in-depth.md) | The technical detail behind the project (the idea and why, values and overlays, what is proven, how a chart is organized, a Redis quick start, the pitch), moved from the README. |

## Generated And Reference Markdown

| Location | Role |
| --- | --- |
| `recipes/<repo>/<chart>/<version>/README.md` | Generated recipe summary for one chart/version. |
| `recipes/<repo>/<chart>/<version>/CATALOG.md` | Generated per-chart catalog page with supported variants, revisions, receipts, and package links. |
| `recipes/<repo>/<chart>/<version>/weirdness-and-mitigations.md` | Chart-specific notes for top-20 proof entries. |
| `config-catalog/package-extras/<repo>/<chart>/<version>/README.md` | Maintained source for package-local lifecycle instructions copied into the public installer package. |
| `packages/<repo>/<chart>/<version>/README.md` | Generated `cub installer` package usage note. This is package reference, not a primary user guide. |
| `packages/<repo>/<chart>/<version>/records/README.md` | Generated index for the source, render-intent, object, and lifecycle records carried inside one public installer package. This is package reference, not a primary user guide. |
| `packages/<repo>/<chart>/<version>/prerequisites/<action>/README.md` | Package-local instructions for one prerequisite or lifecycle action, including when it runs, what it creates, and how its receipt is recorded. |
| `docs/demo/<chart>/confighub-proof.md` | Per-chart ConfigHub proof summary. Corpus evidence. |
| `docs/demo/<chart>/confighub-proof-transcript.md` | Per-chart command transcript and observed outputs. Corpus evidence. |
| `data/*/summary.md` | Generated status, review, or matrix summary. |
| `data/README.md` | Generated data index and start-here guide for CSVs. |
| `data/csv-index.csv` | Generated machine-readable index of every CSV under `data/`. |
| `data/status-dashboard/summary.md` | Generated front-door status dashboard for top100, proof lanes, hooks, quirks, GitOps, and live parity. |
| `data/outcome-evidence-contract/summary.md` | Generated front-door map from user-visible outcomes to evidence, verifier commands, limits, and next action. |
| `data/chart-use-guide/summary.md` | Generated front-door guide for whether one top-100 chart can be used now, promoted after review, improved with a better base, or held for a limitation decision. |
| `data/confighub-example-guides/summary.md` | Generated per-preset guides for the chart journey into ConfigHub, including the render intent, render variant, package OCI ref, scripts, prerequisites, and evidence boundary. |
| `data/master-catalog-matrix/matrix.html` | Generated browser front door for chart/version/base status, user route, strongest evidence, production scope, and visible gaps. |
| `data/useful-base-design-queue/summary.md` | Generated front-door queue for proof-grade top-100 charts whose current base is too default-shaped to recommend. |
| `data/claims-register/summary.md` | Generated claim-to-evidence register used to keep public claims scoped and reviewable. |
| `data/blast-radius-accuracy/summary.md` | Generated blast-radius accuracy seed: predicted affected objects compared with actual committed rerender diffs. |
| `data/top100-readiness/next80-queues.md` | Generated next80 operating queue: promotion review, user-shaped variant work, and limitation review. |
| `data/outcome-coverage/*.csv` | Front-door CSVs for chart, base, derived variant, and feature outcomes. |
| `data/latest-top20-refresh/candidates/README.md` | Generated summary for latest-version candidate proofs. |
| `runs/**/*.md` | Generated execution output from Pilot or other run harnesses. These are receipts/log summaries, not narrative docs. |

Do not hand-edit generated Markdown unless the generator is also updated.

## Manual Docs By Role

### Core Model And Harness

| File | Role |
| --- | --- |
| [chart-recipe-manifest-flow.md](./reference/chart-recipe-manifest-flow.md) | Canonical object model: chart, recipe, variant, revision, rendered objects, receipts. |
| [seven-stage-helm-lifecycle.md](./reference/seven-stage-helm-lifecycle.md) | Doctrine for render parity and for routing hooks, CRDs, target facts, generated values, overlays, GitOps, and observations. |
| [offering.md](./user/offering.md) | Public overview of the Helm catalog offering and the free-to-managed adoption path. |
| [generative-gitops-fit.md](./user/generative-gitops-fit.md) | User-facing map from generated config and AI/GitOps expectations to current helm-expt evidence and limits. |
| [try-now.md](./user/try-now.md) | Walkthrough capture behind the short public package exercise; the Redis Helm-parity comparison now lives on Try Redis. |
| [choose-your-path.md](./user/choose-your-path.md) | Route picker across input formats and local, anonymous, or ConfigHub-managed use. |
| [tutorial-sequence.md](./user/tutorial-sequence.md) | Detailed proof flow with commands and expected results; not the ConfigHub product tutorial. |
| [current-proof-status.md](./user/current-proof-status.md) | User-facing entry point for current proof status. |
| [hard-questions.md](./user/hard-questions.md) | Skeptical user route for the hard questions a Helm reviewer asks before trusting the catalog. |
| [what-we-refuse-to-claim.md](./user/what-we-refuse-to-claim.md) | User-facing trust boundary for strict witness blocks, watchlist rows, and normalization rules. |
| [../data/claims-register/summary.md](../data/claims-register/summary.md) | Generated register mapping public claims to evidence, limits, and scoped verification commands. |
| [why-synced-is-not-working.md](./user/why-synced-is-not-working.md) | User-facing explanation of object-set false greens and runtime/prerequisite checks. |
| [target-prerequisites.md](./user/target-prerequisites.md) | User-facing explanation of target facts and live prerequisite checks for hard charts such as cert-manager, VPA, and OpenTelemetry Operator. |
| [why-this-does-not-collapse.md](./user/why-this-does-not-collapse.md) | User-facing explanation of why hooks, quirks, and config volume are handled as routed facts instead of hidden risk. |
| [verification.md](./user/verification.md) | User-facing landing page for proof commands, committed evidence, fresh live lanes, and render-record-route. |
| [verify-it-yourself.md](./user/verify-it-yourself.md) | User-facing commands for independently checking repo, render, parity, and cub-scout receipt evidence. |
| [production-support-decisions.md](./user/production-support-decisions.md) | User-facing path from production-review-ready to a target-scoped production support decision. |
| [chain-of-proof.md](./user/chain-of-proof.md) | User-facing proof-boundary map across `helm-expt`, `cub installer`, ConfigHub, GitOps, and live observations, linked to the generated OCI evidence-chain records. |
| [top100-readiness.md](./user/top100-readiness.md) | User-facing guide to public catalog rows, promotion candidates, default-only rows, and limitation decisions in the top-100 corpus. |
| [outcomes-and-tests.md](./user/outcomes-and-tests.md) | User-facing map from promised outcomes to tests, CSVs, and commands. |
| [../data/outcome-evidence-contract/summary.md](../data/outcome-evidence-contract/summary.md) | Generated product-facing contract for current outcomes, evidence, scopes, and next actions. |
| [../data/useful-base-design-queue/summary.md](../data/useful-base-design-queue/summary.md) | Generated queue of proposed useful base shapes for top-100 charts that are not yet good catalog offers. |
| [live-parity.md](./user/live-parity.md) | User-facing explanation of strict live parity status, non-pass rows, and rerun rules. |
| [large-config-operations.md](./user/large-config-operations.md) | User-facing guide for large charts and 100+ Unit operations: what to watch, what to capture, and how to classify slow or progressing stages. |
| [helm-pain-points.md](./user/helm-pain-points.md) | User-facing map from common Helm pain points to helm-expt, ConfigHub, installer, and live-observation answers. |
| [helm-upgrade-crash-example.md](./user/helm-upgrade-crash-example.md) | User-facing upgrade-crash example linking old/new render, blast radius, live rehearsal, ConfigHub gates, and scoped support decisions. |
| [verification-lanes.md](./user/verification-lanes.md) | User-facing explanation of proof lanes and command checks. |
| [how-the-harness-works.md](./user/how-the-harness-works.md) | Lifecycle-stage explanation of the harness. |
| [introduction-to-the-harness.md](./user/introduction-to-the-harness.md) | Detailed import workflow, recipe decisions, and hook policy. |
| [choosing-commands.md](./user/choosing-commands.md) | User-facing guide to source, preparation, ConfigHub, delivery, and proof commands. |
| [creating-variants.md](./user/creating-variants.md) | Simple user guide for base variants, derived ConfigHub variants, AI assistant tasks, and bulk creation. |
| [cub-variant-command-surface.md](./user/cub-variant-command-surface.md) | Current `cub variant` syntax for create, promote, and upload, including labels, annotations, targets, namespaces, and gates. |
| [change-routing-before-oci.md](./user/change-routing-before-oci.md) | User-facing routing guide for presets/base variants, derived variants, and delivery prerequisites before OCI handoff. |
| [adopting-existing-apps.md](./user/adopting-existing-apps.md) | User-facing adoption path for existing Argo, Flux, KRM, rendered-manifest, and live-resource apps. |
| [custom-overlays.md](./user/custom-overlays.md) | ExternalDNS managed overlay example with wrapper chart, platform values, customer values, target facts, and ConfigHub variant routing. |
| [prometheus-overlay-promotion-example.md](./user/prometheus-overlay-promotion-example.md) | Concrete Prometheus example showing when an overlay becomes an installer base and when a change is ConfigHub-only. |
| [prometheus-high-fanout.md](./user/prometheus-high-fanout.md) | Kube-prometheus-stack example for base-variant fanout and prerequisite tracking. |
| [extension-slots.md](./user/extension-slots.md) | General extension-slot routing for raw manifests, tpl snippets, sidecars, config blocks, and add-on slots. |
| [nginx-configuration-files.md](./user/nginx-configuration-files.md) | NGINX-specific config-file routing: Helm extension slots, derived ConfigHub variants, and future syntax checks. |
| [product-support-tiers.md](./user/product-support-tiers.md) | Free, public, managed, and commercial support boundaries. |
| [maintenance-sla.md](./user/maintenance-sla.md) | Catalog maintenance and update expectations. |

### Tutorial UX Proposal Companions

These are product sketches linked from
[tutorial-sequence.md](./user/tutorial-sequence.md). They are not extra first-pass
requirements; they show how each tutorial's CLI steps could become a simpler
human-facing Creator-style flow backed by formal contracts, AX/FX, and current
ConfigHub primitives.

| File | Role |
| --- | --- |
| [ux-proposal-redis-quick-start-tutorial.md](./user/ux-proposal-redis-quick-start-tutorial.md) | Proposal for turning the Redis quick-start render/upload path into an intent-first base creation flow. |
| [ux-proposal-redis-secret-modes-tutorial.md](./user/ux-proposal-redis-secret-modes-tutorial.md) | Proposal for presenting generated Secret versus existing Secret as a base-variant choice with target fact checks. |
| [ux-proposal-prometheus-base-variant-tutorial.md](./user/ux-proposal-prometheus-base-variant-tutorial.md) | Proposal for presenting Prometheus server-only as a base-variant creation flow. |
| [ux-proposal-prometheus-promotion-tutorial.md](./user/ux-proposal-prometheus-promotion-tutorial.md) | Proposal for presenting Prometheus promotion as a derived ConfigHub Creator flow. |
| [ux-proposal-externaldns-custom-overlay-tutorial.md](./user/ux-proposal-externaldns-custom-overlay-tutorial.md) | Proposal for separating ExternalDNS render-time overlay choices from customer Creator choices. |
| [ux-proposal-gitops-runtime-proof-tutorial.md](./user/ux-proposal-gitops-runtime-proof-tutorial.md) | Proposal for presenting GitOps and runtime proof as publish-and-prove intent. |
| [ux-proposal-bulk-scan-patch-tutorial.md](./user/ux-proposal-bulk-scan-patch-tutorial.md) | Proposal for presenting scan, patch, review, and approve as a single bulk hardening flow. |

### Installer And Proof Contracts

| File | Role |
| --- | --- |
| [artifact-verifier-spec.md](./reference/artifact-verifier-spec.md) | What the artifact verifier must check. |
| [redis-worked-example.md](./reference/redis-worked-example.md) | The catalog's reference chart in one place: the proof, installer-package, local end-to-end, scan and variant lanes that every later chart's generated spec follows. |
| [certified-bundle-spec.md](./reference/certified-bundle-spec.md) | The shared bundle-plus-receipt spec every producer emits against: bundle shape, receipt fields, quirk dispositions, and the flattening-safety verdict lanes. |
| [deciding-a-flattening-lane.md](./reference/deciding-a-flattening-lane.md) | How a lane is decided from a witness: six rules, each drawn from a draft the chart source proved wrong, plus the regeneration order and what a decided lane does not mean. |
| [seven-stage-helm-lifecycle.md](./reference/seven-stage-helm-lifecycle.md) | Seven-stage lifecycle, render parity boundary, hook routing, and support claims. |
| [proof-kit-migration.md](./reference/proof-kit-migration.md) | How repeated chart proof scripts are migrated to the shared proof-kit generator/verifier. |
| [catalog-record-lookup.md](./reference/catalog-record-lookup.md) | Exact Catalog record lookup with digest mismatch handling and complete evidence preservation. |
| [config-disruption-review.md](./reference/config-disruption-review.md) | Local before/after manifest review contract, static risk categories, input limits and machine-readable results. |
| [customization-algorithm.md](./reference/customization-algorithm.md) | Reference algorithm for values files, overlays, wrapper charts, and post-render variants. |
| [catalog-doctrine.md](./reference/catalog-doctrine.md) | Catalog doctrine: chart → recipes → placeholdered base variants → derived ConfigHub variants. |
| [customization-decision-tree.md](./reference/customization-decision-tree.md) | Design-level routing tree for customization and support outcomes. |
| [complete-corresponding-model.md](./reference/complete-corresponding-model.md) | Completeness contract a supported chart must satisfy. |
| [per-chart-recipes.md](./reference/per-chart-recipes.md) | Method for recommending per-chart recipe + variant counts. |
| [top100-user-readiness.md](./reference/top100-user-readiness.md) | Methodology for the generated top-100 user-readiness view: sources, bucket rules, and honest limits. |
| [master-catalog-matrix.md](./reference/master-catalog-matrix.md) | Doctrine for the master matrix: HTML for human/product decisions, CSV for machine/spreadsheet use, Markdown for compact orientation. |
| [residue-families.md](./reference/residue-families.md) | What a non-green matrix row's residue category means (`remote-image`, `render-input`, `capability-profile`, hook/lifecycle, target-prerequisite, runtime, controller-health, model gap): who fixes it, the next action, and where the rows live. |
| [matrix-completion-audit.md](./reference/matrix-completion-audit.md) | How the matrix completion audit triages every non-green/not-yet-run cell into needs-run / needs-target-or-prereq-fix / needs-modeling / already-decided, and how to use it to finish the matrix faster. |
| [variant-promotion-closeout.md](./reference/variant-promotion-closeout.md) | How the promotion-closeout queue makes the promotion column actionable: ready-to-run vs watch-grade vs blocked by the ConfigHub changeset bug, with owner classes; promotion is a ConfigHub server value. |
| [what-hook-support-means.md](./reference/what-hook-support-means.md) | The hook disposition vocabulary: what observed/routed/refused/per-target/recipe-needed claim and refuse to claim. |
| [kube-prometheus-stack-serious-chart-review.md](./reference/kube-prometheus-stack-serious-chart-review.md) | Reviewer-facing map of the serious chart: what is proved, partial, and not yet claimable. |
| [helm-quirk-support-matrix.md](./reference/helm-quirk-support-matrix.md) | How each Helm quirk class (hooks, CRDs, lookup, capabilities, secrets, slots, RBAC, webhooks, storage) is handled across the seven lifecycle stages, with honest status per quirk. |
| [fork-vocabulary.md](./reference/fork-vocabulary.md) | Shared vocabulary for base vs derived variants and how names map. |
| [helm-import-contract.md](./reference/helm-import-contract.md) | **Historical.** Contract for graduating a direct Helm render into maintained `cub installer` recipes. |
| [capability-profile-catalog.md](./reference/capability-profile-catalog.md) | Named Kubernetes capability profiles used during render. |
| [generated-fact-receipts.md](./reference/generated-fact-receipts.md) | Generated secrets, certs, random values, and time-value receipt specification. |
| [secret-lifecycle.md](./reference/secret-lifecycle.md) | How rendered Secrets, target Secret facts, and Kubernetes lifecycle Secret state are classified and checked. |
| [observation-freshness-slo.md](./reference/observation-freshness-slo.md) | Freshness states for live observations in a workerless ConfigHub model. |
| [upgrade-rollback-receipts.md](./reference/upgrade-rollback-receipts.md) | Upgrade and rollback receipt shape. |
| [hook-lifecycle-strategy.md](./user/hook-lifecycle-strategy.md) | How Helm hooks are inventoried, classified, translated, or blocked. |
| [direct-cub-helm-model.md](./reference/direct-cub-helm-model.md) | Plugin-specific reference for the separate `cub-helm` command surface and how it differs from durable installer recipes. |

### Variants, Promotion, And Operations

| File | Role |
| --- | --- |
| [variant-creation-artifact.md](./reference/variant-creation-artifact.md) | Reference design for guided variant creation over existing ConfigHub capabilities. |
| [cub-variant-command-surface.md](./user/cub-variant-command-surface.md) | User-facing command surface for current `cub variant` create, promote, and upload operations. |
| [redis-variant-creation-plan.yaml](./reference/redis-variant-creation-plan.yaml) | Concrete Redis variant creation blueprint. |
| [variant-creator-verification.md](./reference/variant-creator-verification.md) | How Creator previews, checks, receipts, UX, agent, and fleet paths are verified. |
| [derived-variant-live-proof.md](./reference/derived-variant-live-proof.md) | First live `cub variant create` execution receipts for derived ConfigHub variants. |
| [lane-test-doctrine.md](./reference/lane-test-doctrine.md) | Core corpus lane-test doctrine for every chart-recipe-variant row. |
| [two-cluster-parity-harness.md](./reference/two-cluster-parity-harness.md) | Strict Helm-vs-installer live parity contract using two vanilla kind clusters. |
| [enterprise-parity-contract.md](./reference/enterprise-parity-contract.md) | Customer-safe extension of the parity model for private Helm, values-only, and Argo ApplicationSet estates. |
| [variant-promotion-worked-example.md](./reference/variant-promotion-worked-example.md) | Worked promotion examples for Redis and managed overlays. |
| [variant-promotion-model.md](./reference/variant-promotion-model.md) | Consolidated model for ConfigHub server-side variant promotion: UX, AX, fleet flow, current top-20 evidence, and product gaps. |
| [promotion-diff-classes.md](./reference/promotion-diff-classes.md) | The four classes every promotion diff entry falls into (inherited, overridden, upstream-added, no-op), the presentation each deserves, and the committed BYO NGINX promotion walked through them. |
| [confighub-promotion-mapping.md](./reference/confighub-promotion-mapping.md) | Mapping between Helm-derived bases, ConfigHub variants, and promotion concepts. |
| [kubara-customized-overlays.md](./corpus/kubara-customized-overlays.md) | Managed wrapper chart plus customer overlay test case. |

Generated proof data for this section lives in:

| Location | Role |
| --- | --- |
| `data/variant-goldens/redis-prod-us-east/` | Generated Redis example: `redis/default` to `prod-us-east` with preview, checks, and receipts. |
| `data/managed-overlay-goldens/external-dns-customer-acme-prod/` | Generated ExternalDNS managed overlay example: wrapper chart plus platform/customer overlay values and route classification. |
| `data/lane-test-matrix/` | Generated lane-test coverage matrix for every chart-recipe-variant row. |
| `runs/derived-variant-execution/` | Live ConfigHub intended-state receipts for derived variant creation. |

### Catalog, Scale, And Refresh

| File | Role |
| --- | --- |
| [helm-community-persona-prd.md](./planning/helm-community-persona-prd.md) | Product requirements for Helm-user personas, free/paid boundaries, and the shift from rendering to day-1/day-2 variant operations. |
| [helm-community-persona-plan.md](./planning/helm-community-persona-plan.md) | Execution plan for making the public repo and catalog valuable to different Helm user personas. |
| [helm-community-persona-reference.md](./reference/helm-community-persona-reference.md) | Reference matrix for personas, free/paid capabilities, day-0/day-1/day-2 value, and variant routing decisions. |
| [user-journey-test-pathways-brief.md](./planning/user-journey-test-pathways-brief.md) | Brief for the user-journey test pathways (persona × decisions × chart-class) and the hook-method validation work. |
| [user-journey-test-pathways-plan.md](./planning/user-journey-test-pathways-plan.md) | Verified research map + build plan for the test pathways: the pathway matrix, phase sequencing, live-run policy, and corrections to the brief. |
| [chart-claim-integrity-audit-2026-06-22.md](./planning/chart-claim-integrity-audit-2026-06-22.md) | Adversarial audit of the generated chart pages for false claims (page contradicts its cited receipt): the verified findings, the two systemic root causes, the clarity issues, and the permanent `chart-claim-integrity` gate that prevents them. |
| [catalog-promotion-review.md](./planning/catalog-promotion-review.md) | Rules for deciding whether a proven chart becomes catalog-supported. |
| [catalog-promotion-next-candidates.md](./planning/catalog-promotion-next-candidates.md) | Candidate charts for the next promotion wave. |
| [serverless-verified-install-plan.md](./planning/serverless-verified-install-plan.md) | Planning model for the no-login verified-install wedge: public catalog package resolution, local apply, in-cluster receipt, and where ConfigHub Server begins. |
| [verified-install-commercial-model.md](./planning/verified-install-commercial-model.md) | Commercial model for verified installs, factory scans, image digest inventory, signed artifacts, refresh SLAs, private catalogs, and fleet security queries. |
| [robust-sceptic-plan.md](./planning/robust-sceptic-plan.md) | Sceptic-facing attack taxonomy and adversarial test plan, including claims register, blast-radius accuracy, torture fixtures, environment matrix, and external reproduction. |
| [corpus-rationalization-plan.md](./planning/corpus-rationalization-plan.md) | Named redundancy map across the data views (lane truth, hook family, readiness family) with merge/retire queue and the rules that stop view re-accretion. |
| [maintenance-strategy.md](./planning/maintenance-strategy.md) | Maintenance NOTE: the free-tier daily-refresh SLA for public data and tests, perpetual append-only retention of all public data and its changes, and the free/paid boundary backed by a larger daily-updated private corpus. |
| [where-does-my-hook-go.md](./planning/where-does-my-hook-go.md) | Problem analysis and solution proposal generalizing the hook disposition model (observed/routed/per-target/refused) to every Helm behavior that does not survive a config-only render: named routes, the default-plus-legible-off-ramp requirement for humans and agents, a phased plan, and the #684 review notes. |
| [hook-route-execution-plan.md](./planning/hook-route-execution-plan.md) | Scope for executing hook lifecycle routes (closing automatic:false): what each route class needs, GitOps-native emission vs product-direct cub execution, the execution receipt, and the phasing so hooks are automated and audited rather than run by hand. |
| [top20-full-proof-target.md](./planning/top20-full-proof-target.md) | Definition and status of the top-20 full proof milestone. |
| [../data/top50-completion/summary.md](../data/top50-completion/summary.md) | Generated fifty-task completion plan: current status, evidence, verification command, and the next step for every agreed programme outcome. |
| [top500-matrix-refresh-review.md](./planning/top500-matrix-refresh-review.md) | How the top-500 analysis should be regenerated and interpreted. |
| [latest-top20-refresh-plan.md](./planning/latest-top20-refresh-plan.md) | Latest-version refresh plan for the supported top-20 charts. |
| [upgrade-story-plan.md](./planning/upgrade-story-plan.md) | Upgrade proof lane: old/new rendered sets, lifecycle review, live before/after observation, and scoped support decision. |
| [legacy-patch-review.md](./planning/legacy-patch-review.md) | Review lane for older chart versions and patch support. |
| [../data/attack-plan-workdown/summary.md](../data/attack-plan-workdown/summary.md) | Generated workdown for import, gaps, variants, production, runtime/GitOps, latest-version candidates, and image digests. |
| [../data/refresh-survival/summary.md](../data/refresh-survival/summary.md) | Generated refresh-survival surface for current supported versions, upstream update candidates, and the kube-prometheus-stack upgrade seed. |
| [../data/hook-lifecycle/summary.md](../data/hook-lifecycle/summary.md) | Generated hook lifecycle queue and required receipt paths. |
| [known-adversarial-charts.md](./corpus/known-adversarial-charts.md) | Public chart set used to exercise difficult Helm behaviors. |
| [quirk-coverage.md](./reference/quirk-coverage.md) | Which Helm quirks we track, scan-but-don't-surface, or don't track yet — the honest taxonomy audit. |
| [verification-properties.md](./reference/verification-properties.md) | The catalog's acceptance contract: properties every proven chart must satisfy. |
| [next-20-tasks.md](./planning/next-20-tasks.md) | Distilled near-term catalog task queue. |

### Redis Proof Specs

The seven separate specifications that used to sit here are now one document,
[redis-worked-example.md](./reference/redis-worked-example.md), listed under
Installer And Proof Contracts above. Redis is the reference chart, so its lanes
are the ones written out in full; every later chart is generated from a
declarative spec through `scripts/lib/proof-kit.mjs`.

### Demo Docs

| Location | Role |
| --- | --- |
| [demo/redis/demo-script.md](demo/redis/demo-script.md) | Redis walkthrough script. |
| [demo/redis/function-scan-lane.md](demo/redis/function-scan-lane.md) | Redis ConfigHub function scan lane. |
| [demo/redis/safe-ops-lane.md](demo/redis/safe-ops-lane.md) | Redis safe operation lane. |
| [demo/redis/ux-acceptance.md](demo/redis/ux-acceptance.md) | Redis UX acceptance criteria. |

### Tests

| Location | Role |
| --- | --- |
| [../tests/README.md](../tests/README.md) | Entry point for the repo's test material. |
| [../tests/npm-scripts.md](../tests/npm-scripts.md) | NPM script guide: what, why, how, mutability, and recommended checks by change type. |
| [../tests/strategy.md](../tests/strategy.md) | Long-term catalog testing strategy. |
| [../tests/runbook.md](../tests/runbook.md) | Reproducible per-chart runtime test procedure. |
| [../tests/findings.md](../tests/findings.md) | Current runtime findings and guardrails. |
| [../tests/adversarial-strategy.md](../tests/adversarial-strategy.md) | Adversarial usage-test methodology. |

### Operating Skills

These docs turn repeated hard-chart work into reusable operating knowledge for
humans and agents. They are not product proof tables, and they do not create a
dependency on Pilot or any other external demo runner.

| File | Role |
| --- | --- |
| [skills/README.md](./skills/README.md) | Entry point for helm-expt operating skills and common rules. |
| [skills/live-parity.md](./skills/live-parity.md) | How to run and classify live Helm-vs-ConfigHub parity, GitOps/OCI, kind, and cub-scout evidence. |
| [skills/large-app-evidence-funnel.md](./skills/large-app-evidence-funnel.md) | How to break a 100+ Unit app into rendered, uploaded, pulled, synced, converged, and controller-health stages. |
| [skills/target-facts-and-lifecycle.md](./skills/target-facts-and-lifecycle.md) | How to route existing Secrets, CRDs, APIService readiness, topology, storage, and generated runtime state. |
| [skills/hook-and-secret-lifecycle.md](./skills/hook-and-secret-lifecycle.md) | How to classify Helm hooks and Secret lifecycle rows without claiming execution from render evidence. |
| [skills/serious-chart-playbooks.md](./skills/serious-chart-playbooks.md) | Start points for kube-prometheus-stack, Consul, cert-manager, External Secrets, Loki, and Argo Workflows. |

### Planning, Review, And Communications

These files support project planning, review, and public explanation. They are
not the primary user path.

| File | Role |
| --- | --- |
| [roadmap.md](./planning/roadmap.md) | Canonical roadmap index: active workstreams, release guardrails, issue trackers, and which planning files are authoritative versus historical. |
| [nvidia-fleet-catalog-requirements.md](./planning/nvidia-fleet-catalog-requirements.md) | Requirements baseline for CRD-defined fleet reconciliation, vetted signed digests, build/install boundaries, fleet classes, interruption-safe upgrades, separate confidence evidence, and the unmeasured 100–1,000 scale target. |
| [../data/top50-completion/summary.md](../data/top50-completion/summary.md) | Canonical generated completion view for the agreed Top 50. Source: `config-catalog/top50.yaml`; verifier: `npm run top50:completion:verify`. |
| [agreed-execution-plan.md](./planning/agreed-execution-plan.md) | Consolidated doctrine and historical execution record. Use current handover, status dashboard, and next-task docs for current counts. |
| [current-handover.md](./planning/current-handover.md) | Current pickup snapshot, including the base-variant versus derived ConfigHub variant vocabulary. |
| [large-machine-handover.md](./planning/large-machine-handover.md) | Strict handover for a Codex instance that can run live Kubernetes and GitOps proof lanes. |
| [large-machine-roadmap.md](./planning/large-machine-roadmap.md) | Outcome-driven roadmap for live parity, target-bound derived variants, chart quirks, and docs organization. |
| [next-execution-plan.md](./planning/next-execution-plan.md) | Current execution plan and near-term backlog. |
| [backend-seven-day-plan.md](./planning/backend-seven-day-plan.md) | Historical 42-task backend checklist and dated evidence record; current execution is in workshop-execution-plan.md. |
| [next-execution-plan-2026-06-helm-proof.md](./planning/next-execution-plan-2026-06-helm-proof.md) | **Historical.** Helm-proof execution programme, retained for traceability after the current plan moved to the cross-format check, retain, promotion, release, and observation journey. |
| [serverless-verified-install-plan.md](./planning/serverless-verified-install-plan.md) | Product planning for `cub installer` as a no-login verified-install transcript and upgrade path into ConfigHub. |
| [verified-install-commercial-model.md](./planning/verified-install-commercial-model.md) | Paid-tier planning for scan receipts, image digest inventory, signed artifacts, private catalogs, and fleet-wide security operations. |
| [robust-sceptic-plan.md](./planning/robust-sceptic-plan.md) | Attack model and adversarial test queue for public claims, lifecycle gaps, blast-radius prediction, and external reproduction. |
| [issue-backlog.md](./planning/issue-backlog.md) | Issue index and execution order. |
| [independent-review-brief.md](./planning/independent-review-brief.md) | Brief for an independent product/technical review. |
| [review-prompts.md](./planning/review-prompts.md) | Longer review prompts for structured critique. |
| [pilot-adversarial-testing.md](./planning/pilot-adversarial-testing.md) | Plan for adversarial testing with external automation. |
| [pilot-demo-proof-plan.md](./planning/pilot-demo-proof-plan.md) | The demo-proof plan: the head-to-head benchmark design (bare model+helm versus Pilot+substrate), the agent-drivable variant generator, and the switch-effect maps, with the honest-run protocol. |
| [outside-user-test.md](./planning/outside-user-test.md) | Fifteen-minute outside-user protocol for testing whether the public site and docs explain the product. |
| [blog-posts.md](./planning/blog-posts.md) | Public writing plan. |
| [dedicated-website-plan.md](./planning/dedicated-website-plan.md) | Standalone website plan. |
| [house-voice.md](./planning/house-voice.md) | The house voice for all tech copy: the Fowler/Jobs/Dickens hybrid, ten rules, ready-to-apply before/after rewrites of the front-door site surfaces (Get Started, How It Works, chart-page intro), and how to check it (Flesch 60–70). |
| [onboarding-and-entry-paths.md](./planning/onboarding-and-entry-paths.md) | Doctrine for one canonical ConfigHub tutorial, short Helm/AICR/OCI/YAML entry paths, distinct local/anonymous/managed choices, and STE limits for the Try page. |
| [free-path-pitch.md](./planning/free-path-pitch.md) | The free-path value proposition: lead with a "look before you install" pre-flight check, keep parity as a quiet assurance, and separate ship-now copy from future security and AI builds. |
| [server-account-pitch.md](./planning/server-account-pitch.md) | The account value proposition: your versions, your apps, your releases, plus the shipped-versus-frontier wording that ties the homepage variant and Apps boxes together. |
| [house-layout.md](./planning/house-layout.md) | The house layout (companion to house-voice): seven principles drawn from hall.kvick.dev — narrow prose, hairline sections, terminal-card commands, two-column hero, light card grid, one accent, restraint — plus the terminal-card pattern and where to apply it. |
| [agent-experience-audit.md](./planning/agent-experience-audit.md) | Audit for the agent/operator docs: website pages stay for users, agent instructions live in repo Markdown, and catalog changes are out of scope for the first pass. |
| [agent-experience-worklog.md](./planning/agent-experience-worklog.md) | Running log of observed agent friction and the fixes made. |
| [get-started-rewrite-brief.md](./planning/get-started-rewrite-brief.md) | Brief for Codex to rewrite the generated Get Started page (try.html) install-first around parity of outcomes: the full new copy, the recipe-vs-package explanation of `--pull`, verified commands, and generator notes. |
| [persona-ux-rerun-2026-06-22.md](./planning/persona-ux-rerun-2026-06-22.md) | Rerun of the public-site persona UX audit after the adoption-lens site updates, including page metrics, eight persona findings, and ranked follow-up work. |
| [persona-ux-audit-2026-06-22.md](./planning/persona-ux-audit-2026-06-22.md) | Ten-persona public-site audit after the homepage and guide restructuring, with verified findings and the next ranked UX fixes. |
| [fuzz-corpus-tests-roadmap.md](./planning/fuzz-corpus-tests-roadmap.md) | Roadmap for the non-website work (corpus, tests, fuzz, migration-UX): the test-our-tool principle, the persona taxonomy (F/G/cub-fuzz/Helm-migrant), the offline-first PR sequence, and the deferred live work. |
| [helm-vs-cub-adoption-audit.md](./planning/helm-vs-cub-adoption-audit.md) | Adoption audit for places where cub is worse than or more confusing than plain Helm on the common journey, with each gap marked solved, managed, partial, or unmanaged. |
| [per-chart-fact-sheet-spec.md](./planning/per-chart-fact-sheet-spec.md) | Design spec for the per-chart website page: section list, the exact data source per field, and a solid/partial/needs-more-testing status for each, plus the "level of support vs evidence depth" rule. |
| [archive/README.md](./planning/archive/README.md) | **Historical.** Planning snapshots retained for traceability. |

## Upstream evidence ownership

| Document | Role |
| --- | --- |
| [kubara-upstream-evidence.md](./planning/kubara-upstream-evidence.md) | Pinned Kubara receipt provenance, refresh procedure and the remaining live-proof ownership cutover. |

## Naming Rules

- User entry points should have plain names: `README.md`, `CATALOG.md`,
  `how-the-harness-works.md`.
- Keep the primary user docs small. Generated proof files are allowed to be
  numerous because they are evidence, not a required reading path.
- Dated files are historical handoff snapshots. New standing plans should use
  undated names.
- A doc a newer page or plan has replaced keeps its place and its URL. Mark it
  **Historical.** at the start of its description here instead of moving it.
- Generated files should stay near the artifacts they summarize.
- Recipe-level docs belong under `recipes/`.
- Executable package docs belong under `packages/`.
- Proof summaries and matrix outputs belong under `data/`.
- Product guidance and implementation plans belong under `docs/`.
