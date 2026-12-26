// How scripts/chart-successor-proof.mjs builds versions of traefik/traefik newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "41.4.0": { objects: 31, crds: 25, secrets: 0, dependencies: 0 },
};

export const successor = (version) => ({
  repository: "traefik",
  repositoryURL: "oci://ghcr.io/traefik/helm",
  name: "traefik",
  namespace: "traefik",
  expected: reviewedExpectations("traefik/traefik", version, versionExpectations, import.meta.url),
});
