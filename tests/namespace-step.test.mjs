import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { ebsNodePolicyNamespaceEvidence, namespaceTransformers, takesNamespaceStep } from "../scripts/lib/namespace-step.mjs";
import { parseDocs } from "../scripts/lib/proof-common.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ebsRef = "aws-ebs-csi-driver/aws-ebs-csi-driver";
const ebsPackage = "packages/aws-ebs-csi-driver/aws-ebs-csi-driver";
const ebs269 = readFileSync(join(root, ebsPackage, "2.69.0/bases/default/upstream.yaml"), "utf8");
const expectedCanonicalPrincipal = 'request.userInfo.username == "system:serviceaccount:aws-ebs-csi-driver:ebs-csi-node-sa"';

function policyTransformer(transformers) {
  return transformers.find((transformer) => transformer.description?.startsWith("Keep the EBS node policy principal"));
}

function setupYaml(source, namespace, principalNamespace) {
  return source
    .replaceAll('namespace: "aws-ebs-csi-driver"', `namespace: "${namespace}"`)
    .replace(expectedCanonicalPrincipal, `request.userInfo.username == "system:serviceaccount:${principalNamespace}:ebs-csi-node-sa"`);
}

test("EBS namespace step rewrites only its reviewed policy principal", () => {
  const canonical = namespaceTransformers(ebsRef, "aws-ebs-csi-driver", [ebs269]);
  const transformer = policyTransformer(canonical);
  assert.ok(transformer, "canonical install should include the scoped policy rewrite");
  assert.equal(canonical[0].invocations[0].name, "set-namespace");
  assert.equal(transformer.whereResource, "ConfigHub.ResourceType = 'admissionregistration.k8s.io/v1/ValidatingAdmissionPolicy' AND ConfigHub.ResourceNameWithoutScope = 'ebs-csi-node'");
  assert.equal(transformer.invocations[0].args[0], '(.spec.matchConditions[] | select(.name == "node-service-account") | .expression) = "request.userInfo.username == \\\"system:serviceaccount:{{ .Namespace }}:ebs-csi-node-sa\\\""');
  assert.deepEqual(ebsNodePolicyNamespaceEvidence(ebsRef, "aws-ebs-csi-driver", ebs269), {
    ebsNodePolicyPrincipalMatchesInstallNamespace: true,
  });

  const alternateSource = ebs269.replace("  variables:\n", "    - name: unrelated-operation-guard\n      expression: request.operation == 'CREATE'\n  variables:\n");
  const alternate = setupYaml(alternateSource, "storage-system", "storage-system");
  const sourcePolicy = parseDocs(alternateSource).find((doc) => doc.kind === "ValidatingAdmissionPolicy");
  const outputPolicy = parseDocs(alternate).find((doc) => doc.kind === "ValidatingAdmissionPolicy");
  const expectedSpec = structuredClone(sourcePolicy.spec);
  expectedSpec.matchConditions.find((condition) => condition.name === "node-service-account").expression = 'request.userInfo.username == "system:serviceaccount:storage-system:ebs-csi-node-sa"';
  assert.deepEqual(outputPolicy.spec, expectedSpec, "only the reviewed principal changes; extra conditions, variables, and validations stay intact");
  assert.deepEqual(ebsNodePolicyNamespaceEvidence(ebsRef, "storage-system", alternate), {
    ebsNodePolicyPrincipalMatchesInstallNamespace: true,
  });
  assert.throws(() => ebsNodePolicyNamespaceEvidence(ebsRef, "storage-system", setupYaml(ebs269, "storage-system", "aws-ebs-csi-driver")), /principal does not follow install namespace/);
});

test("EBS namespace generation fails closed if the reviewed policy or ServiceAccount shape changes", () => {
  assert.throws(() => namespaceTransformers(ebsRef, "aws-ebs-csi-driver", [ebs269.replace(expectedCanonicalPrincipal, "request.userInfo.username != ''")]), /expression changed/);
  assert.throws(() => namespaceTransformers(ebsRef, "aws-ebs-csi-driver", [ebs269.replace("name: node-service-account", "name: other-condition")]), /expression changed/);
  assert.throws(() => namespaceTransformers(ebsRef, "aws-ebs-csi-driver", [ebs269.replace('name: "ebs-csi-node-sa"', 'name: "renamed-node-sa"')]), /must render exactly one ebs-csi-node-sa ServiceAccount/);
  assert.throws(() => namespaceTransformers(ebsRef, "aws-ebs-csi-driver", [ebs269.replace("kind: ValidatingAdmissionPolicy\nmetadata:\n  name: ebs-csi-node", "kind: ConfigMap\nmetadata:\n  name: ebs-csi-node")]), /must render exactly one ebs-csi-node ValidatingAdmissionPolicy/);
});

test("ordinary charts get only the generic namespace step and published EBS 2.68.1 stays immutable", () => {
  const ordinary = `apiVersion: v1\nkind: ServiceAccount\nmetadata:\n  name: app\n  namespace: app-system\n`;
  assert.equal(namespaceTransformers("example/app", "app-system", [ordinary]).length, 1);

  assert.equal(takesNamespaceStep("aws-ebs-csi-driver", "aws-ebs-csi-driver", "2.68.1"), false);
  const historicalInstaller = readFileSync(join(root, ebsPackage, "2.68.1/installer.yaml"), "utf8");
  assert.doesNotMatch(historicalInstaller, /name: "set-namespace"/);
  assert.equal(takesNamespaceStep("aws-ebs-csi-driver", "aws-ebs-csi-driver", "2.69.0"), true);
});

test("objects kept in another namespace share one step per kind only when the declaration asks", () => {
  const service = (name, namespace) => `apiVersion: v1\nkind: Service\nmetadata:\n  name: ${name}\n  namespace: ${namespace}\n`;
  const rendered = [[service("home", "monitoring"), service("one", "kube-system"), service("two", "kube-system")].join("---\n")];
  const where = (options) => namespaceTransformers("example/chart", "monitoring", rendered, options).slice(1).map((step) => step.whereResource);
  assert.deepEqual(where(), [
    "ConfigHub.ResourceType = 'v1/Service' AND ConfigHub.ResourceNameWithoutScope = 'one'",
    "ConfigHub.ResourceType = 'v1/Service' AND ConfigHub.ResourceNameWithoutScope = 'two'",
  ]);
  assert.deepEqual(where({ groupRestores: true }), ["ConfigHub.ResourceType = 'v1/Service' AND ConfigHub.ResourceNameWithoutScope IN ('one', 'two')"]);
});
