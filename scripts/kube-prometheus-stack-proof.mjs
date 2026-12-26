// kube-prometheus-stack proof.
//
// Chart-specific declaration only; all generate/verify/package machinery lives in
// scripts/lib/proof-kit.mjs. CLI surface unchanged. Supports the multi-version
// harness env overrides (HELM_EXPT_CHART_VERSION / HELM_EXPT_PROOF_OUTPUT_ROOT) via
// the kit.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { aicrRetainedBundleValues } from "./lib/aicr-retained-bundle-values.mjs";
import { runProofCli } from "./lib/proof-kit.mjs";
import { compareVersions } from "./lib/ghcr-packages.mjs";
import { reviewedExpectations } from "./lib/reviewed-expectations.mjs";
import { takesNamespaceStep } from "./lib/namespace-step.mjs";
import { identityFor, repoRoot } from "./lib/proof-common.mjs";

// Keep the candidate's connection checks in the existing chart self-test gate.
if (process.argv.includes("--verify-proof-self-test")) {
  const result = spawnSync(process.execPath, [
    "--test",
    fileURLToPath(new URL("../tests/prometheus-operator-minimal.test.mjs", import.meta.url)),
    fileURLToPath(new URL("../tests/kube-prometheus-stack-minimal-candidate.test.mjs", import.meta.url)),
    fileURLToPath(new URL("../tests/kps-minimal-lifecycle.test.mjs", import.meta.url)),
    fileURLToPath(new URL("../tests/prometheus-operator-minimal-live.test.mjs", import.meta.url)),
  ], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const minimalCandidate = process.env.HELM_EXPT_KPS_MINIMAL_CANDIDATE === "1";
const proofOutputRoot = process.env.HELM_EXPT_PROOF_OUTPUT_ROOT ?? "";
const minimalCandidateArchiveSHA256 = "b846cc368aaafd122148c8eec9b361d3893c6068d6301ec20d41c8023dcd8c88";
if (minimalCandidate) {
  if (process.env.HELM_EXPT_PROOF_OFFLINE_CANDIDATE !== "1") {
    throw new Error("HELM_EXPT_KPS_MINIMAL_CANDIDATE=1 requires HELM_EXPT_PROOF_OFFLINE_CANDIDATE=1");
  }
  if (!proofOutputRoot || resolve(repoRoot, proofOutputRoot) === resolve(repoRoot)) {
    throw new Error("HELM_EXPT_KPS_MINIMAL_CANDIDATE=1 requires an isolated HELM_EXPT_PROOF_OUTPUT_ROOT");
  }
  if ((process.env.HELM_EXPT_CHART_ARTIFACT_SHA256 ?? "").replace(/^sha256:/, "") !== minimalCandidateArchiveSHA256) {
    throw new Error("HELM_EXPT_KPS_MINIMAL_CANDIDATE=1 requires the reviewed kube-prometheus-stack 87.19.2 archive SHA256");
  }
}

const chartVersion = process.env.HELM_EXPT_CHART_VERSION ?? "85.3.3";
if (minimalCandidate && chartVersion !== "87.19.2") {
  throw new Error("HELM_EXPT_KPS_MINIMAL_CANDIDATE=1 only supports kube-prometheus-stack 87.19.2");
}
const minimalValuesText = readFileSync(
  fileURLToPath(new URL("../examples/prometheus-operator-minimal/values.yaml", import.meta.url)),
  "utf8",
);
const chart = {
  repository: "prometheus-community",
  repositoryURL: "https://prometheus-community.github.io/helm-charts",
  name: "kube-prometheus-stack",
  version: chartVersion,
  releaseName: "kube-prometheus-stack",
  namespace: "monitoring",
  kubeVersion: "1.30.0",
};

const versionExpectations = {
  "85.3.3": { defaultObjects: 124, noCrdsObjects: 114 },
  "86.1.0": { defaultObjects: 124, noCrdsObjects: 114 },
  "87.15.1": { defaultObjects: 125, noCrdsObjects: 115, existingSecretObjects: 124 },
  "87.19.2": { defaultObjects: 125, noCrdsObjects: 115, existingSecretObjects: 124 },
  "88.6.3": { defaultObjects: 125, noCrdsObjects: 115, existingSecretObjects: 124 },
  "88.6.5": { defaultObjects: 125, noCrdsObjects: 115, existingSecretObjects: 124, aicrObjects: 11 },
};
const expected = reviewedExpectations("kube-prometheus-stack", chart.version, versionExpectations, import.meta.url, { optional: ["aicrObjects"] });
// AICR v1.5.0 pins 88.6.5.
const aicr = chart.version === "88.6.5"
  ? aicrRetainedBundleValues({ component: "007-kube-prometheus-stack", application: "kube-prometheus-stack", chart })
  : null;
const hasExistingSecretBase = compareVersions(chart.version, "87.15.1") >= 0;

const prometheusOperatorCRDs = [
  "alertmanagerconfigs.monitoring.coreos.com",
  "alertmanagers.monitoring.coreos.com",
  "podmonitors.monitoring.coreos.com",
  "probes.monitoring.coreos.com",
  "prometheusagents.monitoring.coreos.com",
  "prometheuses.monitoring.coreos.com",
  "prometheusrules.monitoring.coreos.com",
  "scrapeconfigs.monitoring.coreos.com",
  "servicemonitors.monitoring.coreos.com",
  "thanosrulers.monitoring.coreos.com",
];

const packagedLifecycleRoot =
  "prerequisites/kube-prometheus-stack-lifecycle";

// Fields that hold the install namespace and that set-namespace does not
// rewrite. The kit puts these steps after set-namespace and checks the result
// against what Helm renders into another namespace. The versions published
// before the namespace step do not take them.
//
// They are one step and not five because the installer reads every object in
// the package again for each step, and the ten CRDs make that slow: a setup
// with eleven steps took over a minute, against two seconds with none.
const inInstallNamespace = {
  selector: String.raw`sub("namespace=\"monitoring\""; "namespace=\"{{ .Namespace }}\"")`,
  address: String.raw`sub("\.monitoring:"; ".{{ .Namespace }}:")`,
};
const namespaceFieldSteps = [
  {
    description:
      "Alerting rules, ServiceMonitors, the Prometheus and Alertmanager resources and Grafana's data sources name the install namespace.",
    invocations: [
      {
        name: "set-yq",
        args: [
          [
            `(select(.kind == "PrometheusRule") | .spec.groups[].rules[].expr) |= ${inInstallNamespace.selector}`,
            `(select(.kind == "PrometheusRule") | .spec.groups[].rules[] | select(.annotations.description != null) | .annotations.description) |= ${inInstallNamespace.selector}`,
            `(select(.kind == "ServiceMonitor" and .spec.namespaceSelector.matchNames != null) | .spec.namespaceSelector.matchNames[] | select(. == "monitoring")) = "{{ .Namespace }}"`,
            `(select((.kind == "Alertmanager" or .kind == "Prometheus") and .spec.externalUrl != null) | .spec.externalUrl) |= ${inInstallNamespace.address}`,
            `(select(.kind == "Prometheus" and .spec.alerting.alertmanagers != null) | .spec.alerting.alertmanagers[].namespace) = "{{ .Namespace }}"`,
            `(select(.kind == "ConfigMap" and .metadata.name == "kube-prometheus-stack-grafana-datasource") | .data["datasource.yaml"]) |= ${inInstallNamespace.address}`,
          ].join(" | "),
        ],
      },
    ],
    toolchain: "Kubernetes/YAML",
    whereResource:
      "ConfigHub.ResourceType IN ('monitoring.coreos.com/v1/PrometheusRule', 'monitoring.coreos.com/v1/ServiceMonitor', 'monitoring.coreos.com/v1/Alertmanager', 'monitoring.coreos.com/v1/Prometheus', 'v1/ConfigMap')",
  },
];
const setsNamespace = takesNamespaceStep(chart.repository, chart.name, chart.version);

function packagedCRDs({ forceConflicts, preset = "no-crds" }) {
  return prometheusOperatorCRDs.map((name) => ({
    name,
    sourceVariant: "default",
    purpose: forceConflicts
      ? "Prometheus Operator CRD included in this preset and applied before dependent objects"
      : `Prometheus Operator CRD managed outside this ${preset} preset`,
    deliveryLanes: [
      "regularHelm",
      "cubInstallerApply",
      "configHubKubectlApply",
      "configHubOciArgo",
    ],
    suggestedSource: `package://${packagedLifecycleRoot}/default-crds.yaml`,
    ...(forceConflicts
      ? { applyMode: "server-side-force-conflicts" }
      : {}),
  }));
}

const fullStackVariants = [
  {
    name: "default",
    base: "default",
    displayName: "default with Grafana password bound",
    valuesFile: "effective-values.yaml",
    valuesText: `grafana:
  adminPassword: confighub-grafana-admin-password
`,
    valuesSummary: "default stack with Grafana admin password bound as a generated fact",
    expectedObjectCount: expected.defaultObjects,
    expectedCRDCount: 10,
    expectedSecretCount: expected.defaultSecrets ?? 2,
    targetFacts: {
      requiredCRDs: packagedCRDs({ forceConflicts: true }),
      requiredSecrets: [
        {
          namespace: "monitoring",
          name: "kube-prometheus-stack-admission",
          keys: ["ca", "cert", "key"],
          purpose: "Prometheus Operator admission webhook TLS material created by the packaged chart-specific setup Job",
          deliveryLanes: ["cubInstallerApply", "configHubKubectlApply", "configHubOciArgo"],
          suggestedSource: `package://${packagedLifecycleRoot}/prepare.sh`,
        },
      ],
    },
    targetFactNote: "includes Prometheus Operator CRDs, Grafana, webhook configurations, generated Grafana admin password binding, and the packaged admission-webhook setup route",
  },
  {
    name: "no-crds",
    base: "no-crds",
    displayName: "CRDs disabled",
    valuesFile: "effective-values-no-crds.yaml",
    valuesText: `crds:
  enabled: false
grafana:
  adminPassword: confighub-grafana-admin-password
`,
    valuesSummary: "CRDs disabled with Grafana admin password bound",
    expectedObjectCount: expected.noCrdsObjects,
    expectedCRDCount: 0,
    expectedSecretCount: expected.noCrdsSecrets ?? 2,
    targetFacts: {
      requiredCRDs: packagedCRDs({ forceConflicts: false }),
      requiredSecrets: [
        {
          namespace: "monitoring",
          name: "kube-prometheus-stack-admission",
          keys: ["ca", "cert", "key"],
          purpose: "Prometheus Operator admission webhook TLS material created by the packaged chart-specific setup Job",
          deliveryLanes: ["cubInstallerApply", "configHubKubectlApply", "configHubOciArgo"],
          suggestedSource: `package://${packagedLifecycleRoot}/prepare.sh`,
        },
      ],
    },
    targetFactNote: "omits Prometheus Operator CRDs while preserving Grafana, webhooks, RBAC, rules, ServiceMonitors, the packaged CRD source, and the admission-webhook setup route",
  },
  ...(hasExistingSecretBase
    ? [
        {
          name: "existing-secret",
          base: "existing-secret",
          displayName: "Grafana credentials from an existing Secret",
          valuesFile: "effective-values-existing-secret.yaml",
          valuesText: `grafana:
  admin:
    existingSecret: grafana-admin-credentials
    userKey: admin-user
    passwordKey: admin-password
`,
          valuesSummary: "Grafana admin credentials referenced from a target Secret",
          expectedObjectCount: expected.existingSecretObjects,
          expectedCRDCount: 10,
          expectedSecretCount: expected.existingSecretSecrets ?? 1,
          targetFacts: {
            requiredCRDs: packagedCRDs({ forceConflicts: true }),
            requiredSecrets: [
              {
                namespace: "monitoring",
                name: "grafana-admin-credentials",
                keys: ["admin-user", "admin-password"],
                purpose: "Grafana admin credentials managed by the target secret backend",
                deliveryLanes: ["regularHelm", "cubInstallerApply", "configHubKubectlApply", "configHubOciArgo"],
                suggestedSource: "ExternalSecret monitoring/grafana-admin-credentials or an equivalent target-owned Secret",
              },
              {
                namespace: "monitoring",
                name: "kube-prometheus-stack-admission",
                keys: ["ca", "cert", "key"],
                purpose: "Prometheus Operator admission webhook TLS material created by the packaged chart-specific setup Job",
                deliveryLanes: ["cubInstallerApply", "configHubKubectlApply", "configHubOciArgo"],
                suggestedSource: `package://${packagedLifecycleRoot}/prepare.sh`,
              },
            ],
          },
          targetFactNote: "references target-owned Grafana credentials, includes Prometheus Operator CRDs, and preserves the packaged admission-webhook setup route",
        },
      ]
    : []),
  ...(aicr
    ? [
        {
          name: "aicr-eks-training",
          base: "aicr-eks-training",
          displayName: `AICR ${aicr.release} EKS training values`,
          valuesFile: "effective-values-aicr-eks-training.yaml",
          valuesText: aicr.valuesText,
          valuesSummary: `the values the AICR ${aicr.release} EKS training bundle supplies (${aicr.valuesPath}): the operator and one Prometheus, with Grafana, Alertmanager, the exporters, the default rules, the CRDs and the admission webhook all off`,
          expectedObjectCount: expected.aicrObjects,
          expectedCRDCount: 0,
          expectedSecretCount: 0,
          targetFacts: { requiredCRDs: packagedCRDs({ forceConflicts: false, preset: "aicr-eks-training" }) },
          targetFactNote:
            "omits the Prometheus Operator CRDs, which the AICR bundle installs first from prometheus-operator-crds 31.0.1, and turns the admission webhook off, so no admission Secret and no setup Job is needed",
        },
      ]
    : []),
];

const minimalVariant = {
  name: "minimal",
  base: "minimal",
  displayName: "minimal Prometheus Operator platform",
  valuesFile: "effective-values-minimal.yaml",
  valuesText: minimalValuesText,
  valuesSummary: "Prometheus Operator platform without Grafana, Alertmanager, default rules, or exporter dependencies",
  expectedObjectCount: 24,
  expectedCRDCount: 10,
  expectedSecretCount: 0,
  targetFacts: {
    requiredCRDs: prometheusOperatorCRDs.map((name) => ({
      ...packagedCRDs({ forceConflicts: true }).find((crd) => crd.name === name),
      sourceVariant: "minimal",
    })),
    requiredSecrets: [
      {
        namespace: "monitoring",
        name: "kube-prometheus-stack-admission",
        keys: ["ca", "cert", "key"],
        purpose: "Prometheus Operator admission webhook TLS material created by the packaged chart-specific setup Job",
        deliveryLanes: ["cubInstallerApply", "configHubKubectlApply", "configHubOciArgo"],
        suggestedSource: `package://${packagedLifecycleRoot}/prepare.sh`,
      },
    ],
  },
  targetFactNote: "includes Prometheus Operator CRDs and preserves the packaged admission-webhook setup route while intentionally omitting dashboards, alerting/rules, and platform exporters",
};
const variants = minimalCandidate ? [minimalVariant] : fullStackVariants;

const scanPolicy = {
  scanner: "helm-expt-local-rendered-object-scan",
  version: "0.1.0",
  rules: [
    {
      id: "mutable-image-tag",
      severity: "high",
      description: "Container image must use an immutable or non-latest tag.",
    },
    {
      id: "service-selector-has-workload-match",
      severity: "high",
      description: "Service selector must match a rendered workload pod template.",
    },
    {
      id: "workload-service-account-exists",
      severity: "high",
      description: "Workload serviceAccountName must reference a rendered ServiceAccount.",
    },
    {
      id: "admission-webhook-requires-observation",
      severity: "medium",
      description: "Admission webhook availability must be observed after apply.",
    },
    {
      id: "generated-secret-ownership",
      severity: "medium",
      description: "Rendered Secrets with generated material need explicit ownership and observation policy.",
    },
    {
      id: "dependency-lock-review",
      severity: "medium",
      description: "Disabled chart dependencies still need lock and provenance review.",
    },
    {
      id: "crd-upgrade-policy",
      severity: "medium",
      description: "CRDs need explicit readiness, ordering, schema, and upgrade policy.",
    },
    {
      id: "cluster-rbac-review",
      severity: "medium",
      description: "Cluster-scoped RBAC needs explicit review before production.",
    },
  ],
};

function kubePrometheusProductionReadinessPlan(ctx) {
  if (minimalCandidate) {
    return {
      apiVersion: "helm-expt.confighub.com/v1alpha1",
      kind: "ProductionReadinessPlan",
      metadata: {
        name: "prometheus-community-kube-prometheus-stack-minimal",
        chart: "prometheus-community/kube-prometheus-stack",
        version: ctx.chart.version,
      },
      spec: {
        role: "Offline candidate proof for a minimal Prometheus Operator platform; no sample application is packaged.",
        currentProof: {
          renderParity: "pass for the minimal 24-object platform render",
          lifecycle: "same-version admission lifecycle route is retained for offline evaluation",
        },
        baseRouting: {
          minimal: {
            includesCRDs: true,
            requiredTargetFacts: [
              "The package applies its ten Prometheus Operator CRDs first and waits for them to become established",
              "The packaged admission setup route creates Secret monitoring/kube-prometheus-stack-admission with ca, cert, and key",
            ],
            requiredBeforeProduction: [
              "CRD install and upgrade policy",
              "admission webhook TLS lifecycle receipt",
              "fresh webhook observation receipt",
              "application ServiceMonitor selection and scrape readiness receipt",
              "cluster RBAC and security acceptance or hardened base",
            ],
          },
        },
        quirkControls: [
          { quirk: "CRD lifecycle", configHubHome: "minimal base routing and target facts", requiredReceipt: "crd-lifecycle-receipt" },
          { quirk: "admission webhook hook lifecycle", configHubHome: "minimal target facts plus lifecycle observation", requiredReceipt: "admission-webhook-observation-receipt" },
          { quirk: "raw/tpl monitoring extension slots", configHubHome: "new reviewed minimal base when populated", requiredReceipt: "extension-slot-review-receipt" },
          { quirk: "cluster RBAC and security posture", configHubHome: "scan gate and production disposition", requiredReceipt: "security-acceptance-or-hardened-base-receipt" },
        ],
        notProvenBy: [
          "render parity alone",
          "the platform render without an application composition receipt",
          "the platform render without runtime scrape observation",
        ],
      },
    };
  }
  return {
    apiVersion: "helm-expt.confighub.com/v1alpha1",
    kind: "ProductionReadinessPlan",
    metadata: {
      name: "prometheus-community-kube-prometheus-stack",
      chart: "prometheus-community/kube-prometheus-stack",
      version: ctx.chart.version,
    },
    spec: {
      role:
        "Serious-chart proof for Helm-to-ConfigHub catalog promotion. This chart exercises CRDs, admission webhooks, generated facts, umbrella dependencies, cluster RBAC, raw/tpl extension slots, and target prerequisites.",
      currentProof: {
        renderParity: "pass for default and no-crds bases",
        liveParity: "pass for default base",
        configHubLanes: "recorded for default base",
        noCrdsBase: "render-parity pass; broader live and ConfigHub lanes still need receipts before broader claims",
      },
      baseRouting: {
        default: {
          useWhen: "ConfigHub owns initial Prometheus Operator CRD publication for the target scope.",
          includesCRDs: true,
          requiredTargetFacts: [
            "The package applies its ten CRDs first and waits for them to become established",
            "The packaged admission setup route creates Secret monitoring/kube-prometheus-stack-admission with ca, cert, and key",
          ],
          requiredBeforeProduction: [
            "CRD install and upgrade policy",
            "admission webhook TLS lifecycle receipt",
            "fresh webhook observation receipt",
            "Grafana credential custody and rotation decision",
            "cluster RBAC and security acceptance or hardened base",
          ],
        },
        noCrds: {
          useWhen: "CRDs are owned by a platform team, cluster bootstrap lane, or separate GitOps application.",
          includesCRDs: false,
          requiredTargetFacts: [
            "10 Prometheus Operator CRDs already present and schema-compatible",
            "The packaged admission setup route creates Secret monitoring/kube-prometheus-stack-admission with ca, cert, and key",
          ],
          requiredBeforeProduction: [
            "CRD ownership receipt",
            "schema compatibility receipt for the target Kubernetes version",
            "fresh webhook observation receipt",
            "cluster RBAC and security acceptance or hardened base",
          ],
        },
        ...(aicr
          ? {
              aicrEksTraining: {
                useWhen: `The cluster runs the monitoring part of the AICR ${aicr.release} EKS training bundle.`,
                includesCRDs: false,
                requiredTargetFacts: ["10 Prometheus Operator CRDs already present and schema-compatible"],
                requiredBeforeProduction: [
                  "CRD ownership receipt",
                  "a retention and storage decision, because metrics are kept for 24 hours in an emptyDir",
                  "a decision on which metrics to keep, because the default scrape class keeps four named metrics and drops the rest",
                  "cluster RBAC and security acceptance or hardened base",
                ],
              },
            }
          : {}),
      },
      quirkControls: [
        {
          quirk: "umbrella dependencies",
          configHubHome: "dependency-lock.yaml",
          requiredReceipt: "dependency-lock review",
        },
        {
          quirk: "CRD lifecycle",
          configHubHome: "base routing and target facts",
          requiredReceipt: "crd-lifecycle-receipt",
        },
        {
          quirk: "admission webhook hook lifecycle",
          configHubHome: "target facts plus lifecycle observation",
          requiredReceipt: "admission-webhook-observation-receipt",
        },
        {
          quirk: "generated Grafana password",
          configHubHome: "generated fact bound before render",
          requiredReceipt: "credential-custody-receipt",
        },
        {
          quirk: "raw/tpl monitoring extension slots",
          configHubHome: "new reviewed base when populated",
          requiredReceipt: "extension-slot-review-receipt",
        },
        {
          quirk: "cluster RBAC and security posture",
          configHubHome: "scan gate and production disposition",
          requiredReceipt: "security-acceptance-or-hardened-base-receipt",
        },
      ],
      notProvenBy: [
        "render parity alone",
        "one live default-base parity run",
        "the no-crds render proof without CRD ownership evidence",
        "empty extension slots without a rule for future populated slots",
      ],
    },
  };
}

runProofCli({
  receiptRecordedAt: minimalCandidate ? (process.env.HELM_EXPT_PROOF_RECORDED_AT ?? new Date().toISOString()) : undefined,
  chart,
  variants,
  scanPolicy,
  extraRequiredFiles: ["production-readiness-plan.yaml"],
  extraProofDocuments: ({ ctx }) => [
    { path: "production-readiness-plan.yaml", document: kubePrometheusProductionReadinessPlan(ctx) },
  ],
  // single cub-only support object (the created Namespace)
  supportObjects: ["v1|Namespace||monitoring"],
  ...(setsNamespace ? { packageTransformers: namespaceFieldSteps, groupNamespaceRestores: true } : {}),
  expectedDependencyCount: 5,
  recordChartLockDigest: true,
  dependencyLockChart: "prometheus-community/kube-prometheus-stack",
  // Pre-existing quirk preserved: the original artifact name doubles the chart name
  // (kube-prometheus-stack-kube-prometheus-stack) rather than repo-name. Drives both
  // packageName and lockName.
  packageName: "kube-prometheus-stack-kube-prometheus-stack",
  packageExtraPaths: ({ ctx }) => [
    {
      source:
        `${process.env.HELM_EXPT_KPS_PACKAGE_EXTRAS_ROOT ?? (minimalCandidate
          ? `${proofOutputRoot}/config-catalog/package-extras/prometheus-community/kube-prometheus-stack`
          : "config-catalog/package-extras/prometheus-community/kube-prometheus-stack")}/${ctx.chart.version}`,
      destination: packagedLifecycleRoot,
    },
  ],
  packageReadme: ({ ctx }) => `# ${ctx.chartRef} ${ctx.chart.version}

This package contains ${minimalCandidate ? "one offline-candidate minimal platform preset" : `${variants.length} ready-to-use preset configs`}:

${minimalCandidate
    ? "- `minimal` is an offline-candidate Prometheus Operator platform base with no bundled sample application.\n"
    : `- \`default\` includes the ten Prometheus Operator CRDs.
- \`no-crds\` leaves CRD ownership with the platform.
${hasExistingSecretBase ? "- `existing-secret` includes CRDs and references target-owned Grafana admin credentials.\n" : ""}${aicr ? `- \`aicr-eks-training\` is the operator and one Prometheus with the AICR ${aicr.release} EKS training values. It holds no CRDs and needs no admission-webhook setup. The cluster must have the ten CRDs first; the package carries them in \`${packagedLifecycleRoot}/default-crds.yaml\`.\n` : ""}`}

${variants.length === 1 ? "The preset carries" : variants.length === 2 ? "Both presets carry" : aicr ? "The first three presets carry" : "All three presets carry"} the chart's real admission-webhook setup work. The package
includes the CRDs, the certificate creation and webhook patch Jobs, their
temporary RBAC, direct scripts, and a lifecycle action record under
\`${packagedLifecycleRoot}/\`.

\`cub installer setup\` renders the checked Kubernetes objects. It does not
silently run the lifecycle actions. ${ctx.offlineCandidate
    ? `For this offline candidate, read \`${packagedLifecycleRoot}/README.md\` and inspect the ordered steps; do not treat them as live-qualified.`
    : `Use the generated public \`try.sh\`, or read \`${packagedLifecycleRoot}/README.md\` and run the steps with your delivery system.`}

The hook image is pinned by digest. The generation receipt ties every packaged
route file to the locked upstream chart.
`,
  // kps's committed helm-equivalence receipts prune both null fields and empty metadata maps.
  semanticNormalizations: ["prune-null-fields", "prune-empty-metadata-maps"],
  valueModel: {
    checkedValues: minimalCandidate
      ? [
          { path: "crds.enabled", variant: "minimal", disposition: "crds-included", reason: "minimal retains all Prometheus Operator CRDs" },
          { path: "prometheusOperator.enabled / prometheus.enabled", variant: "minimal", disposition: "platform-components-enabled", reason: "minimal retains the Operator and Prometheus custom resource" },
          { path: "grafana.enabled / alertmanager.enabled / kubeStateMetrics.enabled / nodeExporter.enabled / defaultRules.create / kubernetesServiceMonitors.enabled", variant: "minimal", disposition: "minimal-platform-selection", reason: "minimal omits dashboards, alerting/rules, exporters, and default Kubernetes ServiceMonitors" },
        ]
      : [
      {
        path: "grafana.adminPassword",
        variant: "default",
        disposition: "generated-fact-bound",
        reason: "Grafana subchart generates a random admin password by default; this proof binds it before render",
      },
      {
        path: "grafana.adminPassword",
        variant: "no-crds",
        disposition: "generated-fact-bound",
        reason: "The no-crds variant keeps Grafana enabled and binds the same generated fact before render",
      },
      ...(hasExistingSecretBase
        ? [
            {
              path: "grafana.admin.existingSecret",
              variant: "existing-secret",
              disposition: "target-secret-reference",
              reason: "matches Kubara's reference-based Grafana credential custody without rendering the admin credential Secret",
            },
          ]
        : []),
      ...(aicr
        ? [
            {
              path: "<aicr-eks-training values>",
              variant: "aicr-eks-training",
              disposition: "variant-axis",
              reason: `the values the AICR ${aicr.release} EKS training bundle supplies (${aicr.valuesPath})`,
              note: "these values turn off Grafana, Alertmanager, the exporters, the default rules, the CRDs and the admission webhook, so the rows for all bases below describe chart features this base does not render",
            },
          ]
        : []),
      {
        path: "crds.enabled",
        variant: "default",
        disposition: "crds-included",
        reason: "chart defaults render all Prometheus Operator CRDs",
      },
      {
        path: "crds.enabled",
        variant: "no-crds",
        disposition: "crds-excluded",
        reason: "omits CRDs from the rendered revision for clusters that manage CRDs separately",
      },
      {
        path: "crds.*",
        variant: "all",
        disposition: "crd-selection-controls",
        reason: "controls Prometheus Operator CRD rendering",
      },
      {
        path: "prometheusOperator.admissionWebhooks.*",
        variant: "all",
        disposition: "admission-webhook-policy",
        reason: "controls Prometheus Operator admission webhook objects and patch-job hook policy",
      },
      {
        path: "additionalPrometheusRulesMap / prometheus.prometheusSpec.additionalScrapeConfigs / extraManifests",
        variant: "all",
        disposition: "empty-extension-slot",
        reason: "chart exposes tpl/raw monitoring extension slots; promoted variants keep them empty",
      },
      {
        path: "grafana.enabled / kubeStateMetrics.enabled / nodeExporter.enabled",
        variant: minimalCandidate ? "default, no-crds, existing-secret" : "all",
        disposition: "umbrella-dependency-selection",
        reason: minimalCandidate
          ? "umbrella chart dependencies remain enabled in the full-stack variants and are recorded in dependency-lock.yaml"
          : "umbrella chart dependencies remain enabled in promoted variants and are recorded in dependency-lock.yaml",
      },
    ],
  },
  controlPoints: minimalCandidate
    ? [
        { category: "source-lock", status: "handled", evidence: "source-lock.yaml" },
        { category: "dependency-lock", status: "handled", evidence: "dependency-lock.yaml", note: "minimal retains the chart dependency lock while disabling optional components." },
        { category: "capability-profile", status: "handled", kubeVersion: chart.kubeVersion, note: "The minimal platform render is bound to the named Kubernetes capability profile." },
        { category: "crd-policy", status: "variant-controlled-and-target-fact", variants: { minimal: 10 }, note: "minimal renders ten Prometheus Operator CRDs as ordinary objects." },
        { category: "admission-webhook", status: "target-fact-and-observe", objects: ["admissionregistration.k8s.io/v1|MutatingWebhookConfiguration||kube-prometheus-stack-admission", "admissionregistration.k8s.io/v1|ValidatingWebhookConfiguration||kube-prometheus-stack-admission"], note: "Config-only delivery stages the admission TLS Secret because Helm creates it through hook lifecycle." },
        { category: "cluster-rbac", status: "scan-and-review", evidence: "scan receipts" },
        { category: "installer-support-object", status: "handled", object: "v1|Namespace||monitoring" },
      ]
    : [
    { category: "source-lock", status: "handled", evidence: "source-lock.yaml" },
    {
      category: "dependency-lock",
      status: "handled",
      evidence: "dependency-lock.yaml",
      note: "chart declares CRD, kube-state-metrics, node-exporter, Grafana, and windows-exporter dependencies; promoted variants lock their metadata.",
    },
    {
      category: "capability-profile",
      status: "handled",
      kubeVersion: chart.kubeVersion,
      note: "OpenShift and ServiceMonitor branches are bound to the named Kubernetes capability profile.",
    },
    {
      category: "crd-policy",
      status: "variant-controlled-and-target-fact",
      variants: {
        default: 10,
        "no-crds": 0,
        ...(hasExistingSecretBase ? { "existing-secret": 10 } : {}),
        ...(minimalCandidate ? { minimal: 10 } : {}),
        ...(aicr ? { "aicr-eks-training": 0 } : {}),
      },
      note: "CRDs are ordinary rendered objects in the default variant; no-crds records those same CRDs as target prerequisites.",
    },
    {
      category: "admission-webhook",
      status: "target-fact-and-observe",
      objects: [
        "admissionregistration.k8s.io/v1|MutatingWebhookConfiguration||kube-prometheus-stack-admission",
        "admissionregistration.k8s.io/v1|ValidatingWebhookConfiguration||kube-prometheus-stack-admission",
      ],
      note: "Config-only delivery must stage the kube-prometheus-stack-admission Secret because Helm normally creates the TLS material through hook lifecycle.",
    },
    {
      category: "generated-facts",
      status: "variant-controlled",
      evidence: hasExistingSecretBase ? "grafana.adminPassword or grafana.admin.existingSecret" : "grafana.adminPassword",
      note: hasExistingSecretBase
        ? "Default and no-crds bind the password for deterministic proof; existing-secret keeps credential material in the target secret backend."
        : "Both promoted variants bind Grafana admin password before render so Helm output is deterministic.",
    },
    { category: "cluster-rbac", status: "scan-and-review", evidence: "scan receipts" },
    {
      category: "tpl",
      status: "controlled-by-empty-defaults",
      note: "Prometheus/Grafana rules, scrape configs, datasource config, and extraManifests can use templating; promoted variants keep raw slots empty.",
    },
    { category: "installer-support-object", status: "handled", object: "v1|Namespace||monitoring" },
  ],
  dossier: {
    maintainedNotes: minimalCandidate
      ? [
          "minimal is an offline candidate platform base: it renders 24 ordinary objects with 10 CRDs and no Secrets.",
          "minimal uses examples/prometheus-operator-minimal/values.yaml and packages no sample application.",
          "Config-only delivery stages the kube-prometheus-stack-admission TLS Secret as a target fact; regular Helm creates that material through hook lifecycle.",
          "Admission webhook readiness, application ServiceMonitor selection, and runtime scraping still require separate receipts.",
        ]
      : [
      "Default chart render is nondeterministic unless grafana.adminPassword is bound before render.",
      "default variant binds grafana.adminPassword and renders 10 Prometheus Operator CRDs.",
      "no-crds variant omits CRDs for clusters that manage CRDs separately and records those CRDs as target facts.",
      ...(hasExistingSecretBase
        ? ["existing-secret mirrors Kubara's Grafana credential reference and does not render the Grafana admin Secret."]
        : []),
      ...(aicr
        ? [
            `aicr-eks-training renders ${expected.aicrObjects} objects with the values the AICR ${aicr.release} EKS training bundle supplies: the operator, one Prometheus, their RBAC and Services, and one ServiceMonitor. ${aicr.note}`,
            "aicr-eks-training names its objects kube-prometheus-*, while the other bases name them kube-prometheus-stack-*, so moving an install between them replaces its objects.",
            "In aicr-eks-training, Prometheus reads ServiceMonitors and PodMonitors only from the namespaces gpu-operator and monitoring, and keeps only four named metrics by default. The values name those namespaces, so they stay the same when the package is installed into another one.",
          ]
        : []),
      "Chart declares CRD, kube-state-metrics, node-exporter, Grafana, and windows-exporter dependencies and records them in dependency-lock.yaml.",
      "Config-only delivery stages the kube-prometheus-stack-admission TLS Secret as a target fact; regular Helm creates that material through hook lifecycle.",
      "Admission webhook readiness must still be observed after apply because rendered objects plus staged Secret do not prove webhook health.",
      "CRD manifests include YAML enum scalars such as bare equals signs; the proof parser handles these as scalar strings.",
      "Rules, scrape configs, datasource config, and extraManifests are tpl/raw extension slots; promoted variants keep raw slots empty.",
    ],
    knownControlPoints: minimalCandidate
      ? ["capability-profile", "crd-lifecycle-policy", "dependency-lock", "admission-webhook-observation", "cluster-rbac-scan"]
      : [
      "capability-profile",
      "crd-lifecycle-policy",
      "generated-facts",
      "dependency-lock",
      "admission-webhook-observation",
      "cluster-rbac-scan",
      "tpl-extension-slot",
    ],
  },
  plan: {
    status: "usable-with-controls",
    scanGate: "warn-production-blocked",
    nextAction: "publish only after CRD lifecycle/upgrade policy, webhook observation policy, generated Grafana credential policy, dependency lock review, and cluster RBAC review are satisfied",
  },
  readme: {
    intro: minimalCandidate
      ? "This is an offline candidate proof slice for the kube-prometheus-stack minimal Prometheus Operator platform."
      : "This is the promoted proof slice for the kube-prometheus-stack public Helm chart.",
    proves: minimalCandidate
      ? [
          "the minimal platform renders 24 ordinary objects, including 10 Prometheus Operator CRDs, and no Secrets;",
          "the admission webhook lifecycle remains a target fact and requires observation after apply;",
          "no sample application is packaged, so application ServiceMonitor selection and runtime scraping need separate acceptance.",
        ]
      : [
      "regular Helm output is preserved by `cub installer setup`, plus the explained Namespace support object;",
      "default chart render becomes deterministic when grafana.adminPassword is bound before render;",
      "the no-crds variant deliberately removes the 10 Prometheus Operator CRDs;",
      ...(hasExistingSecretBase
        ? ["the existing-secret variant records monitoring/grafana-admin-credentials as a target fact instead of rendering admin credentials;"]
        : []),
      ...(aicr
        ? [`the aicr-eks-training variant renders the values bytes the AICR ${aicr.release} bundle's checksum list records;`]
        : []),
      "CRD lifecycle, admission webhook, generated Grafana credential, umbrella dependency, and cluster RBAC risks are visible as scan/gate findings instead of hidden Helm behavior.",
    ],
  },
  installGate: (variant) => ({
    decision: "warn",
    reasons: [
      `Helm equivalence passed for ${variant.name}`,
      "CRD install/upgrade behavior needs explicit lifecycle policy before production",
      ...(variant.name === "aicr-eks-training" ? [] : ["Admission webhook availability needs a fresh observation receipt after apply"]),
      ...(variant.name === "aicr-eks-training"
        ? ["Metrics are kept for 24 hours in an emptyDir, so a retention and storage decision is needed before production"]
        : variant.name === "minimal"
        ? ["Application ServiceMonitor selection and scrape readiness remain separate composition and runtime acceptance work"]
        : ["Grafana admin password binding must be owned by generated-fact policy before production"]),
      "Cluster-scoped RBAC needs production review",
      variant.targetFactNote,
    ],
  }),
  // Chart-specific scan rules: admission webhooks, CRDs, the generated Grafana
  // Secret, and the static umbrella dependency-lock finding. (mutable-image-tag,
  // service-selector, workload-service-account, and cluster-rbac-review come from the kit.)
  scanExtra(docs) {
    const findings = [];
    for (const doc of docs.filter((item) => item.kind === "ValidatingWebhookConfiguration")) {
      findings.push({
        id: `admission-webhook-requires-observation:${identityFor(doc)}`,
        rule: "admission-webhook-requires-observation",
        severity: "medium",
        object: identityFor(doc),
        message: "Admission webhook availability must be observed after apply",
      });
    }
    for (const doc of docs.filter((item) => item.kind === "CustomResourceDefinition")) {
      findings.push({
        id: `crd-upgrade-policy:${identityFor(doc)}`,
        rule: "crd-upgrade-policy",
        severity: "medium",
        object: identityFor(doc),
        message: "CRD readiness, ordering, schema validation, and upgrade compatibility require explicit policy",
      });
    }
    for (const doc of docs.filter((item) => item.kind === "Secret" && item.metadata?.name === "kube-prometheus-stack-grafana")) {
      findings.push({
        id: `generated-secret-ownership:${identityFor(doc)}`,
        rule: "generated-secret-ownership",
        severity: "medium",
        object: identityFor(doc),
        message: "Grafana admin credential is bound before render and needs explicit ownership before production promotion",
      });
    }
    findings.push({
      id: "dependency-lock-review:umbrella",
      rule: "dependency-lock-review",
      severity: "medium",
      object: "dependency|crds,kube-state-metrics,prometheus-node-exporter,grafana,prometheus-windows-exporter",
      message: "Umbrella chart dependencies are locked before recipe publication",
    });
    return findings;
  },
  // Chart-specific verify assertions the generic kit cannot infer.
  verifyExtra({ root, controlPoints, dependencyLock, variants, perVariant, check, readYaml, join }) {
    const readinessPlan = readYaml(join(root, "production-readiness-plan.yaml"));
    check(readinessPlan.kind === "ProductionReadinessPlan", "production-readiness-plan.yaml must be a ProductionReadinessPlan");
    if (minimalCandidate) {
      check(readYaml(join(root, "source-lock.yaml")).spec?.packageSHA256 === minimalCandidateArchiveSHA256, "minimal source lock must match reviewed archive");
      check(readinessPlan.spec.role?.includes("minimal Prometheus Operator platform"), "minimal proof role missing");
      check(readinessPlan.spec.currentProof?.renderParity?.includes("minimal 24-object"), "minimal render parity proof summary missing");
      check(readinessPlan.spec.baseRouting?.minimal?.includesCRDs === true, "minimal base CRD routing mismatch");
      check(!readinessPlan.spec.baseRouting?.default && !readinessPlan.spec.baseRouting?.noCrds, "minimal readiness plan must not describe full-stack bases");
    } else {
      check(readinessPlan.spec.role?.includes("Serious-chart proof"), "serious-chart proof role missing");
      check(readinessPlan.spec.currentProof?.renderParity?.includes("default and no-crds"), "render parity proof summary missing");
      check(readinessPlan.spec.baseRouting?.default?.includesCRDs === true, "default base CRD routing mismatch");
      check(readinessPlan.spec.baseRouting?.noCrds?.includesCRDs === false, "no-crds base CRD routing mismatch");
      check(
        readinessPlan.spec.baseRouting?.noCrds?.requiredTargetFacts?.some((item) => item.includes("10 Prometheus Operator CRDs")),
        "no-crds CRD target fact summary missing",
      );
    }
    check(
      readinessPlan.spec.quirkControls?.some((item) => item.quirk === "admission webhook hook lifecycle"),
      "admission webhook quirk control missing",
    );
    check(
      readinessPlan.spec.quirkControls?.some((item) => item.quirk === "raw/tpl monitoring extension slots"),
      "extension slot quirk control missing",
    );
    check(readinessPlan.spec.notProvenBy?.includes("render parity alone"), "render parity limitation must be explicit");
    for (const dependencyName of ["crds", "kube-state-metrics", "prometheus-node-exporter", "grafana", "prometheus-windows-exporter"]) {
      check(
        dependencyLock.spec.dependencies?.some((dependency) => dependency.name === dependencyName),
        `kube-prometheus-stack dependency ${dependencyName} missing`,
      );
    }
    check(controlPoints.spec.points?.some((point) => point.category === "capability-profile"), "capability-profile control point missing");
    check(controlPoints.spec.points?.some((point) => point.category === "crd-policy"), "crd-policy control point missing");
    check(controlPoints.spec.points?.some((point) => point.category === "admission-webhook"), "admission-webhook control point missing");
    if (!minimalCandidate) check(controlPoints.spec.points?.some((point) => point.category === "generated-facts"), "generated-facts control point missing");
    for (const variant of variants) {
      const { identities, scan } = perVariant.get(variant.name);
      const crdIdentities = identities.filter((identity) => identity.startsWith("apiextensions.k8s.io/v1|CustomResourceDefinition|"));
      const secretIdentities = identities.filter((identity) => identity.startsWith("v1|Secret|"));
      check(crdIdentities.length === variant.expectedCRDCount, `${variant.name} CRD count mismatch`);
      check(secretIdentities.length === variant.expectedSecretCount, `${variant.name} Secret count mismatch`);
      if (variant.name === "aicr-eks-training") {
        aicr.verify({ valuesText: variant.valuesText });
        check(identities.includes("apps/v1|Deployment|monitoring|kube-prometheus-operator"), "aicr-eks-training operator Deployment missing");
        check(identities.includes("monitoring.coreos.com/v1|Prometheus|monitoring|kube-prometheus-prometheus"), "aicr-eks-training Prometheus custom resource missing");
        check(!identities.some((identity) => identity.includes("WebhookConfiguration|")), "aicr-eks-training must render no admission webhook, because no setup route is packaged for it");
        continue;
      }
      check(identities.includes("apps/v1|Deployment|monitoring|kube-prometheus-stack-operator"), `${variant.name} operator Deployment missing`);
      if (variant.name === "minimal") {
        check(!identities.includes("apps/v1|Deployment|monitoring|kube-prometheus-stack-grafana"), "minimal must not render the Grafana Deployment");
        check(!identities.includes("apps/v1|Deployment|monitoring|kube-prometheus-stack-kube-state-metrics"), "minimal must not render the kube-state-metrics Deployment");
        check(!identities.includes("apps/v1|DaemonSet|monitoring|kube-prometheus-stack-prometheus-node-exporter"), "minimal must not render the node-exporter DaemonSet");
        check(!identities.includes("monitoring.coreos.com/v1|Alertmanager|monitoring|kube-prometheus-stack-alertmanager"), "minimal must not render the Alertmanager custom resource");
        check(!identities.some((identity) => identity.includes("candidate-metrics-app")), "minimal must not package the application composition fixture");
        check(!identities.some((identity) => identity.startsWith("monitoring.coreos.com/v1|PrometheusRule|")), "minimal must not render default PrometheusRules");
        check(identities.includes("monitoring.coreos.com/v1|Prometheus|monitoring|kube-prometheus-stack-prometheus"), "minimal Prometheus custom resource missing");
        check(identities.includes("admissionregistration.k8s.io/v1|MutatingWebhookConfiguration||kube-prometheus-stack-admission"), "minimal MutatingWebhookConfiguration missing");
        check(identities.includes("admissionregistration.k8s.io/v1|ValidatingWebhookConfiguration||kube-prometheus-stack-admission"), "minimal ValidatingWebhookConfiguration missing");
        const serviceMonitors = identities.filter((identity) => identity.startsWith("monitoring.coreos.com/v1|ServiceMonitor|"));
        check(serviceMonitors.length === 2, "minimal must render only the chart self-monitors");
        check(serviceMonitors.includes("monitoring.coreos.com/v1|ServiceMonitor|monitoring|kube-prometheus-stack-operator"), "minimal operator ServiceMonitor missing");
        check(serviceMonitors.includes("monitoring.coreos.com/v1|ServiceMonitor|monitoring|kube-prometheus-stack-prometheus"), "minimal Prometheus ServiceMonitor missing");
        check(scan.spec.findingCounts.medium >= 3, "minimal scan must flag CRD/admission/RBAC review");
        continue;
      }
      check(identities.includes("apps/v1|Deployment|monitoring|kube-prometheus-stack-grafana"), `${variant.name} Grafana Deployment missing`);
      check(identities.includes("apps/v1|Deployment|monitoring|kube-prometheus-stack-kube-state-metrics"), `${variant.name} kube-state-metrics Deployment missing`);
      check(identities.includes("apps/v1|DaemonSet|monitoring|kube-prometheus-stack-prometheus-node-exporter"), `${variant.name} node-exporter DaemonSet missing`);
      check(identities.includes("v1|Service|monitoring|kube-prometheus-stack-operator"), `${variant.name} operator Service missing`);
      check(identities.includes("v1|Service|monitoring|kube-prometheus-stack-grafana"), `${variant.name} Grafana Service missing`);
      if (variant.name === "existing-secret") {
        check(!identities.includes("v1|Secret|monitoring|kube-prometheus-stack-grafana"), "existing-secret must not render the Grafana admin Secret");
      } else {
        check(identities.includes("v1|Secret|monitoring|kube-prometheus-stack-grafana"), `${variant.name} Grafana Secret missing`);
      }
      check(identities.includes("monitoring.coreos.com/v1|Prometheus|monitoring|kube-prometheus-stack-prometheus"), `${variant.name} Prometheus custom resource missing`);
      check(identities.includes("monitoring.coreos.com/v1|Alertmanager|monitoring|kube-prometheus-stack-alertmanager"), `${variant.name} Alertmanager custom resource missing`);
      check(
        identities.includes("admissionregistration.k8s.io/v1|MutatingWebhookConfiguration||kube-prometheus-stack-admission"),
        `${variant.name} MutatingWebhookConfiguration missing`,
      );
      check(
        identities.includes("admissionregistration.k8s.io/v1|ValidatingWebhookConfiguration||kube-prometheus-stack-admission"),
        `${variant.name} ValidatingWebhookConfiguration missing`,
      );
      check(scan.spec.findingCounts.medium >= 4, `${variant.name} scan must flag CRD/admission/secret/RBAC review`);
      if (variant.name === "default") {
        const requiredCRDs = [
          "apiextensions.k8s.io/v1|CustomResourceDefinition||alertmanagerconfigs.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||alertmanagers.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||podmonitors.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||probes.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||prometheusagents.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||prometheuses.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||prometheusrules.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||scrapeconfigs.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||servicemonitors.monitoring.coreos.com",
          "apiextensions.k8s.io/v1|CustomResourceDefinition||thanosrulers.monitoring.coreos.com",
        ];
        for (const identity of requiredCRDs) check(identities.includes(identity), `missing CRD ${identity}`);
      }
      if (variant.name === "no-crds") {
        check(!crdIdentities.length, "no-crds must not render CRDs");
      }
    }
  },
});
