// How scripts/chart-successor-proof.mjs builds versions of stakater/reloader newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "2.2.16": { objects: 6, crds: 0, secrets: 0, dependencies: 0 },
};

export const successor = (version) => ({
  repository: "stakater",
  repositoryURL: "https://stakater.github.io/stakater-charts",
  name: "reloader",
  namespace: "reloader",
  expected: reviewedExpectations("stakater/reloader", version, versionExpectations, import.meta.url),
});
