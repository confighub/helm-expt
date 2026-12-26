// How scripts/chart-successor-proof.mjs builds versions of oauth2-proxy/oauth2-proxy newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "10.7.0": { objects: 5, crds: 0, secrets: 1, dependencies: 1 },
};

export const successor = (version) => ({
  repository: "oauth2-proxy",
  repositoryURL: "https://oauth2-proxy.github.io/manifests",
  name: "oauth2-proxy",
  namespace: "oauth2-proxy",
  expected: reviewedExpectations("oauth2-proxy/oauth2-proxy", version, versionExpectations, import.meta.url),
  hasDependencies: true,
  semanticNormalizations: ["oauth2-proxy-configmap-leading-blank-line-pruned-by-kustomize"],
  allowedSemanticDiff: leadingBlankLineOnly,
});

// The installer round trip (kustomize) drops the blank line this ConfigMap's
// configuration file starts with. That one difference is admitted.
function leadingBlankLineOnly({ key, helmObjectJson, cubObjectJson }) {
  if (key !== "v1|ConfigMap|oauth2-proxy|oauth2-proxy") return false;
  const helmObject = JSON.parse(helmObjectJson);
  const cubObject = JSON.parse(cubObjectJson);
  const helmConfig = helmObject.data?.["oauth2_proxy.cfg"];
  if (typeof helmConfig !== "string" || typeof cubObject.data?.["oauth2_proxy.cfg"] !== "string") return false;
  helmObject.data["oauth2_proxy.cfg"] = helmConfig.replace(/^\n/, "");
  return JSON.stringify(helmObject) === JSON.stringify(cubObject);
}
