// How scripts/chart-successor-proof.mjs builds versions of grafana/loki newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "7.3.0": { objects: 19, crds: 0, secrets: 0, dependencies: 3 },
};

export const successor = (version) => ({
  repository: "grafana",
  repositoryURL: "https://grafana.github.io/helm-charts",
  name: "loki",
  namespace: "loki",
  expected: reviewedExpectations("grafana/loki", version, versionExpectations, import.meta.url),
  hasDependencies: true,
  displayName: "single binary filesystem",
  valuesFile: "effective-values-single-binary-filesystem.yaml",
  valuesText: `deploymentMode: SingleBinary
loki:
  auth_enabled: false
  commonConfig:
    replication_factor: 1
  storage:
    type: filesystem
  schemaConfig:
    configs:
      - from: "2024-04-01"
        store: tsdb
        object_store: filesystem
        schema: v13
        index:
          prefix: loki_index_
          period: 24h
singleBinary:
  replicas: 1
read:
  replicas: 0
write:
  replicas: 0
backend:
  replicas: 0
`,
  valuesSummary: "single-binary Loki with filesystem storage and an explicit schema epoch",
  semanticNormalizations: ["loki-configmap-leading-blank-line-pruned-by-kustomize"],
  allowedSemanticDiff: leadingBlankLineOnly,
});

// The installer round trip (kustomize) drops the blank line this ConfigMap's
// configuration file starts with. That one difference is admitted.
function leadingBlankLineOnly({ key, helmObjectJson, cubObjectJson }) {
  if (key !== "v1|ConfigMap|loki|loki") return false;
  const helmObject = JSON.parse(helmObjectJson);
  const cubObject = JSON.parse(cubObjectJson);
  const helmConfig = helmObject.data?.["config.yaml"];
  if (typeof helmConfig !== "string" || typeof cubObject.data?.["config.yaml"] !== "string") return false;
  helmObject.data["config.yaml"] = helmConfig.replace(/^\n/, "");
  return JSON.stringify(helmObject) === JSON.stringify(cubObject);
}
