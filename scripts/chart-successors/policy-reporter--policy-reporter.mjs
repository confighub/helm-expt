// How scripts/chart-successor-proof.mjs builds versions of policy-reporter/policy-reporter newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "3.10.0": { objects: 8, crds: 0, secrets: 1, dependencies: 0 },
};

export const successor = (version) => ({
  repository: "policy-reporter",
  repositoryURL: "https://kyverno.github.io/policy-reporter",
  name: "policy-reporter",
  namespace: "policy-reporter",
  expected: reviewedExpectations("policy-reporter/policy-reporter", version, versionExpectations, import.meta.url),
});
