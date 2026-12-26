// How scripts/chart-successor-proof.mjs builds versions of grafana/alloy newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "1.12.1": { objects: 7, crds: 1, secrets: 0, dependencies: 1 },
};

export const successor = (version) => ({
  repository: "grafana",
  repositoryURL: "https://grafana.github.io/helm-charts",
  name: "alloy",
  namespace: "alloy",
  expected: reviewedExpectations("grafana/alloy", version, versionExpectations, import.meta.url),
  hasDependencies: true,
});
