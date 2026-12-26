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

import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { canonicalObjectMaps, check, objectFilesFromDirs, parseDocs, readYaml, repoRoot, runCub, writeYaml } from "./proof-common.mjs";

export const NAMESPACE_STEP_REGISTER = "data/package-updates/published-without-namespace-step.yaml";
export const NAMESPACE_PROBE = "namespace-move-check";
// A second name no chart uses. Steps written from what the first probe showed
// are checked in this one too, so a step that only suits the first is refused.
export const SECOND_NAMESPACE_PROBE = "another-install-namespace";

const EBS_CHART_REF = "aws-ebs-csi-driver/aws-ebs-csi-driver";
const EBS_NODE_POLICY_NAME = "ebs-csi-node";
const EBS_NODE_POLICY_CONDITION = "node-service-account";
const EBS_NODE_SERVICE_ACCOUNT = "ebs-csi-node-sa";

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
//
// `groupRestores` puts the objects of one kind that go back to one namespace
// in a single step. It is asked for by the declaration, because a published
// package keeps the steps it was built with.
export function namespaceTransformers(ref, namespace, renderedYamls, { groupRestores = false } = {}) {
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
  const kept = [...elsewhere.entries()].sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)).map(([key, object]) => {
    check(!home.has(key), `${ref} renders ${object.kind} ${object.name} into ${namespace} and into ${object.namespace}; its package needs a hand-written namespace step`);
    check(!/['"\\]/.test(`${object.name}${object.namespace}`), `${ref} renders ${object.kind} ${object.name} with a quote in its name or namespace`);
    return object;
  });
  const groups = new Map();
  for (const object of kept) {
    const group = groupRestores ? `${object.type}|${object.namespace}` : `${object.type}|${object.namespace}|${object.name}`;
    groups.set(group, [...(groups.get(group) ?? []), object]);
  }
  const restores = [...groups.values()].map((objects) => {
    const [{ type, kind, namespace: ownNamespace }] = objects;
    return restoreStep(type, kind, objects.map((object) => object.name), ownNamespace);
  });
  const ebsPolicy = ebsNodePolicyNamespaceTransformer(ref, namespace, renderedYamls);
  return [namespaceStep(), ...restores, ...(ebsPolicy ? [ebsPolicy] : [])];
}

function restoreStep(type, kind, names, namespace) {
  return {
    description: names.length === 1 ? `${kind} ${names[0]} stays in ${namespace}.` : `${kind} objects ${names.join(", ")} stay in ${namespace}.`,
    invocations: [{ name: "set-yq", args: [`.metadata.namespace = "${namespace}"`] }],
    toolchain: "Kubernetes/YAML",
    whereResource: `ConfigHub.ResourceType = '${type}' AND ConfigHub.ResourceNameWithoutScope ${names.length === 1 ? `= '${names[0]}'` : `IN (${names.map((name) => `'${name}'`).join(", ")})`}`,
  };
}

// The objects the steps written by restoreStep keep in a namespace of their
// own, as <apiVersion>|<kind>|<name>|<namespace>.
function keptObjects(transformers) {
  const kept = new Set();
  for (const step of transformers ?? []) {
    const namespace = step.invocations?.[0]?.args?.[0]?.match(/^\.metadata\.namespace = "([^"{}]+)"$/)?.[1];
    const type = step.whereResource?.match(/^ConfigHub\.ResourceType = '([^']+)\/([^'/]+)' AND ConfigHub\.ResourceNameWithoutScope (?:= |IN \()/);
    if (!namespace || !type) continue;
    for (const [, name] of step.whereResource.slice(type[0].length).matchAll(/'([^']+)'/g)) kept.add([type[1], type[2], name, namespace].join("|"));
  }
  return kept;
}

function isEbsChart(ref) {
  return ref === EBS_CHART_REF || ref.startsWith(`${EBS_CHART_REF} `);
}

function expectedEbsNodePrincipal(namespace) {
  return `request.userInfo.username == "system:serviceaccount:${namespace}:${EBS_NODE_SERVICE_ACCOUNT}"`;
}

function ebsNodePolicyNamespaceTransformer(ref, namespace, renderedYamls) {
  if (!isEbsChart(ref)) return null;
  const docs = renderedYamls.flatMap((yaml) => parseDocs(yaml));
  const policies = docs.filter((doc) => doc.apiVersion === "admissionregistration.k8s.io/v1"
    && doc.kind === "ValidatingAdmissionPolicy"
    && doc.metadata?.name === EBS_NODE_POLICY_NAME);
  check(policies.length === 1, `${ref} must render exactly one ${EBS_NODE_POLICY_NAME} ValidatingAdmissionPolicy before namespace parameterization`);
  const conditions = policies[0].spec?.matchConditions?.filter((condition) => condition?.name === EBS_NODE_POLICY_CONDITION) ?? [];
  check(conditions.length === 1 && conditions[0].expression === expectedEbsNodePrincipal(namespace), `${ref} ${EBS_NODE_POLICY_NAME} ${EBS_NODE_POLICY_CONDITION} expression changed; update the reviewed namespace transformer`);
  const serviceAccounts = docs.filter((doc) => doc.apiVersion === "v1"
    && doc.kind === "ServiceAccount"
    && doc.metadata?.name === EBS_NODE_SERVICE_ACCOUNT);
  check(serviceAccounts.length === 1 && serviceAccounts[0].metadata?.namespace === namespace, `${ref} must render exactly one ${EBS_NODE_SERVICE_ACCOUNT} ServiceAccount in ${namespace}`);
  return {
    description: "Keep the EBS node policy principal aligned with the selected install namespace.",
    invocations: [{
      name: "set-yq",
      args: [`(.spec.matchConditions[] | select(.name == "${EBS_NODE_POLICY_CONDITION}") | .expression) = "request.userInfo.username == \\\"system:serviceaccount:{{ .Namespace }}:${EBS_NODE_SERVICE_ACCOUNT}\\\""`],
    }],
    toolchain: "Kubernetes/YAML",
    whereResource: `ConfigHub.ResourceType = 'admissionregistration.k8s.io/v1/ValidatingAdmissionPolicy' AND ConfigHub.ResourceNameWithoutScope = '${EBS_NODE_POLICY_NAME}'`,
  };
}

// This is deliberately scoped to the one reviewed EBS CEL principal. It does
// not claim that arbitrary namespace strings embedded elsewhere were rewritten.
export function ebsNodePolicyNamespaceEvidence(ref, namespace, yaml) {
  if (!isEbsChart(ref)) return undefined;
  const docs = parseDocs(yaml);
  const policies = docs.filter((doc) => doc.apiVersion === "admissionregistration.k8s.io/v1"
    && doc.kind === "ValidatingAdmissionPolicy"
    && doc.metadata?.name === EBS_NODE_POLICY_NAME);
  check(policies.length === 1, `${ref} setup must contain exactly one ${EBS_NODE_POLICY_NAME} ValidatingAdmissionPolicy`);
  const conditions = policies[0].spec?.matchConditions?.filter((condition) => condition?.name === EBS_NODE_POLICY_CONDITION) ?? [];
  check(conditions.length === 1 && conditions[0].expression === expectedEbsNodePrincipal(namespace), `${ref} ${EBS_NODE_POLICY_CONDITION} principal does not follow install namespace ${namespace}`);
  const serviceAccounts = docs.filter((doc) => doc.apiVersion === "v1"
    && doc.kind === "ServiceAccount"
    && doc.metadata?.name === EBS_NODE_SERVICE_ACCOUNT);
  check(serviceAccounts.length === 1 && serviceAccounts[0].metadata?.namespace === namespace, `${ref} ${EBS_NODE_SERVICE_ACCOUNT} ServiceAccount does not follow install namespace ${namespace}`);
  return { ebsNodePolicyPrincipalMatchesInstallNamespace: true };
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
      if (!inCub && objectNamespace === "" && field === "metadata.namespace") {
        // An object outside any namespace is missing by its name. A chart's own
        // Namespace object is the usual one: set-namespace renames it to the
        // install namespace.
        field = "metadata.name";
        helm = name;
      }
      const string = !inCub ? "nothing" : JSON.stringify(field === "metadata.name" ? cubKey.split("|")[3] : cubKey.split("|")[2]);
      let at = null;
      if (inCub && field === "metadata.name") at = { apiVersion, kind, name: back(name), rename: name };
      else if (inCub && field === "metadata.namespace" && !objectNamespace.includes(probe)) at = { apiVersion, kind, name, stays: objectNamespace };
      if (field || !inCub) unlike.push({ object, field: field ?? "metadata.namespace", string, helm: JSON.stringify(helm), at });
      if (!inCub) continue;
    }
    // A Secret is always read: its values are in base64, where the probe
    // namespace cannot be seen until they are decoded.
    // A field the chart gives a namespace of its own is read too when the
    // package holds the probe namespace: set-namespace also writes the subjects
    // of a binding and the Service of a webhook.
    if (kind !== "Secret" && !semantic.helm[key].includes(probe) && !semantic.cub[cubKey].includes(probe)) continue;
    const cub = JSON.parse(semantic.cub[cubKey]);
    // `steps` is the path as the values hold it, and `within` is the string a
    // field was found in when the string holds JSON: what a step that
    // corrects the field needs, beside what a person reads.
    const visit = (helmValue, cubValue, path, steps = [], within = null) => {
      if (Array.isArray(helmValue)) {
        helmValue.forEach((item, index) => {
          const named = item && typeof item === "object" && typeof item.name === "string";
          const step = named ? `[name=${item.name}]` : index;
          // An entry whose name is itself built from the namespace is found by
          // its place, because a step corrects the name too.
          const alone = named && helmValue.filter((other) => other?.name === item.name).length === 1 && cubValue?.[index]?.name === item.name;
          visit(item, Array.isArray(cubValue) ? cubValue[index] : undefined, [...path, step], [...steps, alone ? { name: item.name } : { index }], within);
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
          visit(value, inCub[field] ?? inCub[back(field)], [...path, field], [...steps, { key: field }], within);
        }
        return;
      }
      if (typeof helmValue !== "string") return;
      const rawHelm = readable(kind, path, helmValue);
      const moved = typeof cubValue === "string" && cubValue === probe && rawHelm !== probe && !rawHelm.includes(probe);
      if (!rawHelm.includes(probe) && !moved) return;
      // The object's own namespace is counted as an object in the probe namespace.
      if (path.length === 2 && path[0] === "metadata" && path[1] === "namespace") return;
      if (!moved) dependentFields += 1;
      const cubText = readable(kind, path, cubValue);
      // The installer (through kustomize) drops the blank line a file in a
      // ConfigMap starts with, whatever namespace it is set up into.
      const helmText = rawHelm.startsWith("\n") && typeof cubText === "string" && !cubText.startsWith("\n") ? rawHelm.slice(1) : rawHelm;
      if (cubText === helmText) return;
      const at = within ?? { apiVersion, kind, name: cubKey.split("|")[3], steps, was: cubText, wanted: helmText, encoded: rawHelm !== helmValue };
      // A string that holds JSON, such as a configuration file in a ConfigMap,
      // is compared field by field, so a step that writes the same JSON on
      // fewer lines is not a difference.
      const helmJSON = embeddedJSON(helmText);
      const cubJSON = embeddedJSON(cubText);
      if (helmJSON !== undefined && cubJSON !== undefined) {
        dependentFields -= 1;
        visit(helmJSON, cubJSON, [...path, "(JSON)"], steps, at);
        return;
      }
      // A string of several lines, such as a configuration file in a
      // ConfigMap, is reported by the lines that differ.
      const helmLines = helmText.split("\n");
      const cubLines = typeof cubText === "string" ? cubText.split("\n") : [];
      if (helmLines.length > 1 && cubLines.length === helmLines.length) {
        helmLines.forEach((line, index) => {
          if (line === cubLines[index]) return;
          unlike.push({ object, field: `${fieldPath(path)} line ${index + 1}`, string: excerpt(cubLines[index].trim(), line.trim()), helm: excerpt(line.trim(), cubLines[index].trim()), at });
        });
        return;
      }
      unlike.push({ object, field: fieldPath(path), string: excerpt(cubText, helmText), helm: excerpt(helmText, cubText), at });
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
export function inspectNamespaceMove({ namespace, packageRoot, base = "default", tempRoot, renderInto, probe = NAMESPACE_PROBE }) {
  const workDir = join(tempRoot, `${probe}-${base}`);
  runCub(["installer", "setup", "--pull", packageRoot, "--base", base, "--work-dir", workDir, "--non-interactive", "--namespace", probe]);
  const files = objectFilesFromDirs([join(workDir, "out", "manifests"), join(workDir, "out", "secrets")]);
  const yaml = files.map((file) => file.yaml).join("\n---\n");
  const identities = Object.keys(canonicalObjectMaps("", yaml).cub);
  // The Namespace object itself is named after the namespace and is not in it.
  // Neither is an object a step puts back on purpose.
  const kept = keptObjects(readYaml(join(packageRoot, "installer.yaml")).spec?.transformers);
  const left = identities.filter((identity) => {
    const [apiVersion, kind, objectNamespace, name] = identity.split("|");
    return objectNamespace === namespace && !kept.has([apiVersion, kind, name, objectNamespace].join("|"));
  });
  const escaped = namespace.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const fieldsLeft = (yaml.match(new RegExp(`^\\s*-?\\s*namespace:\\s*["']?${escaped}["']?\\s*$`, "gm")) ?? []).length;
  const strings = renderInto ? fieldsUnlikeHelm({ helmProbeYaml: renderInto(probe), cubProbeYaml: yaml, namespace, probe }) : null;
  return {
    probeNamespace: probe,
    objectsInProbeNamespace: identities.filter((identity) => identity.split("|")[2] === probe).length,
    objectsLeft: left,
    namespaceFieldsStillNamingRenderedNamespace: fieldsLeft,
    ...(strings ? { namespaceDependentFields: strings.dependentFields, fieldsUnlikeHelm: strings.unlike } : {}),
    setupYaml: yaml,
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
  // The step written for the EBS node policy is checked by name as well, on
  // every run: this check needs no Helm render, so it also holds when a
  // published package is verified from the repository.
  const policyEvidence = ebsNodePolicyNamespaceEvidence(ref, NAMESPACE_PROBE, move.setupYaml);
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
    ...(policyEvidence ?? {}),
    ...(renderInto ? { namespaceDependentFields: move.namespaceDependentFields, fieldsUnlikeHelmInProbeNamespace: 0 } : {}),
  };
}

// ------------------------------------------------- steps for the fields left

// A string inside a yq expression. The installer expands {{ }} in a step's
// arguments, so a text that holds braces of its own cannot be written there.
function yqString(text) {
  if (/\{\{|\}\}|\\/.test(text) || /[\x00-\x1f\x7f]/.test(text)) return null;
  return `"${text.replace(/"/g, '\\"')}"`;
}

const templated = (text, probe) => {
  const written = yqString(text);
  return written === null ? null : written.split(probe).join("{{ .Namespace }}");
};

// A regular expression that matches `text` and nothing else, written without a
// backslash because the expression passes through three layers of quoting.
function literalPattern(text) {
  if (text.includes("^")) return null;
  return yqString(text.replace(/[.*+?()|[{}$]/g, (character) => `[${character}]`));
}

function yqPath(steps) {
  let path = "";
  steps.forEach((step, index) => {
    if (path === null) return;
    if (step.key !== undefined) {
      const key = yqString(step.key);
      if (key === null) path = null;
      else path += /^[A-Za-z_][A-Za-z0-9_]*$/.test(step.key) ? `.${step.key}` : `${path === "" || path.endsWith("| ") ? "." : ""}[${key}]`;
    } else if (step.name !== undefined) {
      const name = yqString(step.name);
      if (name === null) path = null;
      else path += `[] | select(.name == ${name}) | `;
    } else {
      // An entry of a plain list is found by its value, not by its place.
      path += index === steps.length - 1 ? "[]" : `[${step.index}]`;
    }
  });
  return path;
}

// The part of a line that differs, with enough around it to be found once in
// the file. Text a step cannot hold, such as a backslash at the end of a
// line, is left out of it when something else beside it will do. `write` makes
// the two texts of the step, or null for a part it cannot write.
function differingPart(was, wanted, whole, write) {
  let from = 0;
  while (from < was.length && from < wanted.length && was[from] === wanted[from]) from += 1;
  let tail = 0;
  while (tail < was.length - from && tail < wanted.length - from && was[was.length - 1 - tail] === wanted[wanted.length - 1 - tail]) tail += 1;
  const lefts = [16, 32, 64, 128].map((size) => Math.min(size, from));
  const rights = [16, 8, 4, 2, 1, 0].map((size) => Math.min(size, tail));
  for (const left of lefts) {
    for (const right of rights) {
      const part = was.slice(from - left, was.length - tail + right);
      if (!part || whole.split(part).length !== 2) continue;
      const written = write(part, wanted.slice(from - left, wanted.length - tail + right));
      if (written) return written;
    }
  }
  return null;
}

// The yq expressions that turn one string of the package into the one Helm
// writes, or null when they cannot be written safely.
function correction(at, probe) {
  if (typeof at.was !== "string") return null;
  const path = yqPath(at.steps)?.replace(/ \| $/, "");
  if (!path) return null;
  // The values of a Secret are in base64.
  const [read, written] = at.encoded ? [" | @base64d", " | @base64"] : ["", ""];
  // The text may already hold the namespace asked for, where set-namespace or
  // a step written by hand put it.
  const old = at.was.length <= 200 ? templated(at.was, probe) : null;
  const next = old === null ? null : templated(at.wanted, probe);
  if (old !== null && next !== null) return [{ path: `${path} | select((.${read}) == ${old})`, value: at.encoded ? `(${next}${written})` : next }];
  const was = at.was.split("\n");
  const wanted = at.wanted.split("\n");
  if (was.length !== wanted.length) return null;
  const subs = [];
  const corrected = new Set();
  for (const [index, line] of was.entries()) {
    if (line === wanted[index] || corrected.has(line)) continue;
    // A line the file repeats is corrected once, wherever it stands, when Helm
    // changes every copy of it the same way.
    if (was.some((other, copy) => other === line && wanted[copy] !== wanted[index])) return null;
    corrected.add(line);
    const once = was.filter((other, place) => other !== line || place === index).join("\n");
    const sub = differingPart(line, wanted[index], once, (part, instead) => {
      const pattern = literalPattern(part)?.split(probe).join("{{ .Namespace }}");
      // A $ in a replacement stands for a group, so it is doubled.
      const text = templated(instead.replace(/\$/g, "$$$$"), probe);
      return pattern && text ? `sub(${pattern}; ${text})` : null;
    });
    if (!sub) return null;
    subs.push(sub);
  }
  return [{ path: `${path} | select(tag == "!!str")`, update: `${read ? "@base64d | " : ""}${subs.join(" | ")}${written}` }];
}

const quoted = (names) => (names.length === 1 ? `= '${names[0]}'` : `IN (${names.map((name) => `'${name}'`).join(", ")})`);

// The steps for the fields set-namespace does not get right. An object Helm
// keeps in a namespace of its own is put back there. Everything else is one
// step, because the installer reads every object of the package again for each
// step. It replaces the exact text the chart was rendered with, object by
// object, so it changes nothing in an object that holds something else there.
// `left` lists the fields no step can be written for.
export function namespaceFieldSteps(unlike, probe = NAMESPACE_PROBE) {
  const left = [];
  const seen = new Set();
  const stays = new Map();
  const objects = new Map();
  for (const item of unlike) {
    const { at } = item;
    if (!at || /['"\\]/.test(at.name)) {
      left.push(item);
      continue;
    }
    const type = `${at.apiVersion}/${at.kind}`;
    if (at.stays !== undefined) {
      const key = `${type}|${at.stays}`;
      if (!at.stays) left.push(item);
      else stays.set(key, { type, kind: at.kind, namespace: at.stays, names: [...(stays.get(key)?.names ?? []), at.name] });
      continue;
    }
    const key = `${type}|${at.name}`;
    const entry = objects.get(key) ?? { type, kind: at.kind, name: at.name, fields: [], expressions: [], rename: null };
    entry.fields.push(item.field);
    objects.set(key, entry);
    const own = `select(.apiVersion == "${at.apiVersion}" and .kind == "${at.kind}" and .metadata.name == "${at.name}")`;
    if (at.rename) {
      const name = templated(at.rename, probe);
      if (name) entry.rename = `(${own} | .metadata.name) = ${name}`;
      else left.push(item);
      continue;
    }
    // The object's own name is corrected by its rename, after everything else.
    if (at.steps.length === 2 && at.steps[0].key === "metadata" && at.steps[1].key === "name") continue;
    // Several fields of one string that holds JSON, or several lines of one
    // file, are corrected together.
    const place = `${key}|${JSON.stringify(at.steps)}|${at.was}`;
    if (seen.has(place)) continue;
    const corrections = correction(at, probe);
    if (!corrections) {
      left.push(item);
      continue;
    }
    seen.add(place);
    entry.expressions.push(...corrections.map(({ path, value, update }) => (update ? `(${own} | ${path}) |= (${update})` : `(${own} | ${path}) = ${value}`)));
  }
  const steps = [...stays.values()].map(({ type, kind, names, namespace }) => restoreStep(type, kind, names, namespace));
  const entries = [...objects.values()].filter((entry) => entry.expressions.length || entry.rename);
  if (entries.length) {
    // An object is found by its name, so the names are corrected last.
    const expressions = [...entries.flatMap((entry) => entry.expressions), ...entries.map((entry) => entry.rename).filter(Boolean)];
    steps.push({
      description: `Write the install namespace into the fields set-namespace does not reach: ${entries.map((entry) => `${entry.kind} ${entry.name} (${[...new Set(entry.fields)].join(", ")})`).join("; ")}.`,
      invocations: [{ name: "set-yq", args: [expressions.join(" | ")] }],
      toolchain: "Kubernetes/YAML",
      whereResource: `ConfigHub.ResourceType ${quoted([...new Set(entries.map((entry) => entry.type))])} AND ConfigHub.ResourceNameWithoutScope ${quoted([...new Set(entries.map((entry) => entry.name))])}`,
    });
  }
  return { left, steps };
}

// Completes a package being built. The package is set up into a namespace no
// chart uses and compared with the chart Helm renders into it. For each field
// set-namespace does not get right, a step is added to its installer.yaml, and
// the package is compared again in that namespace and in a second one. A field
// no step can be written for fails the build with the list a person needs.
// Returns the steps added.
export function completeNamespaceSteps({ ref, namespace, packageRoot, base = "default", renderInto, objectsMayStay = false }) {
  const path = join(packageRoot, "installer.yaml");
  if (!hasNamespaceStep(readYaml(path).spec?.transformers)) return [];
  const tempRoot = mkdtempSync(join(tmpdir(), "helm-expt-namespace-steps-"));
  try {
    const first = inspectNamespaceMove({ namespace, packageRoot, base, tempRoot, renderInto });
    const { steps, left } = namespaceFieldSteps(first.fieldsUnlikeHelm);
    if (left.length) console.log(`${ref} ${base}: no step can be written for ${left.length} of the ${first.fieldsUnlikeHelm.length} field(s) set-namespace does not get right:\n${describeFieldsUnlikeHelm(left)}`);
    if (!steps.length || left.length) return [];
    const installer = readYaml(path);
    installer.spec.transformers.push(...steps);
    writeYaml(path, installer);
    for (const probe of [NAMESPACE_PROBE, SECOND_NAMESPACE_PROBE]) {
      rmSync(join(tempRoot, `${probe}-${base}`), { recursive: true, force: true });
      const move = inspectNamespaceMove({ namespace, packageRoot, base, tempRoot, renderInto, probe });
      check(objectsMayStay || move.objectsLeft.length === 0, `${ref} set-namespace left object(s) in ${namespace}: ${move.objectsLeft.join(", ")}`);
      check(
        move.fieldsUnlikeHelm.length === 0,
        `${ref} set up into ${probe} is still unlike the chart Helm renders into it after ${steps.length} step(s) were written for it, in ${move.fieldsUnlikeHelm.length} field(s):\n${describeFieldsUnlikeHelm(move.fieldsUnlikeHelm)}\nThe package needs its steps written by hand.`,
      );
    }
    console.log(`${ref} ${base}: wrote ${steps.length} step(s) for fields set-namespace does not get right:\n${steps.map((step) => `  ${step.description}`).join("\n")}`);
    return steps;
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
}
