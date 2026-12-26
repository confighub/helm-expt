// How scripts/chart-successor-proof.mjs builds versions of longhorn/longhorn newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { compareVersions } from "../lib/ghcr-packages.mjs";
import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "1.12.1": { objects: 50, crds: 25, secrets: 0, dependencies: 0 },
};

export const successor = (version) => ({
  repository: "longhorn",
  repositoryURL: "https://charts.longhorn.io",
  name: "longhorn",
  namespace: "longhorn-system",
  // From 1.13 the chart refuses a cluster older than Kubernetes 1.34.
  kubeVersion: compareVersions(version, "1.13.0") >= 0 ? "1.34.0" : "1.30.0",
  expected: reviewedExpectations("longhorn/longhorn", version, versionExpectations, import.meta.url),
});
