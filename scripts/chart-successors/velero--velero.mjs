// How scripts/chart-successor-proof.mjs builds versions of velero/velero newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "12.1.0": { objects: 23, crds: 13, secrets: 1, dependencies: 0 },
};

export const successor = (version) => ({
  repository: "velero",
  repositoryURL: "https://vmware-tanzu.github.io/helm-charts",
  name: "velero",
  namespace: "velero",
  expected: reviewedExpectations("velero/velero", version, versionExpectations, import.meta.url),
});
