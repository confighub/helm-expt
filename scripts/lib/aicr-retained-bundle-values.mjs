// The values the retained AICR v1.5.0 bundle holds for one component, for a
// chart whose proof is written by hand (kube-prometheus-stack, cert-manager).
// The charts declared in scripts/lib/aicr-nested-chart-candidates.mjs bind
// their AICR bases there.
//
// A base bound to the bundle claims to be the chart as AICR configures it.
// `verify` holds the claim to two facts: the base's values are the bytes the
// bundle's own checksum list records, and the bundle's Application pins this
// chart at this version, with the release name and namespace the base uses.
// The bundle holds no render of the component, so the objects are not compared
// with one.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { check, repoRoot, sha256 } from "./proof-common.mjs";

const RELEASE = "v1.5.0";
const ROOT = "examples/aicr/retained-bundles/eks-h100-training-kubeflow-v1-5-0/argocd-helm-bundle";

export function aicrRetainedBundleValues({ component, application, chart }) {
  const valuesPath = `${ROOT}/${component}/values.yaml`;
  const read = (path) => readFileSync(join(repoRoot, path), "utf8");
  return {
    release: RELEASE,
    valuesPath,
    valuesText: read(valuesPath),
    note: `The AICR ${RELEASE} bundle holds these values and no render of this component, so this base is bound to the bundle's checksum list and its Application pin and is not compared with an AICR render.`,
    verify({ valuesText }) {
      check(
        read(`${ROOT}/checksums.txt`).split("\n").includes(`${sha256(valuesText)}  ${component}/values.yaml`),
        `the values of the AICR base differ from the bundle checksum list entry ${component}/values.yaml`,
      );
      const templatePath = `${ROOT}/templates/${application}.yaml`;
      // The bundle is a Helm chart, so its Applications are templates and are read line by line.
      const lines = read(templatePath).split("\n").map((line) => line.trim());
      const holds = (line) => check(lines.includes(line), `${templatePath} no longer says ${line}`);
      check(lines.some((line) => line.startsWith("name: ") && line.endsWith(`}}${chart.releaseName}'`)), `${templatePath} no longer names the release ${chart.releaseName}`);
      holds(`namespace: ${chart.namespace}`);
      holds(`chart: ${chart.name}`);
      // AICR writes some versions without the v the chart archive carries.
      check(
        [chart.version, chart.version.replace(/^v/, "")].some((version) => lines.includes(`targetRevision: ${version}`)),
        `${templatePath} no longer pins ${chart.name} ${chart.version}`,
      );
    },
  };
}
