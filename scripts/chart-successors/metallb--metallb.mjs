// How scripts/chart-successor-proof.mjs builds versions of metallb/metallb newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "0.16.1": { objects: 42, crds: 13, secrets: 2, dependencies: 2 },
};

export const successor = (version) => ({
  repository: "metallb",
  repositoryURL: "https://metallb.github.io/metallb",
  name: "metallb",
  namespace: "metallb-system",
  expected: reviewedExpectations("metallb/metallb", version, versionExpectations, import.meta.url),
  hasDependencies: true,
});
