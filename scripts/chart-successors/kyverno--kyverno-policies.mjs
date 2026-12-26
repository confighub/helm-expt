// How scripts/chart-successor-proof.mjs builds versions of kyverno/kyverno-policies newer
// than the ones the Kubara catalogs pin. The nightly adds a line to the table
// for each new version, recorded from its render, and the person merging the
// pull request reviews it against the line above.

import { reviewedExpectations } from "../lib/reviewed-expectations.mjs";

const versionExpectations = {
  "3.9.0": { objects: 11, crds: 0, secrets: 0, dependencies: 0 },
};

export const successor = (version) => ({
  repository: "kyverno",
  repositoryURL: "https://kyverno.github.io/kyverno",
  name: "kyverno-policies",
  namespace: "kyverno",
  expected: reviewedExpectations("kyverno/kyverno-policies", version, versionExpectations, import.meta.url),
  semanticNormalizations: ["kyverno-policies-cel-expression-blank-line-added-by-kustomize"],
  allowedSemanticDiff: celExpressionBlankLineOnly,
  notes: ["The installer round trip may insert one blank line into the CEL expression of a ValidatingPolicy; the equivalence check admits only that whitespace difference and compares everything else exactly."],
});

// kyverno-policies renders ValidatingPolicy objects whose CEL expressions span
// several lines. The installer round trip (kustomize) inserts one blank line after
// the first line of some of those expressions. CEL ignores whitespace between
// tokens, so the difference is serialization only, but it is a byte difference, so
// it is admitted narrowly: only a ValidatingPolicy, only spec.validations[n].expression,
// and only when the two strings are identical once blank lines are removed. Every
// other leaf and the whole object structure stay strict.
function celExpressionBlankLineOnly({ key, helmObjectJson, cubObjectJson }) {
  if (!key.startsWith("policies.kyverno.io/v1beta1|ValidatingPolicy|")) return false;
  const helmObject = JSON.parse(helmObjectJson);
  const cubObject = JSON.parse(cubObjectJson);
  const validations = helmObject.spec?.validations;
  const cubValidations = cubObject.spec?.validations;
  if (!Array.isArray(validations) || !Array.isArray(cubValidations) || validations.length !== cubValidations.length) return false;
  const strip = (value) => value.replace(/\n[ \t]*\n/g, "\n");
  for (const [index, validation] of validations.entries()) {
    const helmExpression = validation.expression;
    const cubExpression = cubValidations[index]?.expression;
    if (typeof helmExpression !== "string" || typeof cubExpression !== "string") continue;
    if (helmExpression === cubExpression) continue;
    if (strip(helmExpression) !== strip(cubExpression)) return false;
    cubValidations[index] = { ...cubValidations[index], expression: helmExpression };
  }
  return JSON.stringify(helmObject) === JSON.stringify(cubObject);
}
