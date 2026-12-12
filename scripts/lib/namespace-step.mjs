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

// A step up from a field to the one inside it, written the way a person
// would point at it: spec.matchConditions[name=node-service-account].expression.
function fieldPath(path) {
  return path
    .map((step, index) => {
      if (typeof step === "number") return `[${step}]`;
      if (step.startsWith("[")) return step;
      if (step === "(JSON)") return ", in its JSON, ";
      if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(step)) return `[${JSON.stringify(step)}]`;
      return index === 0 || path[index - 1] === "(JSON)" ? step : `.${step}`;
    })
    .join("");
}

// The part of a long string that differs, on one line.
function excerpt(value, other) {
  if (typeof value !== "string") return value === undefined ? "nothing" : JSON.stringify(value);
  if (value.length <= 160) return JSON.stringify(value);
  let from = 0;
  if (typeof other === "string") while (from < value.length && from < other.length && value[from] === other[from]) from += 1;
  const start = Math.max(0, from - 60);
  const end = Math.min(value.length, from + 100);
  return JSON.stringify(`${start > 0 ? "..." : ""}${value.slice(start, end)}${end < value.length ? "..." : ""}`);
}

function embeddedJSON(text) {
  if (typeof text !== "string" || !/^\s*[{[]/.test(text)) return undefined;
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" ? value : undefined;
  } catch {
    return undefined;
  }
}

// A Secret holds its values in base64, where the namespace cannot be seen.
function readable(kind, path, value) {
  if (kind !== "Secret" || path.length !== 2 || path[0] !== "data" || typeof value !== "string") return value;
  const text = Buffer.from(value, "base64").toString("utf8");
  return Buffer.from(text, "utf8").toString("base64") === value.replace(/\s+/g, "") ? text : value;
}

// The fields Helm writes the namespace into, and the ones among them that the
// package does not follow when it is set up into another namespace.
//
// `helmProbeYaml` is the chart rendered by Helm into the probe namespace, and
// `cubProbeYaml` is the package set up into it. The probe namespace is a name
// no chart uses, so a string of the Helm render that holds it holds the
// namespace, and nothing has to be guessed: a chart installed into a namespace
// named after it writes that name in labels, images and commands too, and
// those do not change with the namespace. set-namespace rewrites an object's
// own namespace and the subjects of a binding. It does not look inside a
// string, so a namespace written into a ServiceAccount user name
// (system:serviceaccount:<namespace>:<name>), a Service address
// (<name>.<namespace>.svc) or a <namespace>/<name> reference stays as it was
// rendered. A namespace a chart writes itself, such as kube-system, is the
// same in both and is never reported.
export function fieldsUnlikeHelm({ helmProbeYaml, cubProbeYaml, namespace, probe = NAMESPACE_PROBE }) {
  const semantic = canonicalObjectMaps(helmProbeYaml, cubProbeYaml);
  adoptSetNamespace(semantic, probe);
  const back = (text) => text.split(probe).join(namespace);
  const unlike = [];
  let dependentFields = 0;
  for (const key of Object.keys(semantic.helm).sort()) {
    const [apiVersion, kind, objectNamespace, name] = key.split("|");
    const object = `${kind} ${name}`;
    let cubKey = key;
    if (!(key in semantic.cub)) {
      let field = "metadata.namespace";
      let helm = objectNamespace;
      if (name.includes(probe)) {
        // The object's name is built from the namespace, and the package
        // keeps the name it was rendered with.
        field = "metadata.name";
        helm = name;
        cubKey = [apiVersion, kind, objectNamespace, back(name)].join("|");
        dependentFields += 1;
      } else if (objectNamespace === probe) {
        // The package leaves the object in the rendered namespace. That is
        // reported as an object left there, and its fields are still compared.
        cubKey = [apiVersion, kind, namespace, name].join("|");
        field = null;
      } else if (objectNamespace.includes(probe)) {
        // So is the namespace it is in.
        cubKey = [apiVersion, kind, back(objectNamespace), name].join("|");
        dependentFields += 1;
      } else {
        // Helm keeps the object in a namespace the chart names, and the
        // package has it somewhere else: set-namespace moved it.
        cubKey = Object.keys(semantic.cub).find((other) => {
          const [otherVersion, otherKind, , otherName] = other.split("|");
          return otherVersion === apiVersion && otherKind === kind && otherName === name;
        });
      }
      const inCub = cubKey && cubKey in semantic.cub;
      const string = !inCub ? "nothing" : JSON.stringify(field === "metadata.name" ? cubKey.split("|")[3] : cubKey.split("|")[2]);
      if (field || !inCub) unlike.push({ object, field: field ?? "metadata.namespace", string, helm: JSON.stringify(helm) });
      if (!inCub) continue;
    }
    // A Secret is always read: its values are in base64, where the probe
    // namespace cannot be seen until they are decoded.
    if (kind !== "Secret" && !semantic.helm[key].includes(probe)) continue;
    const cub = JSON.parse(semantic.cub[cubKey]);
    const visit = (helmValue, cubValue, path) => {
      if (Array.isArray(helmValue)) {
        helmValue.forEach((item, index) => {
          const step = item && typeof item === "object" && typeof item.name === "string" ? `[name=${item.name}]` : index;
          visit(item, Array.isArray(cubValue) ? cubValue[index] : undefined, [...path, step]);
        });
        return;
      }
      if (helmValue && typeof helmValue === "object") {
        for (const [field, value] of Object.entries(helmValue)) {
          const inCub = cubValue && typeof cubValue === "object" && !Array.isArray(cubValue) ? cubValue : {};
          if (field.includes(probe)) {
            dependentFields += 1;
            if (!(field in inCub)) {
              unlike.push({ object, field: `${fieldPath(path)} (field name)`, string: back(field) in inCub ? JSON.stringify(back(field)) : "nothing", helm: JSON.stringify(field) });
            }
          }
          visit(value, inCub[field] ?? inCub[back(field)], [...path, field]);
        }
        return;
      }
      if (typeof helmValue !== "string") return;
      const helmText = readable(kind, path, helmValue);
      if (!helmText.includes(probe)) return;
      // The object's own namespace is counted as an object in the probe namespace.
      if (path.length === 2 && path[0] === "metadata" && path[1] === "namespace") return;
      dependentFields += 1;
      const cubText = readable(kind, path, cubValue);
      if (cubText === helmText) return;
      // A string that holds JSON, such as a configuration file in a ConfigMap,
      // is compared field by field, so a step that writes the same JSON on
      // fewer lines is not a difference.
      const helmJSON = embeddedJSON(helmText);
      const cubJSON = embeddedJSON(cubText);
      if (helmJSON !== undefined && cubJSON !== undefined) {
        dependentFields -= 1;
        visit(helmJSON, cubJSON, [...path, "(JSON)"]);
        return;
      }
      // A string of several lines, such as a configuration file in a
      // ConfigMap, is reported by the lines that differ.
      const helmLines = helmText.split("\n");
      const cubLines = typeof cubText === "string" ? cubText.split("\n") : [];
      if (helmLines.length > 1 && cubLines.length === helmLines.length) {
        helmLines.forEach((line, index) => {
          if (line === cubLines[index]) return;
          unlike.push({ object, field: `${fieldPath(path)} line ${index + 1}`, string: excerpt(cubLines[index].trim(), line.trim()), helm: excerpt(line.trim(), cubLines[index].trim()) });
        });
        return;
      }
      unlike.push({ object, field: fieldPath(path), string: excerpt(cubText, helmText), helm: excerpt(helmText, cubText) });
    };
    visit(JSON.parse(semantic.helm[key]), cub, []);
  }
  return { dependentFields, unlike };
}

export function describeFieldsUnlikeHelm(unlike) {
  return unlike.map((item) => `  ${item.object} ${item.field} holds ${item.string} where Helm writes ${item.helm}`).join("\n");
}

// Sets the package up a second time into a namespace no chart uses, and
// reports what moved, without failing. `renderInto(namespace)` returns the
// chart rendered by Helm into that namespace, with the inputs the package was
// built from. With it, the fields Helm writes the namespace into are compared
// with the package. Without it, as when a published package is verified from
// the files in the repository, that comparison is left out.
export function inspectNamespaceMove({ namespace, packageRoot, base = "default", tempRoot, renderInto }) {
  const workDir = join(tempRoot, `namespace-move-${base}`);
  runCub(["installer", "setup", "--pull", packageRoot, "--base", base, "--work-dir", workDir, "--non-interactive", "--namespace", NAMESPACE_PROBE]);
  const files = objectFilesFromDirs([join(workDir, "out", "manifests"), join(workDir, "out", "secrets")]);
  const yaml = files.map((file) => file.yaml).join("\n---\n");
  const identities = Object.keys(canonicalObjectMaps("", yaml).cub);
  // The Namespace object itself is named after the namespace and is not in it.
  const left = identities.filter((identity) => identity.split("|")[2] === namespace);
  const escaped = namespace.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const fieldsLeft = (yaml.match(new RegExp(`^\\s*-?\\s*namespace:\\s*["']?${escaped}["']?\\s*$`, "gm")) ?? []).length;
  const strings = renderInto ? fieldsUnlikeHelm({ helmProbeYaml: renderInto(NAMESPACE_PROBE), cubProbeYaml: yaml, namespace }) : null;
  return {
    probeNamespace: NAMESPACE_PROBE,
    objectsInProbeNamespace: identities.filter((identity) => identity.split("|")[2] === NAMESPACE_PROBE).length,
    objectsLeft: left,
    namespaceFieldsStillNamingRenderedNamespace: fieldsLeft,
    ...(strings ? { namespaceDependentFields: strings.dependentFields, fieldsUnlikeHelm: strings.unlike } : {}),
  };
}

// The move check of a package version being built. An object still in the
// rendered namespace fails the chart. So does a field in which the package,
// set up into the probe namespace, is unlike the chart Helm renders into it:
// a string that still names the rendered namespace, or an object set-namespace
// moved that Helm keeps where the chart put it. The message names the object,
// the field and the string, because a version published that way is never
// rebuilt. A namespace field that holds the rendered namespace whatever
// namespace Helm renders into is counted and does not fail it.
export function checkNamespaceMove({ ref, namespace, packageRoot, base = "default", tempRoot, renderInto, objectsMayStay = false }) {
  const move = inspectNamespaceMove({ namespace, packageRoot, base, tempRoot, renderInto });
  check(objectsMayStay || move.objectsLeft.length === 0, `${ref} set-namespace left object(s) in ${namespace}: ${move.objectsLeft.join(", ")}`);
  const unlike = renderInto ? move.fieldsUnlikeHelm : [];
  check(
    unlike.length === 0,
    `${ref} set up into another namespace is unlike the chart Helm renders into it, in ${unlike.length} field(s) that set-namespace does not get right:\n${describeFieldsUnlikeHelm(unlike)}\nThe package needs a step for each one, written after set-namespace. Until it has them, the chart stays on its published version.`,
  );
  return {
    probeNamespace: move.probeNamespace,
    objectsInProbeNamespace: move.objectsInProbeNamespace,
    objectsLeftInRenderedNamespace: move.objectsLeft.length,
    namespaceFieldsStillNamingRenderedNamespace: move.namespaceFieldsStillNamingRenderedNamespace,
    ...(renderInto ? { namespaceDependentFields: move.namespaceDependentFields, fieldsUnlikeHelmInProbeNamespace: 0 } : {}),
  };
}
