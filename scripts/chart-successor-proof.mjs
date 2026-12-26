// Builds and checks a new version of a chart that one of the two Kubara
// coverage lanes packaged first.
//
// Those lanes pin the exact versions the Kubara catalogs name, so a newer
// version does not belong in their lists. This declaration takes over from
// there: each chart has a file in scripts/chart-successors/ with its settings
// and a table of reviewed counts per version. scripts/package-updates.mjs
// names the chart in HELM_EXPT_CHART_REF and supplies the exact archive.
//
//   node scripts/package-updates.mjs --update kyverno/kyverno 3.10.0

import { existsSync } from "node:fs";
import { join } from "node:path";

import { successorModule } from "./lib/chart-successors.mjs";
import { runProofCli } from "./lib/proof-kit.mjs";
import { identityFor, repoRoot } from "./lib/proof-common.mjs";

const ref = process.env.HELM_EXPT_CHART_REF ?? "";
const version = process.env.HELM_EXPT_CHART_VERSION ?? "";
if (!ref || !version) throw new Error("HELM_EXPT_CHART_REF and HELM_EXPT_CHART_VERSION name the chart and version to build");
const path = join(repoRoot, successorModule(ref));
if (!existsSync(path)) throw new Error(`${successorModule(ref)} does not exist, so ${ref} is not built by this declaration`);
const selected = (await import(path)).successor(version);
const { expected } = selected;

const chart = {
  repository: selected.repository,
  repositoryURL: selected.repositoryURL,
  name: selected.name,
  version,
  releaseName: selected.name,
  namespace: selected.namespace,
  kubeVersion: selected.kubeVersion ?? "1.30.0",
};
const variant = {
  name: "default",
  base: "default",
  displayName: selected.displayName ?? "chart defaults",
  valuesFile: selected.valuesFile ?? "effective-values.yaml",
  valuesText: selected.valuesText ?? "",
  valuesSummary: selected.valuesSummary ?? "chart defaults",
  expectedObjectCount: expected.objects,
  expectedCRDCount: expected.crds,
  expectedSecretCount: expected.secrets,
  targetFactNote: "target facts and lifecycle prerequisites remain explicit and target-specific",
};

const scanPolicy = {
  scanner: "helm-expt-local-rendered-object-scan",
  version: "0.1.0",
  rules: [
    { id: "mutable-image-tag", severity: "high", description: "Container images must not use latest or an untagged reference." },
    { id: "service-selector-has-workload-match", severity: "high", description: "Service selectors must match a rendered workload." },
    { id: "workload-service-account-exists", severity: "high", description: "Workload ServiceAccounts must be rendered." },
    { id: "crd-upgrade-policy", severity: "medium", description: "CRDs require explicit ownership and upgrade policy." },
    { id: "rendered-secret-ownership", severity: "medium", description: "Rendered Secrets require explicit ownership and replacement policy." },
    { id: "cluster-rbac-review", severity: "medium", description: "Cluster-scoped RBAC requires production review." },
    { id: "stateful-workload-review", severity: "medium", description: "Stateful workloads require storage, upgrade, and rollback policy." },
  ],
};

runProofCli({
  chart,
  variants: [variant],
  scanPolicy,
  scriptPrefix: "package-updates",
  receiptSlug: chart.name,
  expectedDependencyCount: expected.dependencies,
  recordChartLockDigest: selected.hasDependencies === true,
  semanticNormalizations: ["prune-null-fields", ...(selected.semanticNormalizations ?? [])],
  ...(selected.allowedSemanticDiff ? { allowedSemanticDiff: selected.allowedSemanticDiff } : {}),
  valueModel: {
    checkedValues: [
      {
        path: variant.valuesText ? variant.valuesFile : "<chart defaults>",
        variant: "default",
        disposition: variant.valuesText ? "bounded-render-profile" : "default-render-captured",
        reason: variant.valuesText
          ? "the chart defaults do not render; the package binds the smallest deterministic local configuration"
          : "the exact chart default render is captured",
      },
    ],
    unknownValues: "not-exhaustively-checked-by-chart-successor-proof",
    deadValues: "not-exhaustively-checked-by-chart-successor-proof",
    ignoredValues: "not-exhaustively-checked-by-chart-successor-proof",
  },
  controlPoints: [
    { category: "source-lock", status: "handled", evidence: "source-lock.yaml" },
    { category: "dependency-lock", status: "handled", evidence: "dependency-lock.yaml" },
    { category: "capability-profile", status: "handled", kubeVersion: chart.kubeVersion },
    { category: "crd-lifecycle", status: "review-required", note: "CRDs the chart renders are listed in the object inventory and need explicit ownership and upgrade policy" },
    { category: "rendered-secret-ownership", status: "review-required", note: "Secrets the chart renders are listed in the object inventory and need explicit ownership and replacement policy" },
    {
      category: "catalog-coverage",
      status: "packaged-with-controls",
      note: "exact source and deterministic package are retained; live qualification and production support remain separate gates",
    },
  ],
  dossier: {
    maintainedNotes: [
      `This package is ${chart.name}@${chart.version}, built from the exact upstream archive its source lock names.`,
      "The retained root proves exact source bytes, deterministic rendering, and deterministic ConfigHub installer packaging.",
      "It does not claim live convergence or production support.",
      ...(selected.notes ?? []),
    ],
    knownControlPoints: [
      "source-lock",
      "dependency-lock",
      "capability-profile",
      "target-facts",
      "production-readiness-review",
    ],
  },
  plan: {
    status: "packaged-with-controls",
    scanGate: "warn-production-blocked",
    nextAction: "select a reviewed configuration and complete target-specific live qualification before production",
  },
  readme: {
    intro: `This is the ConfigHub component package for ${chart.name}@${chart.version}, built from the exact upstream archive.`,
    proves: [
      "the version-specific upstream artifact and SHA are locked without a mutable Helm index lookup;",
      "the selected configuration renders deterministically and the installer package preserves the rendered object set;",
      "Catalog retention does not imply live convergence or production support.",
    ],
  },
  installGate: (variant) => ({
    decision: "warn",
    allowedScopes: ["catalog-selection", "local-test"],
    blockedScopes: ["production"],
    reasons: [
      `Helm equivalence passed for ${variant.name}`,
      "the exact artifact and deterministic installer package are retained",
      "target-specific live readiness requires separate review",
      variant.targetFactNote,
    ],
  }),
  scanExtra(docs) {
    const findings = [];
    for (const doc of docs) {
      const identity = identityFor(doc);
      if (doc.kind === "CustomResourceDefinition") {
        findings.push({
          id: `crd-upgrade-policy:${identity}`,
          rule: "crd-upgrade-policy",
          severity: "medium",
          object: identity,
          message: "CRD ownership and upgrade behavior require production review",
        });
      }
      if (doc.kind === "Secret") {
        findings.push({
          id: `rendered-secret-ownership:${identity}`,
          rule: "rendered-secret-ownership",
          severity: "medium",
          object: identity,
          message: "Rendered Secret ownership and target-specific replacement require review",
        });
      }
      if (["ClusterRole", "ClusterRoleBinding"].includes(doc.kind)) {
        findings.push({
          id: `cluster-rbac-review:${identity}`,
          rule: "cluster-rbac-review",
          severity: "medium",
          object: identity,
          message: "Cluster-scoped RBAC requires production review",
        });
      }
      if (doc.kind === "StatefulSet") {
        findings.push({
          id: `stateful-workload-review:${identity}`,
          rule: "stateful-workload-review",
          severity: "medium",
          object: identity,
          message: "Stateful workload requires storage, upgrade, and rollback policy",
        });
      }
    }
    return findings;
  },
  verifyExtra({ perVariant, check }) {
    const objects = perVariant.get("default")?.objects ?? [];
    const count = (kind) => objects.filter((item) => item.kind === kind).length;
    check(count("CustomResourceDefinition") === variant.expectedCRDCount, `${ref} CRD count mismatch`);
    check(count("Secret") === variant.expectedSecretCount, `${ref} Secret count mismatch`);
  },
});
