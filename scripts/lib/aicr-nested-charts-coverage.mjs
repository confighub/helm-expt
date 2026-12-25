// The charts the two retained AICR EKS training entries pin
// (examples/aicr/eks-h100-training-kubeflow-v0-20-0 and -v1-0-0) that were not
// yet standalone Catalog entries at the pinned version. A chart held only as a
// nested source inside an AICR entry is not a Catalog entry, so each is added
// here at every version those two entries pin, addressed by its exact archive
// URL and SHA-256.
//
// Seven charts were not in the Catalog at all: kai-scheduler, nodewright,
// dra-driver-nvidia-gpu, kubeflow-trainer, node-feature-discovery,
// aws-efa-k8s-device-plugin and k8s-ephemeral-storage-metrics. Three were in the
// Catalog at another version: aws-ebs-csi-driver, kube-prometheus-stack and
// prometheus-operator-crds.
//
// Every archive was pulled with no registry credentials on 2026-10-08. Where the
// AICR v0.20.0 entry retains a nested-render receipt for the chart, the SHA-256
// here equals the one that receipt records. kai-scheduler v0.16.9, nodewright
// v0.19.0 and dra-driver-nvidia-gpu 0.5.0 are pinned only by the AICR v1.0.0
// entry, which retains no nested render, so their SHA-256 is the digest of the
// archive the tag returned on that day; `ociManifestDigest` records the registry
// manifest it came from. The proof verifies the archive SHA-256, not the tag, so
// a moved tag fails the check instead of changing the entry.
//
// `script` is the proof declaration that renders and packages the chart, and
// `candidate` selects the entry inside scripts/lib/aicr-nested-chart-candidates.mjs.
// `lifecycle` names the generator that packages the chart's Helm hook objects as
// recorded lifecycle actions. `targetFacts` says the bases declare target facts,
// so the CRD bundle is synced into the package after it is generated.
//
// scripts/nvidia-gpu-stack-coverage.mjs --set aicr-nested-charts runs this list.

const entry = (repository, chart, version, url, sha256, script, extra = {}) =>
  Object.freeze({
    canonicalIdentity: `${repository}/${chart}`,
    repository,
    chart,
    version,
    url,
    sha256,
    script,
    ...extra,
    recipePath: `recipes/${repository}/${chart}/${version}`,
    packagePath: `packages/${repository}/${chart}/${version}`,
  });

const generic = "aicr-nested-charts-proof.mjs";
const hooks = { lifecycle: "generate-gpu-operator-packaged-lifecycle.mjs", targetFacts: true };

export const AICR_NESTED_CHART_ADDITIONS = Object.freeze([
  // kai-scheduler: AICR v0.20.0 pins v0.14.1 and AICR v1.0.0 pins v0.16.9.
  entry("kai-scheduler", "kai-scheduler", "v0.14.1", "oci://ghcr.io/kai-scheduler/kai-scheduler/kai-scheduler:v0.14.1", "7ae052b56e752975eeac0ebb5de381f5eadf51207872c95f98eefd2901c4be4e", generic, {
    candidate: "kai-scheduler",
    ...hooks,
    ociManifestDigest: "sha256:84d78050c5f0028298bcfa8c4a7210488e0b37c0d95f64a28d58d1258c762f7e",
  }),
  entry("kai-scheduler", "kai-scheduler", "v0.16.9", "oci://ghcr.io/kai-scheduler/kai-scheduler/kai-scheduler:v0.16.9", "2f2f8080729c530fab41c5bc24717dfb29c9d5b39963c5eb9d82d10e96f8ab9d", generic, {
    candidate: "kai-scheduler",
    ...hooks,
    ociManifestDigest: "sha256:7447f89caa98f1ac60829d2e584f3d84c18029ef634b1cb4db017fce1b80ea66",
  }),
  // AICR v1.5.0 pins v0.18.8. The retained v1.5.0 bundle supplies the values of its AICR base.
  entry("kai-scheduler", "kai-scheduler", "v0.18.8", "oci://ghcr.io/kai-scheduler/kai-scheduler/kai-scheduler:v0.18.8", "eb51f65b4a81694119c62de204039a9a0cc1f535ce726393105c58025488339c", generic, {
    candidate: "kai-scheduler",
    ...hooks,
    ociManifestDigest: "sha256:f0467bcf28c6f4cc22e93ad18cefb8bfed287eec08977c9db02c6374729e4682",
  }),
  // nodewright (formerly Skyhook): AICR v0.20.0 pins v0.17.1 and AICR v1.0.0 pins v0.19.0.
  entry("nvidia", "nodewright", "v0.17.1", "oci://ghcr.io/nvidia/nodewright/charts/nodewright:v0.17.1", "a75b0b3183e091e13207cd9b7693e0e612ea178bac8970398e101c7b9f2b4854", generic, {
    candidate: "nodewright",
    ...hooks,
    ociManifestDigest: "sha256:60690039b1257c6d9253da581036a20800a4e767849debb37c30b05d5b5bdf17",
  }),
  entry("nvidia", "nodewright", "v0.19.0", "oci://ghcr.io/nvidia/nodewright/charts/nodewright:v0.19.0", "24c507791b3fd10cd4fba44831e621d98a7f9faa7833a81add0357bf2d7307ff", generic, {
    candidate: "nodewright",
    ...hooks,
    ociManifestDigest: "sha256:ee6fc840dbe22d0db7e4e080ef411c4f3dbf54257ae6ff523f938335103c26bd",
  }),
  // AICR v1.5.0 pins v0.22.0. The retained v1.5.0 bundle supplies the values of its AICR base.
  entry("nvidia", "nodewright", "v0.22.0", "oci://ghcr.io/nvidia/nodewright/charts/nodewright:v0.22.0", "188787dfb31d827651f8d3698650862e36c107ca55a18081914fa32eca4cd0a1", generic, {
    candidate: "nodewright",
    ...hooks,
    ociManifestDigest: "sha256:85abd09cabdaeb83c7e3915d56e1c5ba287f3a7a5bf997ab62ba8ba80c727282",
  }),
  // dra-driver-nvidia-gpu: AICR v0.20.0 pins 0.4.1 and AICR v1.0.0 pins 0.5.0.
  entry("dra-driver-nvidia", "dra-driver-nvidia-gpu", "0.4.1", "oci://registry.k8s.io/dra-driver-nvidia/charts/dra-driver-nvidia-gpu:0.4.1", "c1c316f6bdcfe5fed3ff649cff1b43be50d27d0cb1aaf9d29e7bdca1eaa331ce", generic, {
    candidate: "dra-driver-nvidia-gpu",
    targetFacts: true,
    ociManifestDigest: "sha256:7a00373fdef1025f27ebb1d353719446bbbe6ec4697e9a503c5ffd7e4f1525dd",
  }),
  entry("dra-driver-nvidia", "dra-driver-nvidia-gpu", "0.5.0", "oci://registry.k8s.io/dra-driver-nvidia/charts/dra-driver-nvidia-gpu:0.5.0", "c7ca3dc31a6fa8b85c6fd5ee40948cf8d9162e32f20db9fc085113b4035e8b35", generic, {
    candidate: "dra-driver-nvidia-gpu",
    targetFacts: true,
    ociManifestDigest: "sha256:47e43e3fbcaf525accef5b5ad14d87e80e19ef1549839495dcb0eabd06ff3bbe",
  }),
  // AICR v1.5.0 pins 0.5.1. The retained v1.5.0 bundle supplies the values of its AICR base.
  entry("dra-driver-nvidia", "dra-driver-nvidia-gpu", "0.5.1", "oci://registry.k8s.io/dra-driver-nvidia/charts/dra-driver-nvidia-gpu:0.5.1", "287520a2f8c8c1a33038d4d8638cfb83c56919a76f2bc701cd598a1c6f56fab2", generic, {
    candidate: "dra-driver-nvidia-gpu",
    targetFacts: true,
    ociManifestDigest: "sha256:43a177ebd628565fff5c78a2e489e455161cbfd3e3ecdd3e80e50318c7d40ff1",
  }),
  // Both AICR entries pin the versions below.
  entry("kubeflow", "kubeflow-trainer", "2.2.0", "oci://ghcr.io/kubeflow/charts/kubeflow-trainer:2.2.0", "34191da2886a91d9effb0543087ef0ad19b870b094c336c2ca34f474cba0030e", generic, {
    candidate: "kubeflow-trainer",
    targetFacts: true,
    ociManifestDigest: "sha256:332c2e6a31e7497af6bafa5aa44b07f17709d5555e9ee9a16a1b95e1c389d478",
  }),
  // AICR v1.5.0 pins 2.4.0. The retained v1.5.0 bundle supplies the values of its AICR base.
  entry("kubeflow", "kubeflow-trainer", "2.4.0", "oci://ghcr.io/kubeflow/charts/kubeflow-trainer:2.4.0", "b3aabe73ed562499ee35a71675257423ce3d7767c6d2f8e0a3d677dcea79110a", generic, {
    candidate: "kubeflow-trainer",
    targetFacts: true,
    ociManifestDigest: "sha256:2234be436c58ea843e1e82a9d5c74add9f4bfd12847877052efd9a1d447427e8",
  }),
  // AICR v1.5.0 pins 0.20.1. The retained v1.5.0 bundle supplies the values of its AICR base.
  entry("node-feature-discovery", "node-feature-discovery", "0.20.1", "https://github.com/kubernetes-sigs/node-feature-discovery/releases/download/v0.20.1/node-feature-discovery-chart-0.20.1.tgz", "c7e2a38ca3bf0faca5ec7ce0981eeb24bf249407748b35a4b6f087f5a8c7acdd", generic, {
    candidate: "node-feature-discovery",
    ...hooks,
  }),
  entry("node-feature-discovery", "node-feature-discovery", "0.19.0", "https://github.com/kubernetes-sigs/node-feature-discovery/releases/download/v0.19.0/node-feature-discovery-chart-0.19.0.tgz", "9e93b360e6167b782759026de40ba9d68d44c3e8b0b53b735592ad48fd3339ad", generic, {
    candidate: "node-feature-discovery",
    ...hooks,
  }),
  // The archive's Chart.yaml names the version v0.5.29. The AICR Applications ask for 0.5.29, which Helm resolves to it.
  entry("eks", "aws-efa-k8s-device-plugin", "v0.5.29", "https://aws.github.io/eks-charts/aws-efa-k8s-device-plugin-v0.5.29.tgz", "078610ef669714f39be77d133674c7721fb3ca123213b3d6b16938c8c0d2e034", generic, {
    candidate: "aws-efa-k8s-device-plugin",
  }),
  // The repository index at https://jmcgrath207.github.io/k8s-ephemeral-storage-metrics/chart lists this URL and this digest for 1.19.2.
  entry("k8s-ephemeral-storage-metrics", "k8s-ephemeral-storage-metrics", "1.19.2", "https://github.com/jmcgrath207/k8s-ephemeral-storage-metrics/releases/download/1.19.2/k8s-ephemeral-storage-metrics-1.19.2.tgz", "50efd37764505551f24752c3806e63458be775fc8c10fb1c68fe1f62b5ed4cf1", generic, {
    candidate: "k8s-ephemeral-storage-metrics",
    targetFacts: true,
  }),
  // AICR v1.5.0 pins 1.21.3. The repository index lists this URL and this digest for it. The retained v1.5.0 bundle
  // (examples/aicr/retained-bundles/eks-h100-training-kubeflow-v1-5-0) supplies the values of its AICR base.
  entry("k8s-ephemeral-storage-metrics", "k8s-ephemeral-storage-metrics", "1.21.3", "https://github.com/jmcgrath207/k8s-ephemeral-storage-metrics/releases/download/1.21.3/k8s-ephemeral-storage-metrics-1.21.3.tgz", "64f916134aeb805b41bc3245beb05384c4637c6e0a37418a4f3830743b07ef8d", generic, {
    candidate: "k8s-ephemeral-storage-metrics",
    targetFacts: true,
  }),
  // Already Catalog entries at another version.
  entry("aws-ebs-csi-driver", "aws-ebs-csi-driver", "2.59.0", "https://github.com/kubernetes-sigs/aws-ebs-csi-driver/releases/download/helm-chart-aws-ebs-csi-driver-2.59.0/aws-ebs-csi-driver-2.59.0.tgz", "adb1961abcced2b66c49d4f64885d63b2fd824310c8d4f99c52c7d2c0193b118", generic, {
    candidate: "aws-ebs-csi-driver",
  }),
  // kube-prometheus-stack 84.4.0 is declared with the generic proof, not with kube-prometheus-stack-proof.mjs; the
  // candidate says why. Its AICR bases take their CRD bundle from the prometheus-operator-crds 28.0.1 entry below.
  entry("prometheus-community", "kube-prometheus-stack", "84.4.0", "https://github.com/prometheus-community/helm-charts/releases/download/kube-prometheus-stack-84.4.0/kube-prometheus-stack-84.4.0.tgz", "87bac65f32a358eeb52bda426cff20dd2fe3f1b61babe0b35866392bdd2721dd", generic, {
    candidate: "kube-prometheus-stack",
    ...hooks,
  }),
  // AICR v1.5.0 pins 88.6.5. It is declared with the hand-written proof, so it keeps the bases and the admission-webhook
  // setup route of 88.6.3, whose hook image it shares. The repository index lists this URL and this digest for it.
  entry("prometheus-community", "kube-prometheus-stack", "88.6.5", "https://github.com/prometheus-community/helm-charts/releases/download/kube-prometheus-stack-88.6.5/kube-prometheus-stack-88.6.5.tgz", "059635123b23ca91ed4d8e4101989d88a9d1f728d9200f83d575d9febd1c634f", "kube-prometheus-stack-proof.mjs", {
    lifecycle: "generate-kps-packaged-lifecycle.mjs",
    lifecycleArgs: [],
    // The route is not live qualified, so its README says so. The recipe itself is not an offline candidate.
    lifecycleEnv: { HELM_EXPT_PROOF_OFFLINE_CANDIDATE: "1" },
  }),
  entry("prometheus-community", "prometheus-operator-crds", "28.0.1", "https://github.com/prometheus-community/helm-charts/releases/download/prometheus-operator-crds-28.0.1/prometheus-operator-crds-28.0.1.tgz", "bc011e24c1e053955c11b0648cf73a4204bf0f8883d9427d7c50f4553dfd0129", generic, {
    candidate: "prometheus-operator-crds",
    targetFacts: true,
  }),
  // AICR v1.5.0 pins 31.0.1. The repository index lists this URL and this digest for it. The retained v1.5.0 bundle
  // supplies the values of its AICR base.
  entry("prometheus-community", "prometheus-operator-crds", "31.0.1", "https://github.com/prometheus-community/helm-charts/releases/download/prometheus-operator-crds-31.0.1/prometheus-operator-crds-31.0.1.tgz", "105a22a9f9aee1a42d367e1ffe7d613716087b74b341c2b184fb3492e565e1cc", generic, {
    candidate: "prometheus-operator-crds",
    targetFacts: true,
  }),
  // AICR v1.5.0 pins 5.4.3. The repository index lists this URL and this digest for it. The retained v1.5.0 bundle
  // supplies the values of its AICR base.
  entry("prometheus-community", "prometheus-adapter", "5.4.3", "https://github.com/prometheus-community/helm-charts/releases/download/prometheus-adapter-5.4.3/prometheus-adapter-5.4.3.tgz", "52c0e217395a76e5d06aa5e867a841682032ebaff9d7d32c4bb7a92d2366ef3d", generic, {
    candidate: "prometheus-adapter",
  }),
  // AICR v1.5.0 pins 1.20.5, declared with the hand-written proof the other Catalog versions of cert-manager use. The
  // repository index lists this URL and this digest for v1.20.5.
  entry("jetstack", "cert-manager", "v1.20.5", "https://charts.jetstack.io/charts/cert-manager-v1.20.5.tgz", "1cd093ea8b069bd136acfdc8d20002096e880ce0944854e78b4448cfb7aa8a15", "cert-manager-proof.mjs", {
    targetFacts: true,
  }),
]);

// Held out. A chart version that was prepared and is not in the list above is
// named here with the reason, and --list prints it as held out. A chart enters
// the Catalog only after its chart licence and the source of that licence are
// recorded (data/chart-licenses/chart-licenses.yaml). Nothing is held today:
// node-feature-discovery 0.19.0 and aws-efa-k8s-device-plugin v0.5.29 were held
// until their licences were read, and both are in the list above.
export const AICR_NESTED_CHART_HELD = Object.freeze([]);

// Discovery roles, in the vocabulary of scripts/lib/catalog-roles.mjs (cache,
// database, ingress, certificates, metrics, logs, secrets, queue, gpu), only
// where that vocabulary honestly fits. A role is discovery only: it claims no
// readiness, compatibility or support. A chart with no row here gets no role.
//
// No role: kai-scheduler (a scheduler), nodewright (node configuration),
// kubeflow-trainer (training jobs), aws-ebs-csi-driver (storage) and
// prometheus-operator-crds (CRDs only, no workload). The vocabulary has no word
// for any of them.
//
// A role assignment is keyed by a base-variant record and that record's
// configuration digest, and base-variant records exist only after publication.
// scripts/assign-nvidia-gpu-stack-roles.mjs --set aicr-nested-charts writes
// these once the records exist.
export const AICR_NESTED_CHART_ROLES = Object.freeze({
  "kube-prometheus-stack": {
    role: "metrics",
    componentType: "operator",
    rationale:
      "The retained operator and Prometheus custom resource describe an operator-managed monitoring stack; the operator cannot start until the admission Secret exists, and the CRDs and target readiness still require checks.",
  },
  "k8s-ephemeral-storage-metrics": {
    role: "metrics",
    componentType: "agent",
    rationale:
      "The Deployment exports each pod's ephemeral storage use as Prometheus metrics; it stores and queries nothing, and needs a Prometheus that scrapes its ServiceMonitor.",
  },
  "dra-driver-nvidia-gpu": {
    role: "gpu",
    componentType: "agent",
    rationale:
      "The kubelet plugin DaemonSet publishes NVIDIA devices to Kubernetes through Dynamic Resource Allocation; with GPU allocation off, as in the default and AICR bases, it publishes ComputeDomain devices only; it supplies no GPU hardware and no driver.",
  },
});

export function aicrNestedChartAddition(chart, version) {
  return AICR_NESTED_CHART_ADDITIONS.find((item) => item.chart === chart && item.version === version) ?? null;
}
