// How scripts/chart-successor-proof.mjs builds versions of kyverno/kyverno newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "3.9.0": { objects: 69, crds: 22, secrets: 0, dependencies: 5 },
};

export const successor = (version) => ({
  repository: "kyverno",
  repositoryURL: "https://kyverno.github.io/kyverno",
  name: "kyverno",
  namespace: "kyverno",
  expected: reviewedExpectations("kyverno/kyverno", version, versionExpectations, import.meta.url),
  hasDependencies: true,
});
