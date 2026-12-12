#!/usr/bin/env node

// Reports what a package does when it is installed into another namespace.
//
// A package with the set-namespace step moves its objects to the namespace
// asked for at install. The step does not look inside a string, so a chart
// that writes its namespace into one (a ServiceAccount user name, a Service
// address, a command-line flag) keeps the namespace it was rendered into
// there. The generators fail a version being built on such a field
// (scripts/lib/namespace-step.mjs). This script reports the same comparison
// for a package that exists, and writes nothing.
//
//   node scripts/run-with-pinned-installer.mjs -- node scripts/namespace-move-report.mjs packages/<repository>/<chart>/<version> [...]
//   node scripts/run-with-pinned-installer.mjs -- node scripts/namespace-move-report.mjs --all
//
// --all reports every package under packages/ that carries the step.
//
// For each base, the chart is rendered by Helm from what the recipe records:
// the chart and version in source-lock.yaml, the release name, namespace and
// values of the variant, and the Kubernetes version and flags of the render
// receipt. It is rendered first into the recorded namespace, and that render
// must match the one the recipe stores, so the inputs are known to be the
// ones the package was built from. It is then rendered into the probe
// namespace and compared with the package set up into it.
//
// It needs helm, the build the render receipts record, and network access to
// the chart's repository or registry.

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { canonicalObjectMaps, check, readYaml, repoRoot } from "./lib/proof-common.mjs";
import { describeFieldsUnlikeHelm, hasNamespaceStep, inspectNamespaceMove } from "./lib/namespace-step.mjs";

function packagesWithStep() {
  const found = [];
  const root = join(repoRoot, "packages");
  for (const repository of readdirSync(root).sort()) {
    const repositoryRoot = join(root, repository);
    if (!statSync(repositoryRoot).isDirectory()) continue;
    for (const chart of readdirSync(repositoryRoot).sort()) {
      if (!statSync(join(repositoryRoot, chart)).isDirectory()) continue;
      for (const version of readdirSync(join(repositoryRoot, chart)).sort()) {
        const installer = join(repositoryRoot, chart, version, "installer.yaml");
        if (existsSync(installer) && hasNamespaceStep(readYaml(installer).spec?.transformers)) found.push(`packages/${repository}/${chart}/${version}`);
      }
    }
  }
  return found;
}

function helm(args) {
  return execFileSync("helm", args, { encoding: "utf8", maxBuffer: 1024 * 1024 * 200, stdio: ["ignore", "pipe", "pipe"] });
}

function report(packageRel) {
  const rel = packageRel.replace(/^packages\//, "").replace(/\/$/, "");
  const packageRoot = join(repoRoot, "packages", rel);
  const recipe = join(repoRoot, "recipes", rel);
  check(existsSync(join(packageRoot, "installer.yaml")), `no package at packages/${rel}`);
  const installer = readYaml(join(packageRoot, "installer.yaml"));
  if (!hasNamespaceStep(installer.spec?.transformers)) {
    console.log(`packages/${rel} has no set-namespace step, so it stays in the namespace it was rendered into`);
    return 0;
  }
  const lock = readYaml(join(recipe, "source-lock.yaml")).spec;
  const url = lock.repositoryURL ?? "";
  check(url, `recipes/${rel}/source-lock.yaml names no repositoryURL`);
  const source = url.startsWith("oci://") ? [`${url.replace(/\/$/, "")}/${lock.chart}`] : [lock.chart, "--repo", url];
  let unlike = 0;
  for (const base of installer.spec.bases) {
    const variantPath = join(recipe, "variants", base.name, "variant.yaml");
    const receiptPath = join(recipe, "revisions", base.name, "r001", "receipts", "render-receipt.yaml");
    if (!existsSync(variantPath) || !existsSync(receiptPath)) {
      console.log(`packages/${rel} base ${base.name}: the recipe has no variant of that name to render again`);
      continue;
    }
    const variant = readYaml(variantPath).spec;
    const renderer = readYaml(receiptPath).spec.renderer;
    const tempRoot = mkdtempSync(join(tmpdir(), "helm-expt-namespace-move-report-"));
    try {
      // The recorded values are the overrides of the variant; a variant on
      // chart defaults records none.
      const values = variant.valuesProfile ? readYaml(join(recipe, "variants", base.name, variant.valuesProfile)).spec?.values : null;
      const valuesPath = join(tempRoot, "values.json");
      writeFileSync(valuesPath, JSON.stringify(values && !Array.isArray(values) ? values : {}));
      const renderInto = (namespace) =>
        helm([
          "template",
          variant.releaseName,
          ...source,
          "--version",
          lock.chartVersion ?? lock.version,
          "--namespace",
          namespace,
          "--kube-version",
          renderer.kubeVersion,
          ...(renderer.flags ?? []),
          ...(variant.capabilityProfile?.apiVersions ?? []).flatMap((apiVersion) => ["--api-versions", apiVersion]),
          "--values",
          valuesPath,
        ]);
      const stored = readFileSync(join(recipe, "revisions", base.name, "r001", "rendered", "release-objects.yaml"), "utf8");
      const replay = canonicalObjectMaps(stored, renderInto(variant.namespace));
      if (JSON.stringify(replay.helm) !== JSON.stringify(replay.cub)) {
        console.log(`packages/${rel} base ${base.name}: Helm does not render the stored release objects again from the recorded inputs, so nothing is compared`);
        continue;
      }
      const move = inspectNamespaceMove({ namespace: variant.namespace, packageRoot, base: base.name, tempRoot, renderInto });
      unlike += move.fieldsUnlikeHelm.length;
      console.log(
        `packages/${rel} base ${base.name}, rendered into ${variant.namespace}: ${move.objectsInProbeNamespace} object(s) moved, ${move.objectsLeft.length} left, ${move.namespaceDependentFields} field(s) Helm writes the namespace into, ${move.fieldsUnlikeHelm.length} unlike Helm`,
      );
      for (const identity of move.objectsLeft) console.log(`  ${identity.split("|")[1]} ${identity.split("|")[3]} stays in ${variant.namespace}`);
      if (move.fieldsUnlikeHelm.length) console.log(describeFieldsUnlikeHelm(move.fieldsUnlikeHelm));
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  }
  return unlike;
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("--help")) {
  console.log(`Usage:
  node scripts/run-with-pinned-installer.mjs -- node scripts/namespace-move-report.mjs packages/<repository>/<chart>/<version> [...]
  node scripts/run-with-pinned-installer.mjs -- node scripts/namespace-move-report.mjs --all`);
} else {
  const packages = args.includes("--all") ? packagesWithStep() : args;
  let unlike = 0;
  let withFields = 0;
  for (const packageRel of packages) {
    const found = report(packageRel);
    unlike += found;
    if (found) withFields += 1;
  }
  console.log(`${packages.length} package version(s), ${withFields} with a field unlike Helm, ${unlike} field(s) in all`);
}
