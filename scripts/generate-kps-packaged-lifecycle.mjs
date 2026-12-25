#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

import {
  check,
  parseDocs,
  readYaml,
  relativeRepo,
  repoRoot,
  sha256File,
  toYaml,
  writeYaml,
} from "./lib/proof-common.mjs";

const rootSupportedVersions = ["85.3.3", "86.1.0", "88.6.3", "88.6.5"];
const candidateSupportedVersions = ["87.15.1", "87.19.2", "88.6.3", "88.6.5"];
const proofOutputRoot = process.env.HELM_EXPT_PROOF_OUTPUT_ROOT
  ? join(repoRoot, process.env.HELM_EXPT_PROOF_OUTPUT_ROOT)
  : repoRoot;
const supportedVersions = process.env.HELM_EXPT_PROOF_OUTPUT_ROOT
  ? candidateSupportedVersions
  : rootSupportedVersions;
const offlineCandidate = process.env.HELM_EXPT_PROOF_OFFLINE_CANDIDATE === "1";
const minimalCandidate = process.env.HELM_EXPT_KPS_MINIMAL_CANDIDATE === "1";
if (minimalCandidate) {
  check(offlineCandidate && Boolean(process.env.HELM_EXPT_PROOF_OUTPUT_ROOT) && resolve(proofOutputRoot) !== resolve(repoRoot), "minimal lifecycle requires an isolated offline candidate output root");
}
const minimalValuesPath = join(repoRoot, "examples/prometheus-operator-minimal/values.yaml");
const mode =
  process.argv.find((arg) => ["--generate", "--verify"].includes(arg))
  ?? "--verify";
if (!["--generate", "--verify"].includes(mode)) {
  console.error(`Usage:
  node scripts/generate-kps-packaged-lifecycle.mjs --generate [--version <version>]
  node scripts/generate-kps-packaged-lifecycle.mjs --verify [--version <version>]`);
  process.exit(2);
}
const versionIndex = process.argv.indexOf("--version");
const requestedVersion =
  versionIndex >= 0 ? process.argv[versionIndex + 1] : "";
if (minimalCandidate) check(requestedVersion === "87.19.2", "minimal lifecycle requires explicit version 87.19.2");
if (!requestedVersion) {
  for (const supportedVersion of supportedVersions) {
    const result = spawnSync(
      process.execPath,
      [process.argv[1], mode, "--version", supportedVersion],
      {
        cwd: repoRoot,
        encoding: "utf8",
        stdio: "inherit",
      },
    );
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
  console.log(
    `${mode === "--generate" ? "generated and verified" : "verified"} packaged kube-prometheus-stack lifecycle files for ${supportedVersions.join(" and ")}`,
  );
  process.exit(0);
}
check(
  supportedVersions.includes(requestedVersion),
  `unsupported kube-prometheus-stack lifecycle version ${requestedVersion}`,
);

const chart = "prometheus-community/kube-prometheus-stack";
const version = requestedVersion;
const hasExistingSecretBase = candidateSupportedVersions.includes(version);
const lifecycleBaseNames = minimalCandidate ? ["minimal"] : hasExistingSecretBase
  ? ["default", "no-crds", "existing-secret"]
  : ["default", "no-crds"];
// Bases whose values turn the admission webhooks off. They need the platform's
// CRDs and no webhook setup, and the record says so: a reader that finds no row
// for a base would otherwise take the default base's webhook actions.
const crdOnlyBaseNames = !minimalCandidate && version === "88.6.5" ? ["aicr-eks-training"] : [];
const versionSlug = version.replaceAll(".", "-");
const release = "kube-prometheus-stack";
const namespace = "monitoring";
const routeRoot = join(
  proofOutputRoot,
  "config-catalog",
  "package-extras",
  "prometheus-community",
  "kube-prometheus-stack",
  version,
);
const sourceLockPath = join(
  proofOutputRoot,
  "recipes",
  "prometheus-community",
  "kube-prometheus-stack",
  version,
  "source-lock.yaml",
);
const receiptPath = join(routeRoot, "generation-receipt.yaml");
const generatedFiles = {
  crds: join(routeRoot, "default-crds.yaml"),
  support: join(routeRoot, "hook-support.yaml"),
  createJob: join(routeRoot, "admission-create-job.yaml"),
  patchJob: join(routeRoot, "admission-patch-job.yaml"),
};
const readmePath = join(routeRoot, "README.md");
const preparePath = join(routeRoot, "prepare.sh");
const finishPath = join(routeRoot, "finish.sh");
const lifecycleActionsPath = join(routeRoot, "lifecycle-actions.yaml");
const maintainedTemplateRoot = join(
  repoRoot,
  "config-catalog",
  "package-extras",
  "prometheus-community",
  "kube-prometheus-stack",
  rootSupportedVersions[0],
);
const createJobName = "kube-prometheus-stack-admission-create";
const patchJobName = "kube-prometheus-stack-admission-patch";
const hookImage = ["88.6.3", "88.6.5"].includes(version)
  ? {
      source: "ghcr.io/jkroepke/kube-webhook-certgen:1.8.8",
      pinned: "ghcr.io/jkroepke/kube-webhook-certgen@sha256:cd85a621724cd9043a5b46a784578fa159437712f920166389fce830554e1c44",
    }
  : version === "87.19.2"
  ? {
      source: "ghcr.io/jkroepke/kube-webhook-certgen:1.8.5",
      pinned: "ghcr.io/jkroepke/kube-webhook-certgen@sha256:d0e80b2f62fe43bb5e1b96adc692132fb4522e802f4cf673c09b1f94722b8cb6",
    }
  : version === "87.15.1"
    ? {
      source: "ghcr.io/jkroepke/kube-webhook-certgen:1.8.4",
      pinned: "ghcr.io/jkroepke/kube-webhook-certgen@sha256:76a2170cd0c9a7758c4ac8ac5bbe9b6f73e869a15ffb77d9f684664f7d7b96b1",
      }
    : {
      source: "ghcr.io/jkroepke/kube-webhook-certgen:1.8.3",
      pinned: "ghcr.io/jkroepke/kube-webhook-certgen@sha256:8ce13c365c8e9ced0aad5ef350a53c50b7ca5817f99d856b9eec895db1056728",
    };
const sourceImage = hookImage.source;
const pinnedImage = hookImage.pinned;

if (mode === "--generate") generate();
verify();
console.log("verified the packaged kube-prometheus-stack lifecycle files");

function generate() {
  const sourceLock = readYaml(sourceLockPath);
  const workRoot = mkdtempSync(join(tmpdir(), "helm-expt-kps-package-route-"));
  const archive = join(workRoot, `kube-prometheus-stack-${version}.tgz`);
  try {
    const artifactURL = process.env.HELM_EXPT_CHART_ARTIFACT_URL ?? "";
    const artifactSHA256 = (process.env.HELM_EXPT_CHART_ARTIFACT_SHA256 ?? "").replace(/^sha256:/, "");
    if (artifactURL) {
      check(/^https?:\/\//.test(artifactURL), "kube-prometheus-stack lifecycle candidate requires an HTTP(S) artifact URL");
      must("curl", [
        "--fail",
        "--location",
        "--retry",
        "3",
        "--silent",
        "--show-error",
        "--output",
        archive,
        artifactURL,
      ]);
      check(/^[0-9a-f]{64}$/.test(artifactSHA256), "candidate lifecycle artifact SHA is invalid");
      check(sha256File(archive) === artifactSHA256, "candidate lifecycle artifact SHA mismatch");
    } else {
      must("helm", [
        "pull",
        chart,
        "--version",
        version,
        "--destination",
        workRoot,
      ]);
    }
    check(existsSync(archive), "helm pull did not produce the locked chart archive");
    check(
      sha256File(archive) === sourceLock.spec?.packageSHA256,
      "the downloaded chart archive differs from source-lock.yaml",
    );
    check(
      statSync(archive).size === Number(sourceLock.spec?.packageBytes),
      "the downloaded chart archive byte count differs from source-lock.yaml",
    );

    const rendered = must(
      "helm",
      [
        "template",
        release,
        archive,
        "--namespace",
        namespace,
        "--include-crds",
        "--skip-tests",
        ...(minimalCandidate ? ["--values", minimalValuesPath, "--kube-version", "1.30.0"] : ["--set", "grafana.adminPassword=confighub-grafana-admin-password"]),
      ],
      { maxBuffer: 256 * 1024 * 1024 },
    ).stdout;
    const docs = parseDocs(rendered);
    const hookDocs = docs.filter(isHook);
    const ordinaryDocs = docs.filter((doc) => !isHook(doc));
    const crds = ordinaryDocs.filter(
      (doc) => doc.kind === "CustomResourceDefinition",
    );
    const createJobs = hookDocs.filter(
      (doc) => doc.kind === "Job" && doc.metadata?.name === createJobName,
    );
    const patchJobs = hookDocs.filter(
      (doc) => doc.kind === "Job" && doc.metadata?.name === patchJobName,
    );
    const support = hookDocs.filter((doc) => doc.kind !== "Job");

    const expectedCounts = minimalCandidate ? { total: 31, ordinary: 24, hooks: 7 } : hasExistingSecretBase
      ? { total: 132, ordinary: 125, hooks: 7 }
      : { total: 131, ordinary: 124, hooks: 7 };
    check(docs.length === expectedCounts.total, `expected ${expectedCounts.total} chart objects, found ${docs.length}`);
    check(crds.length === 10, `expected ten CRDs, found ${crds.length}`);
    check(support.length === 5, `expected five support objects, found ${support.length}`);
    check(createJobs.length === 1, "expected one admission-create Job");
    check(patchJobs.length === 1, "expected one admission-patch Job");

    for (const job of [...createJobs, ...patchJobs]) {
      const container = job.spec?.template?.spec?.containers?.[0];
      check(container?.image === sourceImage, "the upstream hook image changed");
      container.image = pinnedImage;
    }

    mkdirSync(routeRoot, { recursive: true });
    materializeMaintainedFiles();
    writeDocuments(generatedFiles.crds, crds);
    writeDocuments(generatedFiles.support, support);
    writeDocuments(generatedFiles.createJob, createJobs);
    writeDocuments(generatedFiles.patchJob, patchJobs);
    if (minimalCandidate) writeDocuments(join(routeRoot, "source-render.yaml"), parseDocs(rendered));
    writeYaml(receiptPath, {
      apiVersion: "helm-expt.confighub.com/v1alpha1",
      kind: "PackagedLifecycleGenerationReceipt",
      ...(minimalCandidate ? { recordedAt: process.env.HELM_EXPT_PROOF_RECORDED_AT ?? new Date().toISOString() } : {}),
      metadata: {
        name: `prometheus-community-kube-prometheus-stack-${versionSlug}`,
      },
      spec: {
        chart,
        version,
        sourceLock: relativeRepo(sourceLockPath),
        chartPackageSha256: sourceLock.spec.packageSHA256,
        totalChartObjects: docs.length,
        ordinaryObjects: ordinaryDocs.length,
        hookObjects: hookDocs.length,
        ...(minimalCandidate ? {
          base: "minimal",
          renderContext: { release, namespace, kubeVersion: "1.30.0", includeCRDs: true, skipTests: true, hooks: true },
          valuesSha256: sha256File(minimalValuesPath),
          rawHelmRenderSha256: createHash("sha256").update(rendered).digest("hex"),
          renderNormalization: "parse-and-serialize-yaml",
          renderedSha256: sha256File(join(routeRoot, "source-render.yaml")),
          renderFile: "source-render.yaml",
          maintainedFiles: Object.fromEntries(["prepare.sh", "finish.sh", "lifecycle-actions.yaml"].map((name) => [name, sha256File(join(routeRoot, name))])),
        } : {}),
        sourceImage,
        pinnedImage,
        files: Object.fromEntries(
          Object.entries(generatedFiles).map(([name, path]) => [
            name,
            {
              path: relativeRepo(path),
              sha256: sha256File(path),
              objects: parseDocs(readFileSync(path, "utf8"))
                .map(objectIdentity)
                .sort(),
            },
          ]),
        ),
      },
    });
    console.log(`wrote ${relativeRepo(receiptPath)}`);
  } finally {
    rmSync(workRoot, { recursive: true, force: true });
  }
}

function materializeMaintainedFiles() {
  if (version === rootSupportedVersions[0]) return;
  for (const name of [
    "README.md",
    "prepare.sh",
    "finish.sh",
    "lifecycle-actions.yaml",
  ]) {
    const template = readFileSync(join(maintainedTemplateRoot, name), "utf8");
    const destination = join(routeRoot, name);
    let rendered = template
      .replaceAll(rootSupportedVersions[0], version)
      .replaceAll(rootSupportedVersions[0].replaceAll(".", "-"), versionSlug);
    if (minimalCandidate && name === "finish.sh") {
      rendered = rendered
        .replace('base="${KPS_LIFECYCLE_BASE:-default}"', 'base="${KPS_LIFECYCLE_BASE:-minimal}"')
        .replace('if [[ "$base" != "default" && "$base" != "no-crds" ]]; then', 'if [[ "$base" != "minimal" ]]; then')
        .replace("This packaged route supports the default and no-crds bases, not %s.", "This packaged route supports the minimal base, not %s.");
    } else if (hasExistingSecretBase && name === "finish.sh") {
      rendered = rendered
        .replace(
          'if [[ "$base" != "default" && "$base" != "no-crds" ]]; then',
          'if [[ "$base" != "default" && "$base" != "no-crds" && "$base" != "existing-secret" ]]; then',
        )
        .replace(
          "This packaged route supports the default and no-crds bases, not %s.",
          "This packaged route supports the default, no-crds, and existing-secret bases, not %s.",
        );
    }
    if (minimalCandidate && name === "README.md") rendered = rendered.replace("Apply the rendered Secrets and ordinary objects.", "Apply the rendered ordinary objects (Helm renders no Secrets; prepare.sh creates the admission Secret).");
    if (offlineCandidate && name === "README.md") {
      rendered = rendered
        .replaceAll("The public `try.sh`", "After qualification and promotion, a generated `try.sh`")
        .replaceAll("ready-to-use", "locally inspectable offline candidate");
      const lines = rendered.trimEnd().split("\n");
      lines.splice(
        1,
        0,
        "",
        "> **Offline candidate only.** This lifecycle route is for local evaluation and has not been live-qualified or root-Catalog-retained.",
      );
      rendered = `${lines.join("\n")}\n`;
    }
    writeFileSync(destination, rendered);
    if (hasExistingSecretBase && name === "lifecycle-actions.yaml") {
      const actions = readYaml(destination);
      const defaultBase = actions.spec?.bases?.find((base) => base.name === "default");
      check(Boolean(defaultBase), "maintained lifecycle actions are missing the default base");
      if (minimalCandidate) actions.spec.bases = [{ ...structuredClone(defaultBase), name: "minimal" }];
      else actions.spec.bases.push({
        ...structuredClone(defaultBase),
        name: "existing-secret",
      });
      const platformCrds = actions.spec.bases.find((base) => base.name === "no-crds")?.actions?.[0];
      check(minimalCandidate || Boolean(platformCrds), "maintained lifecycle actions are missing the no-crds CRD action");
      for (const name of crdOnlyBaseNames) {
        actions.spec.bases.push({ actions: [structuredClone(platformCrds)], name });
      }
      writeYaml(destination, actions);
    }
  }
}

function verify() {
  check(existsSync(receiptPath), `${relativeRepo(receiptPath)} is missing`);
  const receipt = readYaml(receiptPath);
  const sourceLock = readYaml(sourceLockPath);
  const spec = receipt.spec;
  check(
    receipt.kind === "PackagedLifecycleGenerationReceipt"
      && spec?.chart === chart
      && spec?.version === version,
    "the packaged lifecycle receipt source changed",
  );
  check(
    spec.chartPackageSha256 === sourceLock.spec?.packageSHA256,
    "the packaged lifecycle receipt is not tied to the current source lock",
  );
  if (minimalCandidate) {
    check(sourceLock.spec?.packageSHA256 === "b846cc368aaafd122148c8eec9b361d3893c6068d6301ec20d41c8023dcd8c88", "minimal lifecycle requires reviewed chart archive");
    for (const name of ["prepare.sh", "finish.sh", "lifecycle-actions.yaml"]) check(spec.maintainedFiles?.[name] === sha256File(join(routeRoot, name)), `${name} minimal lifecycle binding changed`);
    check(isDeepStrictEqual(spec.renderContext, { release, namespace, kubeVersion: "1.30.0", includeCRDs: true, skipTests: true, hooks: true }), "minimal lifecycle render context changed");
    check(spec.base === "minimal" && spec.valuesSha256 === sha256File(minimalValuesPath), "minimal lifecycle values binding changed");
    check(spec.renderFile === "source-render.yaml" && spec.renderedSha256 === sha256File(join(routeRoot, "source-render.yaml")), "minimal lifecycle source render changed");
    const source = parseDocs(readFileSync(join(routeRoot, "source-render.yaml"), "utf8"));
    check(source.length === 31 && source.filter(isHook).length === 7, "minimal retained render counts changed");
    for (const [name, path] of Object.entries(generatedFiles)) {
      const expected = source.filter((doc) => name === "crds" ? doc.kind === "CustomResourceDefinition" : name === "support" ? isHook(doc) && doc.kind !== "Job" : doc.kind === "Job" && doc.metadata?.name === (name === "createJob" ? createJobName : patchJobName));
      for (const doc of expected) if (doc.kind === "Job") {
        check(doc.spec.template.spec.containers[0].image === sourceImage, "minimal source hook image changed");
        doc.spec.template.spec.containers[0].image = pinnedImage;
      }
      check(isDeepStrictEqual(expected, parseDocs(readFileSync(path, "utf8"))), `${name} differs from minimal source render`);
    }
  }
  const expectedCounts = minimalCandidate ? { total: 31, ordinary: 24, hooks: 7 } : hasExistingSecretBase
    ? { total: 132, ordinary: 125, hooks: 7 }
    : { total: 131, ordinary: 124, hooks: 7 };
  check(
    spec.totalChartObjects === expectedCounts.total
      && spec.ordinaryObjects === expectedCounts.ordinary
      && spec.hookObjects === expectedCounts.hooks,
    "the recorded chart object counts changed",
  );
  check(
    spec.sourceImage === sourceImage && spec.pinnedImage === pinnedImage,
    "the hook image hardening record changed",
  );

  for (const [name, path] of Object.entries(generatedFiles)) {
    check(existsSync(path), `${relativeRepo(path)} is missing`);
    const record = spec.files?.[name];
    check(record?.path === relativeRepo(path), `${name} route path changed`);
    check(record.sha256 === sha256File(path), `${name} route file changed`);
    const docs = parseDocs(readFileSync(path, "utf8"));
    check(
      sameSet(
        docs.map(objectIdentity).sort(),
        [...(record.objects ?? [])].sort(),
      ),
      `${name} route object set changed`,
    );
  }

  const crds = parseDocs(readFileSync(generatedFiles.crds, "utf8"));
  const support = parseDocs(readFileSync(generatedFiles.support, "utf8"));
  const createJob = parseDocs(readFileSync(generatedFiles.createJob, "utf8"));
  const patchJob = parseDocs(readFileSync(generatedFiles.patchJob, "utf8"));
  check(crds.length === 10, "the packaged CRD set must contain ten objects");
  check(support.length === 5, "the packaged hook support set must contain five objects");
  check(
    createJob.length === 1
      && createJob[0].kind === "Job"
      && createJob[0].metadata?.name === createJobName,
    "the packaged admission-create Job changed",
  );
  check(
    patchJob.length === 1
      && patchJob[0].kind === "Job"
      && patchJob[0].metadata?.name === patchJobName,
    "the packaged admission-patch Job changed",
  );
  for (const job of [...createJob, ...patchJob]) {
    check(
      job.spec?.template?.spec?.containers?.[0]?.image === pinnedImage,
      `${job.metadata.name} is not pinned to the recorded multi-platform digest`,
    );
  }

  for (const path of [readmePath, preparePath, finishPath, lifecycleActionsPath]) {
    check(existsSync(path), `${relativeRepo(path)} is missing`);
  }
  check(must("bash", ["-n", preparePath]).stdout === "", "prepare.sh failed bash syntax validation");
  check(must("bash", ["-n", finishPath]).stdout === "", "finish.sh failed bash syntax validation");
  if (minimalCandidate) {
    check(readFileSync(finishPath, "utf8").includes('if [[ "$base" != "minimal" ]]; then'), "minimal lifecycle finish must refuse other bases");
  } else if (hasExistingSecretBase) {
    const finishScript = readFileSync(finishPath, "utf8");
    check(
      finishScript.includes('&& "$base" != "existing-secret"'),
      `the ${version} lifecycle finish route must accept the existing-secret base`,
    );
  }
  const actions = readYaml(lifecycleActionsPath);
  check(
    actions.kind === "PackagedLifecycleActions"
      && actions.spec?.chart === chart
      && actions.spec?.version === version,
    "the packaged lifecycle action contract source changed",
  );
  const bases = actions.spec?.bases ?? [];
  check(
    sameSet(bases.map((base) => base.name), [...lifecycleBaseNames, ...crdOnlyBaseNames]),
    "the packaged lifecycle action bases changed",
  );
  for (const base of bases) {
    const actionRows = base.actions ?? [];
    if (crdOnlyBaseNames.includes(base.name)) {
      check(
        actionRows.length === 1
          && actionRows[0].phase === "pre-apply"
          && actionRows[0].automatic === false
          && Boolean(actionRows[0].source)
          && !actionRows[0].script,
        `${base.name} must record the CRD action only`,
      );
      continue;
    }
    check(actionRows.length === 3, `${base.name} must record three ordered actions`);
    check(
      actionRows[0].phase === "pre-apply"
        && actionRows[1].phase === "pre-apply"
        && actionRows[2].phase === "post-apply",
      `${base.name} lifecycle action order changed`,
    );
    check(
      actionRows.every((action) => action.automatic === false),
      `${base.name} packaged actions must remain explicit until product execution is proved`,
    );
  }
}

function isHook(doc) {
  return Boolean(doc.metadata?.annotations?.["helm.sh/hook"]);
}

function writeDocuments(path, docs) {
  writeFileSync(path, `${docs.map((doc) => toYaml(doc)).join("\n---\n")}\n`);
}

function objectIdentity(doc) {
  return [
    doc.apiVersion ?? "",
    doc.kind ?? "",
    doc.metadata?.namespace ?? "",
    doc.metadata?.name ?? "",
  ].join("|");
}

function sameSet(left, right) {
  return left.length === right.length
    && left.every((item) => right.includes(item));
}

function must(file, args, options = {}) {
  const result = spawnSync(file, args, {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: options.timeout ?? 180_000,
    maxBuffer: options.maxBuffer ?? 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  check(
    result.status === 0,
    `${file} ${args.join(" ")} failed: ${String(result.stderr || result.stdout).replace(/\s+/g, " ").trim().slice(0, 500)}`,
  );
  return {
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}
