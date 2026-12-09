// The set-namespace step of an installer package, shared by the generators
// that build packages from Helm charts.
//
// A package whose installer.yaml has no set-namespace step keeps the namespace
// its chart was rendered into, whatever namespace is asked for at install
// (#2521). A package with the step is rendered into a namespace of its own,
// and the step sets the namespace asked for on every namespaced resource and
// on RBAC subjects.
//
// A published package version is never rebuilt, so the versions published
// before the step are listed in
// data/package-updates/published-without-namespace-step.yaml and keep the
// layout they have. Every version built after them carries the step.

import { existsSync } from "node:fs";
import { join } from "node:path";

import { canonicalObjectMaps, check, objectFilesFromDirs, readYaml, repoRoot, runCub } from "./proof-common.mjs";

export const NAMESPACE_STEP_REGISTER = "data/package-updates/published-without-namespace-step.yaml";
export const NAMESPACE_PROBE = "namespace-move-check";

export const NAMESPACE_STEP = Object.freeze({
  description: "Set the namespace on every namespaced resource and on RBAC subjects.",
  invocations: [{ name: "set-namespace", args: ["{{ .Namespace }}"] }],
  toolchain: "Kubernetes/YAML",
  whereResource: "",
});

export function namespaceStep() {
  return JSON.parse(JSON.stringify(NAMESPACE_STEP));
}

// The transformers that set the namespace of a package rendered into
// `namespace`. set-namespace moves every namespaced resource, and a chart may
// put a few objects in another namespace on purpose: cert-manager's leader
// election Roles are in kube-system. Each such object gets a step after
// set-namespace that puts it back. The subjects of a RoleBinding put back
// this way still follow the install namespace, where the ServiceAccount is.
export function namespaceTransformers(ref, namespace, renderedYamls) {
  const elsewhere = new Map();
  const home = new Set();
  for (const yaml of renderedYamls) {
    for (const identity of Object.keys(canonicalObjectMaps(yaml, "").helm)) {
      const [apiVersion, kind, objectNamespace, name] = identity.split("|");
      const key = `${apiVersion}/${kind}|${name}`;
      if (objectNamespace === "" || objectNamespace === namespace) home.add(key);
      else {
        check(!elsewhere.has(key) || elsewhere.get(key).namespace === objectNamespace, `${ref} renders ${kind} ${name} into two other namespaces; its package needs a hand-written namespace step`);
        elsewhere.set(key, { type: `${apiVersion}/${kind}`, kind, name, namespace: objectNamespace });
      }
    }
  }
  const restores = [...elsewhere.entries()].sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)).map(([key, object]) => {
    check(!home.has(key), `${ref} renders ${object.kind} ${object.name} into ${namespace} and into ${object.namespace}; its package needs a hand-written namespace step`);
    check(!/['"\\]/.test(`${object.name}${object.namespace}`), `${ref} renders ${object.kind} ${object.name} with a quote in its name or namespace`);
    return {
      description: `${object.kind} ${object.name} stays in ${object.namespace}.`,
      invocations: [{ name: "set-yq", args: [`.metadata.namespace = "${object.namespace}"`] }],
      toolchain: "Kubernetes/YAML",
      whereResource: `ConfigHub.ResourceType = '${object.type}' AND ConfigHub.ResourceNameWithoutScope = '${object.name}'`,
    };
  });
  return [namespaceStep(), ...restores];
}

export function hasNamespaceStep(transformers) {
  return (transformers ?? []).some((transformer) => (transformer.invocations ?? []).some((invocation) => invocation.name === "set-namespace"));
}

let registered;
let handWritten;

// The package versions published without the step, as packages/<repo>/<chart>/<version>.
export function publishedWithoutNamespaceStep() {
  if (registered) return registered;
  const path = join(repoRoot, NAMESPACE_STEP_REGISTER);
  const doc = existsSync(path) ? readYaml(path) : null;
  check(doc?.kind === "PackagesPublishedWithoutNamespaceStep", `${NAMESPACE_STEP_REGISTER}: expected kind PackagesPublishedWithoutNamespaceStep`);
  registered = new Set(doc.spec?.packages ?? []);
  handWritten = new Set(doc.spec?.handWritten ?? []);
  return registered;
}

// The published versions whose step was written by hand.
export function handWrittenNamespaceStep() {
  publishedWithoutNamespaceStep();
  return handWritten;
}

// Whether a generator gives this package version the step: every version does,
// except the ones published before it and the ones whose step was written by
// hand.
export function takesNamespaceStep(repository, chart, version) {
  const rel = `packages/${repository}/${chart}/${version}`;
  return !publishedWithoutNamespaceStep().has(rel) && !handWrittenNamespaceStep().has(rel);
}

function sortedJSON(value) {
  if (Array.isArray(value)) return `[${value.map(sortedJSON).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${sortedJSON(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

// Helm leaves metadata.namespace off an object whose template does not write
// it, and set-namespace writes it. A chart may also leave the namespace off a
// ServiceAccount subject of a binding, and set-namespace writes that too.
// Those fields are the step's intended change, so the Helm side takes them
// before the two sides are compared.
export function adoptSetNamespace(semantic, namespace) {
  adoptObjectNamespace(semantic, namespace);
  for (const key of Object.keys(semantic.helm)) {
    if (!/\|(Cluster)?RoleBinding\|/.test(key) || !(key in semantic.cub)) continue;
    const helm = JSON.parse(semantic.helm[key]);
    const cub = JSON.parse(semantic.cub[key]);
    if (!Array.isArray(helm.subjects) || !Array.isArray(cub.subjects) || helm.subjects.length !== cub.subjects.length) continue;
    let adopted = false;
    helm.subjects.forEach((subject, index) => {
      if (subject?.kind === "ServiceAccount" && subject.namespace === undefined && cub.subjects[index]?.namespace === namespace) {
        subject.namespace = namespace;
        adopted = true;
      }
    });
    if (!adopted) continue;
    semantic.helm[key] = sortedJSON(helm);
    semantic.cub[key] = sortedJSON(cub);
  }
}

function adoptObjectNamespace(semantic, namespace) {
  for (const key of Object.keys(semantic.helm)) {
    const [apiVersion, kind, objectNamespace, name] = key.split("|");
    if (objectNamespace !== "") continue;
    const moved = [apiVersion, kind, namespace, name].join("|");
    if (!(moved in semantic.cub) || moved in semantic.helm) continue;
    const doc = JSON.parse(semantic.helm[key]);
    doc.metadata = { ...(doc.metadata ?? {}), namespace };
    semantic.cub[moved] = sortedJSON(JSON.parse(semantic.cub[moved]));
    semantic.helm[moved] = sortedJSON(doc);
    delete semantic.helm[key];
  }
}

// Sets the package up a second time into a namespace no chart uses, and
// reports what moved. An object still in the rendered namespace fails the
// chart. A namespace field elsewhere that still holds the rendered namespace,
// such as one inside a custom resource, is counted and does not fail it.
export function checkNamespaceMove({ ref, namespace, packageRoot, base = "default", tempRoot }) {
  const workDir = join(tempRoot, `namespace-move-${base}`);
  runCub(["installer", "setup", "--pull", packageRoot, "--base", base, "--work-dir", workDir, "--non-interactive", "--namespace", NAMESPACE_PROBE]);
  const files = objectFilesFromDirs([join(workDir, "out", "manifests"), join(workDir, "out", "secrets")]);
  const yaml = files.map((file) => file.yaml).join("\n---\n");
  const identities = Object.keys(canonicalObjectMaps("", yaml).cub);
  // The Namespace object itself is named after the namespace and is not in it.
  const left = identities.filter((identity) => identity.split("|")[2] === namespace);
  check(left.length === 0, `${ref} set-namespace left object(s) in ${namespace}: ${left.join(", ")}`);
  const escaped = namespace.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const fieldsLeft = (yaml.match(new RegExp(`^\\s*-?\\s*namespace:\\s*["']?${escaped}["']?\\s*$`, "gm")) ?? []).length;
  return {
    probeNamespace: NAMESPACE_PROBE,
    objectsInProbeNamespace: identities.filter((identity) => identity.split("|")[2] === NAMESPACE_PROBE).length,
    objectsLeftInRenderedNamespace: 0,
    namespaceFieldsStillNamingRenderedNamespace: fieldsLeft,
  };
}
