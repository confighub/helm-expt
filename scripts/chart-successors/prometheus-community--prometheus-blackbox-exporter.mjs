// How scripts/chart-successor-proof.mjs builds versions of prometheus-community/prometheus-blackbox-exporter newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "11.18.0": { objects: 4, crds: 0, secrets: 0, dependencies: 0 },
};

export const successor = (version) => ({
  repository: "prometheus-community",
  repositoryURL: "https://prometheus-community.github.io/helm-charts",
  name: "prometheus-blackbox-exporter",
  namespace: "monitoring",
  expected: reviewedExpectations("prometheus-community/prometheus-blackbox-exporter", version, versionExpectations, import.meta.url),
});
