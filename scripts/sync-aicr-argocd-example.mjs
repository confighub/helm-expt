#!/usr/bin/env node

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";

import {
  check,
  parseDocs,
  readYaml,
  repoRoot,
  toYaml,
  writeYaml,
} from "./lib/proof-common.mjs";
import { placeholderLandings, requiredInputFindings } from "./lib/aicr-required-inputs.mjs";
import { resolveSourceCatalogImports } from "./lib/source-catalog-import.mjs";
import { observeApprovalAttestations } from "./lib/revision-approval-observation.mjs";

const mode = process.argv[2] ?? "--verify";
const allowedModes = new Set([
  "--verify",
  "--publish",
  "--public-verify",
  "--hub-sync",
  "--hub-record",
  "--hub-verify",
  "--hub-policy-check",
  "--hub-current-policy-check",
  "--hub-current-policy-verify",
  "--hub-current-policy-self-test",
  "--hub-current-promotion-sync",
  "--hub-current-promotion-verify",
  "--hub-current-promotion-self-test",
  "--hub-promotion-sync",
  "--hub-promotion-verify",
]);
if (!allowedModes.has(mode)) {
  console.error(`Usage:
  node scripts/sync-aicr-argocd-example.mjs --verify
  node scripts/sync-aicr-argocd-example.mjs --publish
  node scripts/sync-aicr-argocd-example.mjs --publish --dry-run
  node scripts/sync-aicr-argocd-example.mjs --public-verify
  node scripts/sync-aicr-argocd-example.mjs --hub-sync
  node scripts/sync-aicr-argocd-example.mjs --hub-record
  node scripts/sync-aicr-argocd-example.mjs --hub-verify
  node scripts/sync-aicr-argocd-example.mjs --hub-policy-check
  node scripts/sync-aicr-argocd-example.mjs --hub-current-policy-check
  node scripts/sync-aicr-argocd-example.mjs --hub-current-policy-verify
  node scripts/sync-aicr-argocd-example.mjs --hub-current-policy-self-test
  node scripts/sync-aicr-argocd-example.mjs --hub-current-promotion-sync
  node scripts/sync-aicr-argocd-example.mjs --hub-current-promotion-verify
  node scripts/sync-aicr-argocd-example.mjs --hub-current-promotion-self-test
  node scripts/sync-aicr-argocd-example.mjs --hub-promotion-sync
  node scripts/sync-aicr-argocd-example.mjs --hub-promotion-verify`);
  process.exit(1);
}
// A dry run does every step of a publish that needs no registry credential.
// It pushes nothing and writes nothing in the repository.
const dryRun = process.argv.slice(3).includes("--dry-run");
check(!dryRun || mode === "--publish", "--dry-run is only defined for --publish");

const version = process.env.AICR_ARGOCD_VERSION?.trim() || "0.14.0";
check(
  ["0.14.0", "0.19.0", "0.20.0", "1.0.0"].includes(version),
  `unsupported AICR Argo CD example version ${version}`,
);
const modernEntry = version !== "0.14.0";
const v020Entry = version === "0.20.0";
// v0.20.0 and v1.0.0 are retained in one shape. Their generation receipts
// name the public targets, and the version-aware artifact and provenance
// verifiers check them.
const receiptTargetsEntry = v020Entry || version === "1.0.0";
// The earlier versions were uploaded when ConfigHub kept all 17 Applications
// in one Unit, beside a README Unit, an apply policy and a promotion. v1.0.0
// was uploaded on 2026-10-12 as a base only, with a cub that stores one Unit
// for each object. It has a receipt of its own shape and two modes that read
// ConfigHub. The other ConfigHub checks and modes do not apply to it.
const configHubEntry = version !== "1.0.0";
const perUnitHubModes = ["--hub-record", "--hub-verify"];
check(
  configHubEntry || !mode.startsWith("--hub-") || perUnitHubModes.includes(mode),
  `AICR v${version} is stored in ConfigHub as a base only, so ${mode} is not defined for it`,
);
// The earlier versions keep the wording their logs already carry.
const checkedLabel = configHubEntry ? "AICR" : `AICR v${version}`;
const versionSlug = `v${version.replaceAll(".", "-")}`;
const exampleName = modernEntry
  ? `eks-h100-training-kubeflow-${versionSlug}`
  : "eks-h100-training-kubeflow";
const componentSlug = "aicr-eks-h100-training-kubeflow";
const baseVariantSlug = `${versionSlug}-argocd`;
const root = join(repoRoot, "examples", "aicr", exampleName);
const sourceReceiptPath = join(
  root,
  modernEntry ? "generation-receipt.yaml" : "argocd-oci-receipt.yaml",
);
const ociReceiptPath = join(root, "argocd-oci-receipt.yaml");
const publicReceiptPath = join(root, "public-oci-receipt.yaml");
const publicationSummaryPath = join(root, "public-oci-summary.md");
const uploadReceiptPath = join(root, "confighub-upload-receipt.yaml");
const policyReceiptPath = join(root, "apply-policy-receipt.yaml");
const currentPolicyReceiptPath = process.env.AICR_CURRENT_POLICY_RECEIPT_PATH
  || join(root, "current-approval-receipt.yaml");
const promotionReceiptPath = join(root, "promotion-readiness-receipt.yaml");
const currentPromotionReceiptPath = process.env.AICR_CURRENT_PROMOTION_RECEIPT_PATH
  || join(root, "current-promotion-approval-receipt.yaml");
// Source-only tests install an argv-level runner. Production always uses cub.
let commandRunner = null;
let persistentDocsReader = null;
let currentPersistentExpectedDocs = null;
const releaseReceiptPath = join(root, "confighub-release-oci-receipt.yaml");
const renderedRoot = join(root, "argocd-rendered");
const sourceLayoutRoot = join(root, "oci-layouts", "argocd-source");
const configLayoutRoot = join(root, "oci-layouts", "argocd-config");
const readmeUnitPath = join(
  repoRoot,
  "data",
  "helm-catalog-readmes",
  "units",
  `${componentSlug}-${versionSlug}-argocd`,
  "readme.yaml",
);
const policyPath = join(repoRoot, "config-catalog", "policies", "catalog-standard.yaml");
const sourceCatalogImport = v020Entry
  ? resolveSourceCatalogImports().find(
      (item) => item.baseVariantRecord === `${componentSlug}-${versionSlug}-argocd`,
    )
  : null;
if (v020Entry) {
  check(sourceCatalogImport, "AICR v0.20.0 source-catalog import is missing");
}

const sourceReceipt = readYaml(sourceReceiptPath);
const registryBase =
  "oci://europe-west1-docker.pkg.dev/nth-fort-499605-q5/helm-expt";
const recordedTransport = sourceReceipt.spec?.processing?.transport ?? {};
const publicSourceRef = receiptTargetsEntry
  ? recordedTransport.sourcePackage?.publicTarget
  : `${registryBase}/${componentSlug}-argocd:${version}`;
const publicConfigRef = receiptTargetsEntry
  ? recordedTransport.literalConfiguration?.publicTarget
  : `${registryBase}/${componentSlug}-argocd-config:${version}`;
check(publicSourceRef?.startsWith(`${registryBase}/`), "AICR source public reference is missing or outside the retained registry");
check(publicConfigRef?.startsWith(`${registryBase}/`), "AICR configuration public reference is missing or outside the retained registry");
const sourceArtifact = modernEntry
  ? {
      role: "source-package",
      format: "helm-chart-oci",
      ociLayout: relative(repoRoot, sourceLayoutRoot).replaceAll("\\", "/"),
      portableDigest: sourceReceipt.spec.processing.transport.sourcePackage.digest,
      publicTarget: publicSourceRef,
    }
  : sourceReceipt.spec.artifacts.sourcePackage;
const configArtifact = modernEntry
  ? {
      role: "literal-configuration",
      format: "individual-yaml-layers",
      ociLayout: relative(repoRoot, configLayoutRoot).replaceAll("\\", "/"),
      digest: sourceReceipt.spec.processing.transport.literalConfiguration.digest,
      objectCount: sourceReceipt.spec.processing.transport.literalConfiguration.objectCount,
      publicTarget: publicConfigRef,
    }
  : sourceReceipt.spec.artifacts.literalConfiguration;
if (!modernEntry) {
  check(sourceArtifact.publicTarget === publicSourceRef, "AICR source public reference changed");
  check(configArtifact.publicTarget === publicConfigRef, "AICR configuration public reference changed");
}
const configRef = process.env.AICR_CONFIG_OCI_REF || publicConfigRef;
const expectedOrg = "helm-catalog";
const spaceSlug = `${componentSlug}-${versionSlug}-argocd`;
const developmentSpaceSlug = `${spaceSlug}-development`;
const stagingSpaceSlug = `${spaceSlug}-staging`;
const productionSpaceSlug = `${spaceSlug}-production`;
const unitSlug = componentSlug;
const readmeSlug = "readme";
const approvalRequiredFilterRef = "platform/helm-catalog-prod-gates";
const approvalGate = "platform/require-approval/vet-approvedby";
const releaseTargetRef = "platform/catalog-release-oci";
const currentApprovalModel = "server-attested-changeworkflow-changeorder-v1";
const currentApprovalStage = "publication";
const currentPromotionModel = "server-attested-changeworkflow-changeorder-promotion-v1";
const cubContext = process.env.CUB_CONTEXT ?? "";
const oldGrafanaValue = "  adminPassword: admin";
const newGrafanaValue = [
  "  admin:",
  "    existingSecret: aicr-grafana-admin",
  "    userKey: admin-user",
  "    passwordKey: admin-password",
].join("\n");
const promotionDescription =
  "Promote the reviewed AICR Grafana Secret change to staging";
const productionPromotionDescription =
  "Promote the reviewed AICR Grafana Secret change to production";
const changeOrderSlug = "grafana-existing-secret";
const variantReadmeUnitPath = (space) => join(
  repoRoot,
  "data",
  "helm-catalog-readmes",
  "units",
  space,
  "readme.yaml",
);

runLocalVerification();

if (mode === "--publish") {
  publishArtifacts();
  process.exit(0);
}
if (mode === "--public-verify") {
  verifyPublicReceipt({ fetch: true });
  console.log(`verified public ${checkedLabel} source and configuration OCI artifacts by anonymous pull`);
  process.exit(0);
}
if (mode === "--hub-record" && !configHubEntry) {
  assertOrg();
  const receipt = collectPerUnitUploadReceipt();
  writeYaml(uploadReceiptPath, receipt);
  verifyPerUnitUploadReceipt(receipt);
  updateGenerationStatus({ configHubUpload: "pass" });
  console.log(`recorded the AICR v${version} base in ConfigHub (${spaceSlug}, ${receipt.spec.units.length} Units)`);
  process.exit(0);
}
if (mode === "--hub-verify" && !configHubEntry) {
  assertOrg();
  const receipt = readYaml(uploadReceiptPath);
  verifyPerUnitUploadReceipt(receipt);
  verifyPerUnitStoredState(receipt);
  console.log(`verified the AICR v${version} base in ConfigHub against its receipt (${spaceSlug}, ${receipt.spec.units.length} Units)`);
  process.exit(0);
}
if (mode === "--verify" && !configHubEntry) {
  const published = existsSync(publicReceiptPath);
  if (published) verifyPublicReceipt({ fetch: false });
  const stored = existsSync(uploadReceiptPath);
  if (stored) verifyPerUnitUploadReceipt(readYaml(uploadReceiptPath));
  console.log(
    published
      ? `verified the retained AICR v${version} source, configuration, provenance, and publication records${stored ? ", and its ConfigHub base receipt" : ""}`
      : `verified the retained AICR v${version} source, configuration, and provenance records. Publication has not run.`,
  );
  process.exit(0);
}
if (mode === "--verify" && v020Entry) {
  if (existsSync(publicReceiptPath)) verifyPublicReceipt({ fetch: false });
  if (existsSync(uploadReceiptPath)) {
    const uploadReceipt = verifyCommittedUploadReceipt();
    if (existsSync(policyReceiptPath)) {
      verifyApplyPolicyReceipt(readYaml(policyReceiptPath), uploadReceipt);
    }
    if (existsSync(currentPolicyReceiptPath)) {
      verifyCurrentApprovalReceipt(readYaml(currentPolicyReceiptPath), uploadReceipt);
    }
    if (existsSync(promotionReceiptPath)) {
      verifyPersistentPromotionReceipt(readYaml(promotionReceiptPath), uploadReceipt);
    }
  }
  console.log("verified the retained AICR v0.20.0 source, configuration, provenance, publication, and ConfigHub records");
  process.exit(0);
}
if (mode === "--hub-sync") {
  assertOrg();
  if (configRef === publicConfigRef) verifyPublicReceipt({ fetch: true });
  syncBaseVariant();
  syncPolicy();
  upsertReadme();
  const receipt = collectLiveReceipt(configRef);
  writeYaml(uploadReceiptPath, receipt);
  verifyUploadReceipt(receipt);
  verifyLiveAgainstReceipt(receipt);
  updateGenerationStatus({ configHubUpload: "pass" });
  console.log(
    `synchronized live AICR base variant (${spaceSlug}/${unitSlug}, ${receipt.spec.unit.uploadedObjectCount} Argo CD Applications)`,
  );
  process.exit(0);
}
if (mode === "--hub-record") {
  assertOrg();
  const liveSpace = cubJson(["space", "get", spaceSlug, "-o", "json"]).Space;
  const receipt = collectLiveReceipt(externalSourceRecords(liveSpace)[0].ref);
  writeYaml(uploadReceiptPath, receipt);
  verifyUploadReceipt(receipt);
  verifyLiveAgainstReceipt(receipt);
  updateGenerationStatus({ configHubUpload: "pass" });
  console.log(`recorded live AICR base variant receipt for ${spaceSlug}`);
  process.exit(0);
}
if (mode === "--hub-verify") {
  assertOrg();
  const receipt = verifyCommittedUploadReceipt();
  verifyLiveAgainstReceipt(receipt);
  verifyApplyPolicyReceipt(readYaml(policyReceiptPath), receipt);
  console.log(
    `verified live AICR base variant (${spaceSlug}/${unitSlug}, ${receipt.spec.unit.uploadedObjectCount} Argo CD Applications)`,
  );
  process.exit(0);
}
if (mode === "--hub-current-policy-check" || mode === "--hub-policy-check") {
  check(modernEntry, "the current native approval proof requires a release-capable AICR entry");
  assertOrg();
  const versions = assertCurrentApprovalVersion();
  const uploadReceipt = readCurrentBaseReceipt();
  const live = inspectLive();
  verifyCurrentBaseLiveIdentity(live, uploadReceipt);
  const receipt = runLiveCurrentApprovalCheck(uploadReceipt, live, versions);
  writeYaml(currentPolicyReceiptPath, receipt);
  verifyCurrentApprovalReceipt(receipt, uploadReceipt);
  console.log(`recorded the current ChangeWorkflow approval proof for ${spaceSlug}`);
  process.exit(0);
}
if (mode === "--hub-current-policy-verify") {
  check(modernEntry, "the current native approval proof requires a release-capable AICR entry");
  assertOrg();
  assertCurrentApprovalVersion();
  const uploadReceipt = readCurrentBaseReceipt();
  const receipt = readYaml(currentPolicyReceiptPath);
  verifyCurrentApprovalReceipt(receipt, uploadReceipt);
  verifyLiveCurrentApproval(receipt, uploadReceipt);
  console.log(`verified the current ChangeWorkflow approval proof for ${spaceSlug}`);
  process.exit(0);
}
if (mode === "--hub-current-policy-self-test") {
  selfTestCurrentApprovalBoundaries();
  console.log("AICR current ChangeWorkflow approval self-test passed");
  process.exit(0);
}
if (mode === "--hub-current-promotion-sync" || mode === "--hub-promotion-sync") {
  check(v020Entry, "the current persistent approval proof is defined for AICR v0.20.0");
  check(
    process.env.HELM_EXPT_ALLOW_AICR_PROMOTION === "1",
    "set HELM_EXPT_ALLOW_AICR_PROMOTION=1 to record the current AICR persistent approval proof",
  );
  assertOrg();
  const versions = assertCurrentApprovalVersion();
  const uploadReceipt = readCurrentBaseReceipt();
  const receipt = syncCurrentV020PersistentPromotion(uploadReceipt, versions);
  writeYaml(currentPromotionReceiptPath, receipt);
  verifyCurrentV020PromotionReceipt(receipt, uploadReceipt);
  console.log("recorded the current native AICR development, staging, and production approval proof");
  process.exit(0);
}
if (mode === "--hub-current-promotion-verify") {
  check(v020Entry, "the current persistent approval proof is defined for AICR v0.20.0");
  assertOrg();
  assertCurrentApprovalVersion();
  const uploadReceipt = readCurrentBaseReceipt();
  const receipt = readYaml(currentPromotionReceiptPath);
  verifyCurrentV020PromotionReceipt(receipt, uploadReceipt);
  verifyCurrentV020PromotionLive(receipt, uploadReceipt);
  console.log("verified the current native AICR development, staging, and production approval proof");
  process.exit(0);
}
if (mode === "--hub-current-promotion-self-test") {
  selfTestCurrentPromotionBoundaries();
  console.log("AICR current persistent promotion self-test passed");
  process.exit(0);
}
if (mode === "--hub-promotion-verify") {
  const uploadReceipt = verifyCommittedUploadReceipt();
  const receipt = readYaml(promotionReceiptPath);
  verifyPersistentPromotionReceipt(receipt, uploadReceipt);
  console.log(
    v020Entry
      ? "verified the historical persistent AICR development, staging, and production receipt"
      : "verified the historical persistent AICR development and staging receipt",
  );
  process.exit(0);
}

const committedUploadReceipt = verifyCommittedUploadReceipt();
check(
  existsSync(policyReceiptPath),
  "AICR apply-policy receipt is missing; run the Hub policy check",
);
verifyApplyPolicyReceipt(readYaml(policyReceiptPath), committedUploadReceipt);
console.log("verified AICR ConfigHub upload and apply-policy receipts");

function runLocalVerification() {
  const verifier = receiptTargetsEntry
    ? "verify-aicr-v020-artifacts.mjs"
    : modernEntry
      ? "verify-aicr-v019-artifacts.mjs"
      : "verify-aicr-argocd-example.mjs";
  execFileSync(
    process.execPath,
    [join(repoRoot, "scripts", verifier)],
    {
      cwd: repoRoot,
      stdio: "inherit",
      env: {
        ...process.env,
        ...(receiptTargetsEntry ? { AICR_ARTIFACTS_VERSION: version } : {}),
        AICR_SKIP_UPLOAD_RECEIPT: mode === "--hub-record" ? "1" : "0",
        AICR_SKIP_POLICY_RECEIPT: [
          "--hub-sync",
          "--hub-record",
          "--hub-policy-check",
        ].includes(mode) ? "1" : "0",
        AICR_SKIP_PROMOTION_RECEIPT:
          [
            "--hub-sync",
            "--hub-record",
            "--hub-policy-check",
            "--hub-promotion-sync",
          ].includes(mode) ? "1" : "0",
      },
    },
  );
  if (modernEntry) {
    execFileSync(
      process.execPath,
      [
        join(
          repoRoot,
          "scripts",
          receiptTargetsEntry ? "run-aicr-v020-provenance.mjs" : "run-aicr-v019-provenance.mjs",
        ),
        "--verify",
      ],
      {
        cwd: repoRoot,
        stdio: "inherit",
        env: {
          ...process.env,
          ...(receiptTargetsEntry ? { AICR_PROVENANCE_VERSION: version } : {}),
        },
      },
    );
  }
  if (configHubEntry) {
    check(existsSync(readmeUnitPath), "generated AICR README Unit is missing; run npm run helm-catalog-readmes");
  }
}

// A version that newly requires a generation input may be published only when
// that input's value is confirmed or is a recorded placeholder. The artifact
// verifier applies the rule once a public receipt exists, which is after the
// push. This applies the same rule before anything leaves the machine.
function assertRequiredInputsAllowPublication() {
  const inputs = sourceReceipt.spec?.sourceAndIntent?.newRequiredInputs ?? [];
  if (inputs.length === 0) return;
  const applications = listFiles(join(renderedRoot, "templates"))
    .filter((path) => path.endsWith(".yaml"))
    .flatMap((path) => parseDocs(readFileSync(path, "utf8")));
  for (const input of inputs) {
    const landings = placeholderLandings(applications, input.value);
    for (const finding of requiredInputFindings(input, { published: true, landings })) {
      check(false, finding);
    }
  }
}

// Copy each retained layout into a scratch layout with the command the push
// uses, then hold the copy to the recorded digest and blob inventory. This is
// the pull-side check of a real publish, run without a registry.
function rehearsePublication() {
  const planned = [
    ["source package", publicSourceRef, sourceArtifact.portableDigest, sourceLayoutRoot],
    ["literal configuration", publicConfigRef, configArtifact.digest, configLayoutRoot],
  ];
  const tempRoot = mkdtempSync(join(tmpdir(), "helm-expt-aicr-publish-dry-run-"));
  try {
    for (const [label, , digest, layoutRoot] of planned) {
      check(layoutDigest(layoutRoot) === digest, `${label} layout digest differs from the recorded digest`);
      const copied = join(tempRoot, basename(layoutRoot));
      run("oras", [
        "cp",
        "--from-oci-layout",
        "--to-oci-layout",
        `${layoutRoot}:${version}`,
        `${copied}:${version}`,
      ]);
      check(layoutDigest(copied) === digest, `${label} copies to a different digest than the recorded one`);
      compareLayoutBlobs(layoutRoot, copied);
    }
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
  const written = [
    publicReceiptPath,
    publicationSummaryPath,
    ...(modernEntry
      ? [
          join(root, "local-argocd-source-oci-manifest.json"),
          join(root, "local-argocd-config-oci-manifest.json"),
          ociReceiptPath,
          sourceReceiptPath,
          join(root, "digest-index"),
        ]
      : [sourceReceiptPath]),
  ].map((path) => relative(repoRoot, path).replaceAll("\\", "/"));
  console.log(`dry run for AICR v${version}. Nothing was pushed and no file was written.`);
  for (const [label, reference, digest] of planned) {
    console.log(`would push the ${label} to ${reference}`);
    console.log(`  digest ${digest}`);
  }
  console.log("a real publish would then pull both references without credentials and write these paths.");
  for (const path of written) console.log(`  ${path}`);
}

function publishArtifacts() {
  assertRequiredInputsAllowPublication();
  if (dryRun) {
    rehearsePublication();
    return;
  }
  copyLayout(sourceLayoutRoot, publicSourceRef);
  copyLayout(configLayoutRoot, publicConfigRef);
  const source = verifyPublicArtifact({
    reference: publicSourceRef,
    expectedDigest: sourceArtifact.portableDigest,
    expectedLayout: sourceLayoutRoot,
  });
  const configuration = verifyPublicArtifact({
    reference: publicConfigRef,
    expectedDigest: configArtifact.digest,
    expectedLayout: configLayoutRoot,
  });
  const receipt = {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "PublicOciReceipt",
    metadata: {
      name: `${componentSlug}-${versionSlug}`,
    },
    spec: {
      verifiedAt: new Date().toISOString(),
      registry: "Google Artifact Registry",
      project: "nth-fort-499605-q5",
      location: "europe-west1",
      repository: "helm-expt",
      artifacts: {
        sourcePackage: source,
        literalConfiguration: configuration,
      },
    },
    status: {
      result: "pass",
      authenticatedPush: "pass",
      anonymousPull: "pass",
      claim: "The exact AICR source package and 17-file literal configuration artifact are publicly pullable at their recorded digests.",
      limits: [
        "Public pullability does not prove ConfigHub upload, Argo CD reconciliation, or GPU workload health.",
      ],
    },
  };
  writeYaml(publicReceiptPath, receipt);
  writePublicationSummary(receipt);
  if (modernEntry) {
    materializeLayoutManifest(
      sourceLayoutRoot,
      join(root, "local-argocd-source-oci-manifest.json"),
    );
    materializeLayoutManifest(
      configLayoutRoot,
      join(root, "local-argocd-config-oci-manifest.json"),
    );
    writeYaml(ociReceiptPath, modernOciReceipt());
    const updatedGenerationReceipt = structuredClone(sourceReceipt);
    updatedGenerationReceipt.spec.processing.transport.publicStatus = "pass";
    updatedGenerationReceipt.status.published = true;
    updatedGenerationReceipt.status.publicOciPublication = "pass";
    writeYaml(sourceReceiptPath, updatedGenerationReceipt);
    rmSync(join(root, "index-config.yaml"), { force: true });
    execFileSync(
      process.execPath,
      [
        join(repoRoot, "scripts", "generate-aicr-digest-index.mjs"),
        "--generate",
        "--example",
        exampleName,
      ],
      { cwd: repoRoot, stdio: "inherit" },
    );
  } else {
    const updatedSourceReceipt = structuredClone(sourceReceipt);
    updatedSourceReceipt.status.publicSourcePush = "pass";
    updatedSourceReceipt.status.publicSourcePull = "pass";
    updatedSourceReceipt.status.publicRenderedPush = "pass";
    updatedSourceReceipt.status.publicRenderedPull = "pass";
    updatedSourceReceipt.status.claim = `AICR v${version} generated a portable Argo CD Helm chart and 17 exact Argo CD Application objects. Both OCI artifacts are publicly pullable at their recorded digests. ConfigHub imported the 17 Applications as one base variant. Argo CD reconciliation and GPU-cluster health have not run.`;
    writeYaml(sourceReceiptPath, updatedSourceReceipt);
  }
  runLocalVerification();
  console.log(`published and anonymously verified both ${checkedLabel} OCI artifacts`);
}

function updateGenerationStatus(changes) {
  if (!modernEntry) return;
  const receipt = readYaml(sourceReceiptPath);
  receipt.status = { ...receipt.status, ...changes };
  writeYaml(sourceReceiptPath, receipt);
}

function modernOciReceipt() {
  // The retained v1.0.0 receipt also points at its source-catalog record and
  // its Flux bundle. A publish keeps the pointers a receipt already carries.
  const retained = existsSync(ociReceiptPath) ? readYaml(ociReceiptPath) : {};
  const sourceCatalog = retained.spec?.source?.sourceCatalog;
  const fluxBundle = retained.spec?.outputs?.fluxBundle;
  return {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "OciArtifactReceipt",
    metadata: { name: `${componentSlug}-${versionSlug}-argocd` },
    spec: {
      source: {
        name: sourceReceipt.spec.source.name,
        version: sourceReceipt.spec.source.version,
        commit: sourceReceipt.spec.source.commit,
        generationReceipt: relative(repoRoot, sourceReceiptPath).replaceAll("\\", "/"),
        ...(sourceCatalog ? { sourceCatalog } : {}),
        recipe: relative(repoRoot, join(root, "recipe.yaml")).replaceAll("\\", "/"),
      },
      deployer: "argocd-helm",
      artifacts: {
        sourcePackage: {
          ...sourceArtifact,
          localReference: `oci-layout://${relative(repoRoot, sourceLayoutRoot).replaceAll("\\", "/")}@${sourceArtifact.portableDigest}`,
        },
        literalConfiguration: {
          ...configArtifact,
          localReference: `oci-layout://${relative(repoRoot, configLayoutRoot).replaceAll("\\", "/")}@${configArtifact.digest}`,
        },
      },
      outputs: {
        sourceBundle: relative(repoRoot, join(root, "argocd-helm-bundle")).replaceAll("\\", "/"),
        ...(fluxBundle ? { fluxBundle } : {}),
        renderedApplications: relative(repoRoot, renderedRoot).replaceAll("\\", "/"),
        sourceManifest: relative(repoRoot, join(root, "local-argocd-source-oci-manifest.json")).replaceAll("\\", "/"),
        renderedManifest: relative(repoRoot, join(root, "local-argocd-config-oci-manifest.json")).replaceAll("\\", "/"),
      },
    },
    status: {
      result: "pass",
      publicSourcePush: "pass",
      publicSourcePull: "pass",
      publicRenderedPush: "pass",
      publicRenderedPull: "pass",
      liveArgoReconciliation: "not-run",
      liveGpuReconciliation: "not-run",
      claim: `The AICR v${version} source chart and its 17 exact Argo CD Applications are publicly pullable at their recorded digests.`,
    },
  };
}

function materializeLayoutManifest(layoutRoot, outputPath) {
  const index = JSON.parse(readFileSync(join(layoutRoot, "index.json"), "utf8"));
  check(index.manifests?.length === 1, `${layoutRoot} must contain one manifest`);
  const digest = index.manifests[0].digest;
  check(/^sha256:[0-9a-f]{64}$/.test(digest), `${layoutRoot} manifest digest changed`);
  const bytes = readFileSync(join(layoutRoot, "blobs", "sha256", digest.slice(7)));
  check(`sha256:${hash(bytes)}` === digest, `${layoutRoot} manifest blob digest changed`);
  writeFileSync(outputPath, bytes);
}

function copyLayout(layoutRoot, target) {
  run("oras", [
    "cp",
    "--from-oci-layout",
    `${layoutRoot}:${version}`,
    stripOci(target),
  ], { inherit: true });
}

function verifyPublicReceipt({ fetch }) {
  check(existsSync(publicReceiptPath), "public AICR OCI receipt is missing; run the publish command after Google authentication");
  const receipt = readYaml(publicReceiptPath);
  check(receipt.kind === "PublicOciReceipt", "AICR public OCI receipt kind changed");
  check(receipt.status?.result === "pass", "AICR public OCI receipt is not pass");
  check(receipt.status?.anonymousPull === "pass", "AICR public OCI receipt must record anonymous pull");
  check(existsSync(publicationSummaryPath), "public AICR OCI summary is missing; run the publish command");
  const expected = [
    ["sourcePackage", publicSourceRef, sourceArtifact.portableDigest, sourceLayoutRoot],
    ["literalConfiguration", publicConfigRef, configArtifact.digest, configLayoutRoot],
  ];
  for (const [name, reference, digest, layout] of expected) {
    const artifact = receipt.spec?.artifacts?.[name];
    check(artifact?.reference === reference, `${name} public reference changed`);
    check(artifact?.digest === digest, `${name} public digest changed`);
    check(artifact?.anonymousPull === "pass", `${name} anonymous pull is not pass`);
    if (fetch) {
      verifyPublicArtifact({
        reference,
        expectedDigest: digest,
        expectedLayout: layout,
      });
    }
  }
  return receipt;
}

function writePublicationSummary(receipt) {
  const source = receipt.spec.artifacts.sourcePackage;
  const configuration = receipt.spec.artifacts.literalConfiguration;
  writeFileSync(
    publicationSummaryPath,
    `# AICR v${version} public OCI publication\n\n`
      + `The provider-curated source variant and its 17 exact Argo CD Application objects are public OCI artifacts. Both were pulled without registry credentials and matched the retained local bytes.\n\n`
      + `| Artifact | Reference | Digest | Anonymous pull |\n`
      + `|---|---|---|---|\n`
      + `| Source package | \`${source.reference}\` | \`${source.digest}\` | pass |\n`
      + `| Literal configuration | \`${configuration.reference}\` | \`${configuration.digest}\` | pass |\n\n`
      + `Publication proves availability and byte identity. It does not prove ConfigHub upload, Argo CD delivery, EKS execution, or H100 runtime behavior.\n`,
  );
}

function verifyPublicArtifact({ reference, expectedDigest, expectedLayout }) {
  const tempRoot = mkdtempSync(join(tmpdir(), "helm-expt-aicr-public-"));
  try {
    const registryConfig = join(tempRoot, "config.json");
    const pulledLayout = join(tempRoot, "layout");
    writeFileSync(registryConfig, '{"auths":{}}\n');
    run("oras", [
      "cp",
      "--from-registry-config",
      registryConfig,
      "--to-oci-layout",
      stripOci(reference),
      `${pulledLayout}:${version}`,
    ]);
    const pulledDigest = layoutDigest(pulledLayout);
    check(pulledDigest === expectedDigest, `anonymous pull digest differs for ${reference}`);
    compareLayoutBlobs(expectedLayout, pulledLayout);
    return {
      reference,
      digest: expectedDigest,
      authenticatedPush: "pass",
      anonymousPull: "pass",
    };
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

function compareLayoutBlobs(expectedRoot, actualRoot) {
  const expected = blobInventory(expectedRoot);
  const actual = blobInventory(actualRoot);
  check(
    JSON.stringify(actual) === JSON.stringify(expected),
    `public OCI blob inventory differs for ${relative(repoRoot, expectedRoot)}`,
  );
}

function blobInventory(layoutRoot) {
  const blobRoot = join(layoutRoot, "blobs", "sha256");
  return readdirSync(blobRoot)
    .sort()
    .map((name) => {
      const bytes = readFileSync(join(blobRoot, name));
      return {
        name,
        size: bytes.length,
        sha256: hash(bytes),
      };
    });
}

function layoutDigest(layoutRoot) {
  const index = JSON.parse(readFileSync(join(layoutRoot, "index.json"), "utf8"));
  check(index.manifests?.length === 1, `${layoutRoot} must contain one tagged manifest`);
  return index.manifests[0].digest;
}

function syncBaseVariant() {
  throw new Error("This lane was written for the minimal Unit layout of cub variant upload --granularity, which cub v0.8.7 no longer has: the server now makes one Unit per resource. Re-observe on the current CLI the slug of the Unit that holds the stack and its uploaded object count.");
  const args = [
    "variant",
    "upload",
    "--component",
    componentSlug,
    "--variant",
    baseVariantSlug,
    "--space",
    spaceSlug,
    ...(modernEntry ? ["--target", releaseTargetRef] : []),
    "--space-label",
    "SourceType=aicr",
    "--space-label",
    "ResourceClass=system-configuration",
    "--layer",
    "Platform",
    "--owner",
    "Platform",
    "--change-desc",
    `Upload AICR v${version} Argo application bundle`,
    configRef,
  ];
  cub(args, { inherit: true });
  if (modernEntry) {
    cub([
      "unit",
      // cub-surface-ignore: cub v0.11.33 refuses this; update it on this lane's next live run (#2513)
      "set-target",
      "--space",
      spaceSlug,
      unitSlug,
      releaseTargetRef,
      "--wait",
      "--quiet",
    ]);
  }
}

function syncPolicy() {
  cub([
    "space",
    "update",
    spaceSlug,
    "--label",
    "ApplyPolicyProfile=catalog-standard",
    "--label",
    "SourceType=aicr",
    "--label",
    "ResourceClass=system-configuration",
    "--trigger-filter",
    approvalRequiredFilterRef,
    ...(modernEntry ? ["--release-target", releaseTargetRef] : []),
    "--where-trigger",
    "-",
    "--quiet",
  ]);
  cub(["space", "update", "--patch", spaceSlug, "--refresh-triggers", "--quiet"]);
}

function upsertReadme() {
  const existing = cubResult(["unit", "get", "--space", spaceSlug, readmeSlug, "-o", "json"], {
    allowFailure: true,
  });
  const args = existing.status === 0
    ? ["unit", "update", "--space", spaceSlug, readmeSlug, readmeUnitPath]
    : ["unit", "create", "--space", spaceSlug, readmeSlug, readmeUnitPath];
  cub([
    ...args,
    "--change-desc",
    "Explain the AICR package-to-base-variant example",
    "--label",
    "helm-expt.confighub.com/readme=true",
    "--label",
    `helm-expt.confighub.com/source-space=${spaceSlug}`,
  ]);
}

function collectLiveReceipt(sourceReference) {
  const live = inspectLive();
  const policy = readYaml(policyPath);
  const publicReceipt = existsSync(publicReceiptPath) ? verifyPublicReceipt({ fetch: false }) : null;
  const publicPassed = publicReceipt?.status?.result === "pass";
  const externalSource = live.externalSources.find(
    (item) => item.ref === sourceReference && item.digest === configArtifact.digest,
  );
  check(externalSource, "live AICR Space does not record the uploaded OCI source and digest");
  return {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "ConfigHubUploadReceipt",
    metadata: {
      name: spaceSlug,
    },
    spec: {
      organization: expectedOrg,
      verifiedAt: new Date().toISOString(),
      command: [
        "cub",
        "variant",
        "upload",
        "--component",
        componentSlug,
        "--variant",
        baseVariantSlug,
        "--space",
        spaceSlug,
        "--target",
        releaseTargetRef,
        sourceReference,
      ],
      source: {
        reference: sourceReference,
        digest: configArtifact.digest,
        renderedObjectCount: live.applicationCount,
        ...(sourceCatalogImport ? { sourceCatalog: sourceCatalogImport.handoff } : {}),
        sourcePackage: {
          reference: publicSourceRef,
          digest: sourceArtifact.portableDigest,
          publicStatus: publicPassed ? "pass" : "not-run",
        },
        literalConfiguration: {
          publicReference: publicConfigRef,
          digest: configArtifact.digest,
          publicStatus: publicPassed ? "pass" : "not-run",
        },
      },
      space: {
        slug: spaceSlug,
        id: live.space.SpaceID,
        labels: live.space.Labels,
        externalSource: {
          annotation: "confighub.com/external-source",
          reference: externalSource.ref,
          manifestDigest: externalSource.digest,
          granularity: externalSource.granularity,
        },
      },
      unit: {
        slug: unitSlug,
        id: live.unit.UnitID,
        dataHash: live.unit.DataHash,
        headRevision: live.unit.HeadRevisionNum,
        labels: live.unit.Labels,
        uploadedObjectCount: live.applicationCount,
        sourceObjectsMatched: true,
        syncWaves: live.syncWaves,
      },
      provenanceBinding: {
        method: "external-source-annotation-plus-exact-object-comparison",
        ociManifestDigest: externalSource.digest,
        configHubDataHash: live.unit.DataHash,
        objectIdentitiesMatched: true,
        note: "The OCI manifest digest and ConfigHub data hash identify different records; the exact-object comparison binds them.",
      },
      readme: {
        slug: readmeSlug,
        id: live.readme.UnitID,
        dataHash: live.readme.DataHash,
        headRevision: live.readme.HeadRevisionNum,
        source: relative(repoRoot, readmeUnitPath).replaceAll("\\", "/"),
      },
      targetRequirements: [
        "Argo CD installed",
        "argocd Namespace",
        "default Argo CD AppProject",
        "EKS cluster",
        "H100-capable nodes for the recorded training platform",
      ],
      policy: {
        profile: policy.metadata.name,
        filter: approvalRequiredFilterRef,
        filterId: live.space.TriggerFilterID,
        reason: "system-configuration",
        checks: policy.spec.approvalRequired.checks.map((item) => item.trigger),
      },
    },
    status: {
      result: "partial",
      ociPull: "pass",
      configHubBaseVariantUpload: "pass",
      objectIdentitiesMatched: "pass",
      approvalRequiredPolicyAssigned: "pass",
      publicSourcePushAndAnonymousPull: publicPassed ? "pass" : "not-run",
      publicConfigurationPushAndAnonymousPull: publicPassed ? "pass" : "not-run",
      apply: "not-run",
      liveArgoReconciliation: "not-run",
      liveGpuReconciliation: "not-run",
      claim: "ConfigHub imported the 17 exact Argo CD Applications generated from the AICR recipe as one base variant and attached the catalog policy.",
      limits: [
        sourceReference === publicConfigRef
          ? "The ConfigHub Space records the public Google Artifact Registry reference and resolved digest."
          : "The ConfigHub upload used a temporary local registry because Google Cloud reauthentication was not available during this run.",
        "The target requirements are recorded but were not applied in this run.",
        "No Argo CD reconciliation or GPU workload health result is claimed.",
      ],
    },
  };
}

function inspectLive() {
  const space = cubJson(["space", "get", spaceSlug, "-o", "json"]).Space;
  const unit = cubJson(["unit", "get", "--space", spaceSlug, unitSlug, "-o", "json"]).Unit;
  const readme = cubJson(["unit", "get", "--space", spaceSlug, readmeSlug, "-o", "json"]).Unit;
  const sourceDocs = sourceApplicationDocs();
  const liveDocs = parseDocs(storedUnitData(unit));
  check(canonicalDocs(liveDocs) === canonicalDocs(sourceDocs), "live AICR Unit differs from the rendered Application files");
  const readmeSource = parseDocs(readFileSync(readmeUnitPath, "utf8"));
  const liveReadme = parseDocs(storedUnitData(readme));
  check(canonicalDocs(liveReadme) === canonicalDocs(readmeSource), "live AICR README differs from its generated source");
  const waves = sourceDocs
    .filter((doc) => doc.metadata?.name !== "aicr-stack")
    .map((doc) => Number(doc.metadata?.annotations?.["argocd.argoproj.io/sync-wave"]))
    .sort((left, right) => left - right);
  check(
    JSON.stringify(waves) === JSON.stringify(expectedSyncWaves()),
    "AICR sync waves differ from the retained Applications",
  );
  check(sourceDocs.every((doc) => doc.kind === "Application"), "AICR upload contains a non-Application object");
  return {
    space,
    externalSources: externalSourceRecords(space),
    unit,
    readme,
    applicationCount: sourceDocs.length,
    syncWaves: waves,
  };
}

function externalSourceRecords(space) {
  const raw = space.Annotations?.["confighub.com/external-source"];
  check(raw, `${space.Slug} has no confighub.com/external-source annotation`);
  const records = JSON.parse(raw);
  check(
    Array.isArray(records)
      && records.length > 0
      && records.every((item) =>
        typeof item.ref === "string"
        && /^sha256:[0-9a-f]{64}$/.test(item.digest)
        && typeof item.granularity === "string"
      ),
    `${space.Slug} has an invalid confighub.com/external-source annotation`,
  );
  return records;
}

function sourceApplicationDocs() {
  return listFiles(renderedRoot)
    .filter((path) => path.endsWith(".yaml"))
    .sort()
    .flatMap((path) => parseDocs(readFileSync(path, "utf8")));
}

function expectedSyncWaves() {
  return sourceApplicationDocs()
    .filter((doc) => doc.metadata?.name !== "aicr-stack")
    .map((doc) => Number(doc.metadata?.annotations?.["argocd.argoproj.io/sync-wave"]))
    .sort((left, right) => left - right);
}

function canonicalDocs(docs) {
  return JSON.stringify(
    docs
      .map((doc) => ({
        identity: [
          doc.apiVersion ?? "",
          doc.kind ?? "",
          doc.metadata?.namespace ?? "",
          doc.metadata?.name ?? "",
        ].join("|"),
        doc,
      }))
      .sort((left, right) => left.identity.localeCompare(right.identity)),
  );
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map(
      (key) => `${JSON.stringify(key)}:${stableJson(value[key])}`,
    ).join(",")}}`;
  }
  return JSON.stringify(value);
}

function verifyCommittedUploadReceipt() {
  check(existsSync(uploadReceiptPath), "AICR ConfigHub upload receipt is missing; run the Hub sync command");
  const receipt = readYaml(uploadReceiptPath);
  verifyUploadReceipt(receipt);
  return receipt;
}

function verifyUploadReceipt(receipt) {
  check(receipt.kind === "ConfigHubUploadReceipt", "AICR ConfigHub upload receipt kind changed");
  check(receipt.spec?.organization === expectedOrg, "AICR upload receipt organization changed");
  check(receipt.spec?.source?.digest === configArtifact.digest, "AICR upload source digest changed");
  check(receipt.spec?.source?.renderedObjectCount === 17, "AICR upload object count changed");
  if (sourceCatalogImport) {
    check(
      stableJson(receipt.spec?.source?.sourceCatalog)
        === stableJson(sourceCatalogImport.handoff),
      "AICR ConfigHub upload lost or changed its provider source-catalog binding",
    );
  }
  check(receipt.spec?.space?.slug === spaceSlug, "AICR upload Space changed");
  if (modernEntry) {
    check(
      receipt.spec?.space?.externalSource?.annotation === "confighub.com/external-source",
      "AICR Space source annotation changed",
    );
    check(receipt.spec?.space?.externalSource?.reference === receipt.spec.source.reference, "AICR Space source reference changed");
    check(receipt.spec?.space?.externalSource?.manifestDigest === configArtifact.digest, "AICR Space source digest changed");
    check(receipt.spec?.space?.externalSource?.granularity === "minimal", "AICR Space source granularity changed");
  } else {
    check(receipt.spec?.space?.externalSource === receipt.spec.source.reference, "AICR Space source reference changed");
    check(receipt.spec?.space?.externalSourceDigest === configArtifact.digest, "AICR Space source digest changed");
  }
  check(receipt.spec?.unit?.slug === unitSlug, "AICR upload Unit changed");
  check(/^[0-9a-f]{64}$/.test(receipt.spec?.unit?.dataHash), "AICR ConfigHub data hash changed shape");
  check(receipt.spec?.unit?.uploadedObjectCount === 17, "AICR uploaded Application count changed");
  check(receipt.spec?.unit?.sourceObjectsMatched === true, "AICR source-object comparison must pass");
  check(
    JSON.stringify(receipt.spec?.unit?.syncWaves) === JSON.stringify(expectedSyncWaves()),
    "AICR upload receipt sync waves changed",
  );
  check(receipt.spec?.policy?.profile === "catalog-standard", "AICR upload policy profile changed");
  check(receipt.spec?.space?.labels?.ResourceClass === "system-configuration", "AICR Space resource class changed");
  check(receipt.spec?.policy?.filter === approvalRequiredFilterRef, "AICR approval-required filter changed");
  check(receipt.spec?.policy?.reason === "system-configuration", "AICR approval reason changed");
  // A receipt is a dated record, and the policy has changed since some were
  // written. Each common check a receipt names must still be one the policy
  // names. Approval was a policy check until 2026-09-26, when it moved to
  // workflow attestations and left the policy's check list, so a receipt
  // verified before that day names the approval gate and a later one does not.
  const approvalPolicyCheck = "platform/require-approval";
  const approvalWasAPolicyCheck = String(receipt.spec?.verifiedAt ?? "") < "2026-09-26";
  const recordedChecks = receipt.spec?.policy?.checks ?? [];
  const recordedCommonChecks = recordedChecks.filter((item) => item !== approvalPolicyCheck);
  if (modernEntry) {
    const policyCommonChecks = readYaml(policyPath).spec.approvalRequired.checks
      .map((item) => item.trigger)
      .filter((item) => item !== approvalPolicyCheck);
    const unknownChecks = recordedCommonChecks.filter((item) => !policyCommonChecks.includes(item));
    check(
      recordedCommonChecks.length >= 5 && unknownChecks.length === 0,
      `AICR upload records a common check the policy does not name: ${unknownChecks.join(", ") || "fewer than 5 recorded"}`,
    );
  } else {
    check(recordedCommonChecks.length === 5, "AICR upload must record 5 common checks");
  }
  check(
    recordedChecks.includes(approvalPolicyCheck) === approvalWasAPolicyCheck,
    approvalWasAPolicyCheck
      ? "AICR upload policy must require approval"
      : "AICR upload names the approval gate, which left the policy on 2026-09-26",
  );
  check(receipt.status?.configHubBaseVariantUpload === "pass", "AICR base variant upload is not pass");
  check(receipt.status?.objectIdentitiesMatched === "pass", "AICR object comparison is not pass");
  if (modernEntry) {
    check(
      receipt.spec?.provenanceBinding?.method === "external-source-annotation-plus-exact-object-comparison",
      "AICR provenance binding method changed",
    );
    check(
      receipt.spec?.provenanceBinding?.ociManifestDigest === configArtifact.digest,
      "AICR provenance binding OCI digest changed",
    );
    check(
      receipt.spec?.provenanceBinding?.configHubDataHash === receipt.spec.unit.dataHash,
      "AICR provenance binding ConfigHub data hash changed",
    );
    check(
      receipt.spec?.provenanceBinding?.objectIdentitiesMatched === true,
      "AICR provenance binding object comparison must pass",
    );
  }
  check(
    receipt.status?.approvalRequiredPolicyAssigned === "pass",
    "AICR approval-required policy assignment is not pass",
  );
  check(receipt.status?.apply === "not-run", "AICR upload must not claim apply");
  check(receipt.status?.liveArgoReconciliation === "not-run", "AICR upload must not claim live Argo CD");
  check(receipt.status?.liveGpuReconciliation === "not-run", "AICR upload must not claim GPU health");
}

function readCurrentBaseReceipt() {
  check(existsSync(uploadReceiptPath), "AICR ConfigHub upload receipt is missing; run the Hub sync command");
  const receipt = readYaml(uploadReceiptPath);
  verifyCurrentBaseReceipt(receipt);
  return receipt;
}

function verifyCurrentBaseReceipt(receipt) {
  check(receipt?.kind === "ConfigHubUploadReceipt"
    && receipt.spec?.organization === expectedOrg
    && receipt.spec?.source?.digest === configArtifact.digest
    && receipt.spec?.source?.reference === configRef
    && receipt.spec?.space?.slug === spaceSlug
    && typeof receipt.spec.space.id === "string" && receipt.spec.space.id.length > 0
    && receipt.spec?.unit?.slug === unitSlug
    && typeof receipt.spec.unit.id === "string" && receipt.spec.unit.id.length > 0
    && /^[0-9a-f]{64}$/.test(receipt.spec.unit.dataHash ?? "")
    && Number.isInteger(receipt.spec.unit.headRevision)
    && receipt.spec?.readme?.slug === readmeSlug
    && typeof receipt.spec.readme.id === "string" && receipt.spec.readme.id.length > 0
    && /^[0-9a-f]{64}$/.test(receipt.spec.readme.dataHash ?? "")
    && Number.isInteger(receipt.spec.readme.headRevision),
  "AICR current approval input receipt lacks the exact base configuration and README identities");
}

function verifyCurrentBaseLiveIdentity(live, receipt) {
  const externalSource = live.externalSources.find((item) => (
    item.ref === receipt.spec.source.reference
      && item.digest === receipt.spec.source.digest
      && item.granularity === "minimal"
  ));
  check(externalSource && live.space.SpaceID === receipt.spec.space.id
    && live.unit.UnitID === receipt.spec.unit.id
    && live.unit.DataHash === receipt.spec.unit.dataHash
    && live.readme.UnitID === receipt.spec.readme.id
    && live.readme.DataHash === receipt.spec.readme.dataHash,
  "AICR current approval input no longer matches the recorded base identities");
  check(typeof live.space.ComponentID === "string" && live.space.ComponentID.length > 0,
    "AICR current approval input has no Component binding for its ChangeOrder");
}

function verifyLiveAgainstReceipt(receipt) {
  const live = inspectLive();
  check(live.space.SpaceID === receipt.spec.space.id, "live AICR Space ID changed");
  const receiptSource = modernEntry
    ? receipt.spec.space.externalSource
    : {
        reference: receipt.spec.space.externalSource,
        manifestDigest: receipt.spec.space.externalSourceDigest,
        granularity: "minimal",
      };
  const externalSource = live.externalSources.find(
    (item) =>
      item.ref === receiptSource.reference
      && item.digest === receiptSource.manifestDigest
      && item.granularity === receiptSource.granularity,
  );
  check(externalSource, "live AICR external source annotation changed");
  check(live.space.TriggerFilterID === receipt.spec.policy.filterId, "live AICR policy filter changed");
  check(live.unit.UnitID === receipt.spec.unit.id, "live AICR Unit ID changed");
  check(live.unit.DataHash === receipt.spec.unit.dataHash, "live AICR Unit data hash changed");
  check(live.readme.UnitID === receipt.spec.readme.id, "live AICR README ID changed");
  check(live.readme.DataHash === receipt.spec.readme.dataHash, "live AICR README data hash changed");
}

function runLiveApplyPolicyCheck(uploadReceipt) {
  const before = cubJson(["unit", "get", "--space", spaceSlug, unitSlug, "-o", "json"]).Unit;
  check(
    before.ApplyGates?.[approvalGate] === true,
    `live AICR Unit is not blocked by ${approvalGate}`,
  );

  const command = modernEntry
    ? ["release", "publish", spaceSlug, "-o", "json"]
    : [
        "unit",
        "apply",
        "--space",
        spaceSlug,
        "--unit",
        unitSlug,
        "--dry-run",
        "-o",
        "mutations",
      ];
  const attemptedAction = modernEntry ? "release publish" : "dry-run apply";
  const result = cubResult(command, { allowFailure: true });
  const response = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  check(result.status !== 0, `unapproved AICR ${attemptedAction} unexpectedly succeeded`);
  check(
    response.includes("outstanding ApplyGates"),
    `unapproved AICR ${attemptedAction} did not report outstanding ApplyGates`,
  );

  const after = cubJson(["unit", "get", "--space", spaceSlug, unitSlug, "-o", "json"]).Unit;
  const beforeState = unitPolicyState(before);
  const afterState = unitPolicyState(after);
  check(
    JSON.stringify(afterState) === JSON.stringify(beforeState),
    `AICR Unit state changed during the rejected ${attemptedAction}`,
  );

  const attempt = {
    exitCode: result.status,
    response: "outstanding ApplyGates",
    before: beforeState,
    after: afterState,
  };

  return {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "ConfigHubApplyPolicyReceipt",
    metadata: {
      name: `${componentSlug}-${versionSlug}-required-approval`,
    },
    spec: {
      organization: expectedOrg,
      verifiedAt: new Date().toISOString(),
      source: {
        reference: uploadReceipt.spec.source.reference,
        digest: uploadReceipt.spec.source.digest,
      },
      space: {
        slug: spaceSlug,
        id: uploadReceipt.spec.space.id,
        resourceClass: uploadReceipt.spec.space.labels.ResourceClass,
      },
      unit: {
        slug: unitSlug,
        id: before.UnitID,
      },
      policy: {
        profile: uploadReceipt.spec.policy.profile,
        filter: uploadReceipt.spec.policy.filter,
        gate: approvalGate,
        reason: uploadReceipt.spec.policy.reason,
      },
      command: ["cub", ...command],
      ...(modernEntry ? { releasePublish: attempt } : { dryRun: attempt }),
    },
    status: {
      result: "pass",
      ...(modernEntry
        ? { requiredApprovalBlockedReleasePublish: "pass" }
        : { requiredApprovalBlockedDryRun: "pass" }),
      configurationApplied: "not-run",
      claim: modernEntry
        ? "ConfigHub refused to publish a release of the exact AICR base variant because the required approval was missing."
        : "ConfigHub refused a dry-run apply of the exact AICR base variant because the required approval was missing.",
      limits: [
        modernEntry
          ? "No release was published and no configuration was sent to Kubernetes."
          : "The Unit had no target attached, and no configuration was sent to Kubernetes.",
        "This proves the required-approval behavior for this recorded AICR Unit and revision. It does not prove Argo CD reconciliation or GPU workload health.",
      ],
    },
  };
}

function unitPolicyState(unit) {
  return {
    dataHash: unit.DataHash,
    headRevision: unit.HeadRevisionNum,
    liveRevision: unit.LiveRevisionNum ?? null,
    lastAppliedRevision: unit.LastAppliedRevisionNum ?? null,
    targetId: unit.TargetID ?? null,
    applyGates: Object.keys(unit.ApplyGates ?? {}).sort(),
  };
}

function verifyApplyPolicyReceipt(receipt, uploadReceipt) {
  check(
    receipt.kind === "ConfigHubApplyPolicyReceipt",
    "AICR apply-policy receipt kind changed",
  );
  check(receipt.spec?.organization === expectedOrg, "AICR policy receipt organization changed");
  check(
    receipt.spec?.source?.reference === uploadReceipt.spec.source.reference,
    "AICR policy receipt source reference changed",
  );
  check(
    receipt.spec?.source?.digest === uploadReceipt.spec.source.digest,
    "AICR policy receipt source digest changed",
  );
  check(receipt.spec?.space?.slug === spaceSlug, "AICR policy receipt Space changed");
  check(
    receipt.spec?.space?.id === uploadReceipt.spec.space.id,
    "AICR policy receipt Space ID changed",
  );
  check(
    receipt.spec?.space?.resourceClass === "system-configuration",
    "AICR policy receipt resource class changed",
  );
  check(receipt.spec?.unit?.slug === unitSlug, "AICR policy receipt Unit changed");
  check(
    receipt.spec?.unit?.id === uploadReceipt.spec.unit.id,
    "AICR policy receipt Unit ID changed",
  );
  check(
    receipt.spec?.policy?.profile === "catalog-standard",
    "AICR policy receipt profile changed",
  );
  check(
    receipt.spec?.policy?.filter === approvalRequiredFilterRef,
    "AICR policy receipt filter changed",
  );
  check(receipt.spec?.policy?.gate === approvalGate, "AICR policy receipt gate changed");
  check(
    receipt.spec?.policy?.reason === "system-configuration",
    "AICR policy receipt reason changed",
  );
  const attempt = modernEntry ? receipt.spec?.releasePublish : receipt.spec?.dryRun;
  const attemptedAction = modernEntry ? "release publish" : "dry-run apply";
  check(
    Number.isInteger(attempt?.exitCode) && attempt.exitCode > 0,
    `AICR policy ${attemptedAction} must remain rejected`,
  );
  check(
    attempt?.response === "outstanding ApplyGates",
    `AICR policy ${attemptedAction} response changed`,
  );
  check(
    JSON.stringify(attempt?.before) === JSON.stringify(attempt?.after),
    `AICR policy ${attemptedAction} changed Unit state`,
  );
  check(
    attempt?.before?.applyGates?.includes(approvalGate),
    "AICR policy receipt does not record the approval gate",
  );
  if (modernEntry) {
    check(
      typeof attempt?.before?.targetId === "string",
      "AICR policy proof must record the OCI release target",
    );
  } else {
    check(attempt?.before?.targetId === null, "AICR policy proof must not attach a target");
  }
  check(receipt.status?.result === "pass", "AICR policy receipt is not pass");
  check(
    (modernEntry
      ? receipt.status?.requiredApprovalBlockedReleasePublish
      : receipt.status?.requiredApprovalBlockedDryRun) === "pass",
    "AICR required-approval behavior is not pass",
  );
  check(
    receipt.status?.configurationApplied === "not-run",
    "AICR policy receipt must not claim apply",
  );
}

// The retained apply-policy receipt above proves the retired Trigger behavior.
// This separate proof records the current server-native ChangeWorkflow contract.
function assertCurrentApprovalVersion(output = cub(["version"])) {
  const client = output.split("Server Version:")[0]
    .match(/Client Version:[\s\S]*?\bVersion:\s*v?(\d+\.\d+\.\d+)(?=\s|$)/)?.[1] ?? "";
  const server = output.match(/Server Version:[\s\S]*?\bVersion:\s*v?(\d+\.\d+\.\d+)(?=\s|$)/)?.[1] ?? "";
  check(client === "0.6.2" && server === "0.6.2",
    "the current AICR approval proof requires reviewed cub client and ConfigHub server v0.6.2 before writes");
  return { client: `v${client}`, server: `v${server}` };
}

function runLiveCurrentApprovalCheck(uploadReceipt, live = inspectLive(), versions = assertCurrentApprovalVersion()) {
  const source = live.space;
  check(typeof source.ComponentID === "string" && source.ComponentID.length > 0,
    "AICR base Space has no declared ComponentID for a ChangeOrder");
  const selected = currentApprovalSubjectsFromLive(live, uploadReceipt);
  const runSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const workflowSlug = `aicr-base-approval-${runSuffix}`;
  const changeOrderSlug = `aicr-base-approval-${runSuffix}`;
  const workflowDocument = currentApprovalWorkflowDocument(source.SpaceID);
  const workflowCommand = ["cub", "changeworkflow", "create", "--space", spaceSlug,
    workflowSlug, "--from-stdin", "--quiet"];
  cubText(workflowCommand.slice(1), `${JSON.stringify(workflowDocument)}\n`);
  const workflow = cubJson([
    "changeworkflow", "get", "--space", spaceSlug, workflowSlug, "-o", "json",
  ]).ChangeWorkflow;
  assertCurrentApprovalWorkflow(workflow, source.SpaceID, workflowSlug);

  const changeOrderCommand = ["cub", "changeorder", "create", "--space", spaceSlug,
    changeOrderSlug, "--component", source.ComponentID, "--in-scope-space", source.SpaceID,
    "--change-workflow", `${spaceSlug}/${workflowSlug}`, "--quiet"];
  cub(changeOrderCommand.slice(1));
  const changeOrder = cubJson([
    "changeorder", "get", "--space", spaceSlug, changeOrderSlug, "-o", "json",
  ]).ChangeOrder;
  assertCurrentApprovalChangeOrder(changeOrder, workflow, source);

  const revision = `ChangeOrder:${changeOrder.ChangeOrderID}`;
  const selectedRevisions = readChangeOrderRevisions(changeOrder, selected);
  const refusedCommand = ["cub", "release", "publish", "--revision", revision, spaceSlug, "-o", "json"];
  const refused = cubResult(refusedCommand.slice(1), { allowFailure: true });
  const refusal = `${refused.stdout ?? ""}\n${refused.stderr ?? ""}`;
  check(refused.status !== 0 && /requires review: 1 Approval attestation\(s\)/.test(refusal),
    `the ChangeWorkflow did not refuse the unapproved ChangeOrder release: ${refusal}`);

  const approvalBase = ["variant", "approve", spaceSlug, "--change-order", changeOrder.ChangeOrderID,
    "--stage", currentApprovalStage, "--all"];
  const previewCommand = ["cub", ...approvalBase, "--dry-run", "-o", "json"];
  const preview = cubJson(previewCommand.slice(1));
  const previewSubjects = approvalSubjectsForCurrentProof(preview, source, selectedRevisions);
  const approvalCommand = ["cub", ...approvalBase, "-o", "json"];
  const approved = cubJson(approvalCommand.slice(1));
  const approval = approvalSubjectsForCurrentProof(approved, source, selectedRevisions);
  check(sameCurrentApprovalSubjects(previewSubjects.subjects, approval.subjects),
    "the ChangeOrder subjects changed between approval preview and attestation");
  check(approval.attestation?.AttestationID && approval.attestation.Type === "Approval"
    && approval.attestation.Result === "Pass"
    && approval.attestation.ChangeOrderID === changeOrder.ChangeOrderID,
  "variant approval did not return a passing Approval attestation for this ChangeOrder");
  const attestation = cubJson([
    "attestation", "get", approval.attestation.AttestationID, "-o", "json",
  ]).Attestation;
  check(attestation?.AttestationID === approval.attestation.AttestationID
    && attestation.Type === "Approval" && attestation.Result === "Pass"
    && attestation.ChangeOrderID === changeOrder.ChangeOrderID,
  "the Approval attestation did not read back for this ChangeOrder");

  const confirmedOrder = cubJson([
    "changeorder", "get", "--space", spaceSlug, changeOrderSlug, "-o", "json",
  ]).ChangeOrder;
  assertCurrentApprovalChangeOrder(confirmedOrder, workflow, source);
  check(confirmedOrder.EndTagID === changeOrder.EndTagID,
    "the ChangeOrder end tag changed while recording Approval");
  const observations = observeCurrentApprovalSubjects(selected, selectedRevisions, attestation.AttestationID);

  const releaseCommand = ["cub", "release", "publish", "--revision", revision,
    "--label", "SourceType=aicr", "--label", `SourceVersion=${version}`, spaceSlug, "-o", "json"];
  const published = cubJson(releaseCommand.slice(1));
  const release = published.Release ?? published;
  check(/^sha256:[0-9a-f]{64}$/.test(release?.ManifestDigest ?? "")
    && release.UnitCount === 2,
  "ConfigHub did not publish the exact two-Unit ChangeOrder boundary");

  return {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "ConfigHubCurrentApprovalReceipt",
    metadata: { name: `${componentSlug}-${versionSlug}-base-changeorder-approval` },
    spec: {
      organization: expectedOrg,
      model: currentApprovalModel,
      verifiedAt: new Date().toISOString(),
      execution: { cub: versions },
      source: { reference: uploadReceipt.spec.source.reference, digest: uploadReceipt.spec.source.digest },
      space: { slug: spaceSlug, id: source.SpaceID, componentID: source.ComponentID },
      workflow: {
        id: workflow.ChangeWorkflowID, slug: workflowSlug, stage: currentApprovalStage,
        command: workflowCommand,
      },
      changeOrder: {
        id: confirmedOrder.ChangeOrderID, slug: changeOrderSlug, endTagID: confirmedOrder.EndTagID,
        revision, scopeSpaceIDs: [source.SpaceID], componentID: source.ComponentID,
        command: changeOrderCommand,
      },
      subjects: selectedRevisions,
      beforeApproval: {
        result: "blocked", authority: "ChangeWorkflow.ReleasePrerequisite",
        command: refusedCommand, message: refusal,
      },
      approval: {
        attestationID: attestation.AttestationID, type: attestation.Type, result: attestation.Result,
        changeOrderID: attestation.ChangeOrderID, subjects: approval.subjects,
        observations, command: approvalCommand, previewCommand,
      },
      release: {
        id: release.ReleaseID, number: release.ReleaseNum, manifestDigest: release.ManifestDigest,
        bundleDigest: release.Digest, unitCount: release.UnitCount, revision, command: releaseCommand,
      },
    },
    status: {
      result: "pass",
      currentNativeApproval: "pass",
      releasePublish: "pass",
      configurationApplied: "not-run",
      claim: "A ChangeWorkflow refused the exact two-Unit AICR base ChangeOrder release until an active Approval attestation covered both selected revisions, then ConfigHub published that two-Unit boundary.",
      limits: [
        "This current receipt is separate from the retained historical Trigger receipt.",
        "No configuration was sent to Kubernetes, and this does not prove Argo CD reconciliation or GPU workload health.",
        "The broader persistent multi-Space promotion path remains outside this base-only proof.",
      ],
    },
  };
}

function currentApprovalWorkflowDocument(spaceID) {
  return {
    Stages: [{
      Name: currentApprovalStage,
      WhereSpace: `SpaceID = '${spaceID}'`,
      ReleasePrerequisites: ["review"],
    }],
    AttestationPrerequisites: [{
      Name: "review", Type: "Approval", Count: 1, AllowAuthors: true, IgnoreFail: false,
    }],
  };
}

function assertCurrentApprovalWorkflow(workflow, spaceID, slug) {
  const stage = workflow?.Stages?.[0];
  const prerequisite = workflow?.AttestationPrerequisites?.[0];
  check(typeof workflow?.ChangeWorkflowID === "string" && workflow.ChangeWorkflowID.length > 0
    && workflow.Slug === slug && workflow.Stages?.length === 1
    && stage?.Name === currentApprovalStage && stage.WhereSpace === `SpaceID = '${spaceID}'`
    && sameStringSet(stage.ReleasePrerequisites ?? [], ["review"])
    && workflow.AttestationPrerequisites?.length === 1 && prerequisite?.Name === "review"
    && prerequisite.Type === "Approval" && prerequisite.Count === 1
    && prerequisite.AllowAuthors === true && (prerequisite.IgnoreFail ?? false) === false,
  "the stored ChangeWorkflow differs from the reviewed native release prerequisite");
}

function assertCurrentApprovalChangeOrder(changeOrder, workflow, source) {
  check(typeof changeOrder?.ChangeOrderID === "string" && changeOrder.ChangeOrderID.length > 0
    && typeof changeOrder.EndTagID === "string" && changeOrder.EndTagID.length > 0
    && changeOrder.ChangeWorkflowID === workflow.ChangeWorkflowID
    && changeOrder.ComponentID === source.ComponentID
    && Array.isArray(changeOrder.InScopeSpaceIDs) && changeOrder.InScopeSpaceIDs.length === 1
    && changeOrder.InScopeSpaceIDs[0] === source.SpaceID,
  "the ChangeOrder is not bound to the declared component, workflow, and exact base Space");
}

function currentApprovalSubjectsFromLive(live, uploadReceipt) {
  const expected = [
    { slug: unitSlug, ...uploadReceipt.spec.unit },
    { slug: readmeSlug, ...uploadReceipt.spec.readme },
  ];
  const units = [live.unit, live.readme];
  check(units.length === 2 && new Set(units.map((unit) => unit.UnitID)).size === 2,
    "AICR base must expose exactly the configuration and README Units");
  return expected.map((expectedUnit) => {
    const unit = units.find((candidate) => candidate.Slug === expectedUnit.slug);
    check(unit?.UnitID === expectedUnit.id && unit.HeadRevisionNum === expectedUnit.headRevision
      && typeof unit.HeadRevisionID === "string" && unit.HeadRevisionID.length > 0
      && unit.DataHash === expectedUnit.dataHash,
    `${expectedUnit.slug} no longer matches its upload receipt identity, head revision, revision ID, or data hash`);
    return {
      slug: unit.Slug, spaceID: live.space.SpaceID, unitID: unit.UnitID,
      headRevisionID: unit.HeadRevisionID,
      headRevisionNum: unit.HeadRevisionNum, dataHash: unit.DataHash,
    };
  });
}

function readChangeOrderRevisions(changeOrder, selected) {
  return selected.map((subject) => {
    const rows = cubJson([
      "revision", "list", "--space", spaceSlug, subject.slug,
      "--change-order", changeOrder.ChangeOrderID, "-o", "json",
    ]).map((row) => row.Revision ?? row);
    check(rows.length === 1, `${subject.slug}: ChangeOrder must select exactly one revision`);
    const revision = rows[0];
    check(revision?.UnitID === subject.unitID && typeof revision.RevisionID === "string"
      && revision.RevisionID === subject.headRevisionID && revision.RevisionNum === subject.headRevisionNum
      && revision.DataHash === subject.dataHash,
    `${subject.slug}: ChangeOrder revision differs from the reviewed Unit head identity`);
    return subject;
  });
}

function approvalSubjectsForCurrentProof(result, source, selected) {
  check(Array.isArray(result?.Spaces) && result.Spaces.length === 1,
    "variant approval did not select exactly one ChangeOrder Space");
  const row = result.Spaces[0];
  check(row.SpaceSlug === spaceSlug && row.SpaceID === source.SpaceID && !row.Error
    && Array.isArray(row.Subjects) && (!Object.hasOwn(row, "SkippedUnits")
      || Array.isArray(row.SkippedUnits) && row.SkippedUnits.length === 0),
  "variant approval returned a different Space, an error, or skipped Units");
  const subjects = row.Subjects.map((subject) => ({
    unitID: subject.UnitID, headRevisionID: subject.RevisionID, headRevisionNum: subject.RevisionNum,
  }));
  assertExactCurrentApprovalSubjects(subjects, selected);
  return { subjects, attestation: row.Attestation ?? null };
}

function assertExactCurrentApprovalSubjects(actual, expected) {
  check(Array.isArray(actual) && actual.length === 2 && new Set(actual.map((row) => row.unitID)).size === 2,
    "the ChangeOrder Approval must contain exactly two distinct subjects");
  const expectedByID = new Map(expected.map((row) => [row.unitID, row]));
  for (const subject of actual) {
    const expectedSubject = expectedByID.get(subject.unitID);
    check(expectedSubject && subject.headRevisionID === expectedSubject.headRevisionID
      && subject.headRevisionNum === expectedSubject.headRevisionNum,
    "the ChangeOrder Approval subjects do not match both exact reviewed revisions");
  }
}

function sameCurrentApprovalSubjects(left, right) {
  const normalize = (rows) => rows.map((row) =>
    `${row.unitID}:${row.headRevisionID}:${row.headRevisionNum}`).sort();
  return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));
}

function observeCurrentApprovalSubjects(selected, subjects, attestationID, now = Date.now()) {
  const attestations = cubJson(["attestation", "list", "--space", spaceSlug, "-o", "json"]);
  return subjects.map((subject) => {
    const unit = selected.find((candidate) => candidate.unitID === subject.unitID);
    const revision = cubJson([
      "revision", "get", unit.slug, String(subject.headRevisionNum), "--space", spaceSlug, "-o", "json",
    ]);
    const observed = observeApprovalAttestations({
      UnitID: unit.unitID, SpaceID: unit.spaceID, Slug: unit.slug,
      DataHash: unit.dataHash, HeadRevisionNum: unit.headRevisionNum,
    }, revision, attestations, now);
    check(observed.revisionID === subject.headRevisionID
      && observed.revisionNum === subject.headRevisionNum
      && observed.dataHash === unit.dataHash && observed.attestationIDs.includes(attestationID),
    `${unit.slug}: the current Approval is not active on its exact ChangeOrder revision`);
    return { ...subject, dataHash: unit.dataHash, attestationIDs: observed.attestationIDs };
  });
}

function verifyCurrentApprovalReceipt(receipt, uploadReceipt) {
  check(receipt?.kind === "ConfigHubCurrentApprovalReceipt"
    && receipt.spec?.organization === expectedOrg && receipt.spec?.model === currentApprovalModel
    && receipt.spec?.execution?.cub?.client === "v0.6.2"
    && receipt.spec.execution.cub.server === "v0.6.2"
    && receipt.status?.result === "pass"
    && receipt.status?.currentNativeApproval === "pass" && receipt.status?.releasePublish === "pass",
  "AICR current approval receipt identity or result changed");
  check(receipt.spec?.source?.reference === uploadReceipt.spec.source.reference
    && receipt.spec.source.digest === uploadReceipt.spec.source.digest
    && receipt.spec.space?.slug === spaceSlug && receipt.spec.space.id === uploadReceipt.spec.space.id
    && typeof receipt.spec.space.componentID === "string" && receipt.spec.space.componentID.length > 0,
  "AICR current approval receipt source or Space changed");
  const expected = [
    { slug: unitSlug, unitID: uploadReceipt.spec.unit.id, headRevisionNum: uploadReceipt.spec.unit.headRevision,
      dataHash: uploadReceipt.spec.unit.dataHash },
    { slug: readmeSlug, unitID: uploadReceipt.spec.readme.id, headRevisionNum: uploadReceipt.spec.readme.headRevision,
      dataHash: uploadReceipt.spec.readme.dataHash },
  ];
  const subjects = receipt.spec?.subjects;
  check(Array.isArray(subjects) && subjects.length === 2
    && new Set(subjects.map((row) => row.unitID)).size === 2,
  "current AICR receipt must name exactly the configuration and README subjects");
  for (const expectedSubject of expected) {
    const subject = subjects.find((row) => row.unitID === expectedSubject.unitID);
    check(subject?.slug === expectedSubject.slug && typeof subject.headRevisionID === "string"
      && subject.headRevisionID.length > 0 && subject.headRevisionNum === expectedSubject.headRevisionNum
      && subject.dataHash === expectedSubject.dataHash,
    `${expectedSubject.slug}: current receipt subject does not match its exact reviewed head`);
  }
  const workflow = receipt.spec?.workflow;
  const changeOrder = receipt.spec?.changeOrder;
  check(typeof workflow?.id === "string" && workflow.id.length > 0 && workflow.stage === currentApprovalStage
    && typeof changeOrder?.id === "string" && changeOrder.id.length > 0
    && changeOrder.revision === `ChangeOrder:${changeOrder.id}`
    && changeOrder.componentID === receipt.spec.space.componentID
    && JSON.stringify(changeOrder.scopeSpaceIDs) === JSON.stringify([receipt.spec.space.id]),
  "current AICR receipt ChangeWorkflow or ChangeOrder binding changed");
  const approval = receipt.spec?.approval;
  check(approval?.type === "Approval" && approval.result === "Pass"
    && approval.changeOrderID === changeOrder.id && typeof approval.attestationID === "string"
    && approval.attestationID.length > 0 && sameCurrentApprovalSubjects(approval.subjects ?? [], subjects)
    && Array.isArray(approval.observations) && approval.observations.length === 2,
  "current AICR receipt Approval does not cover both exact ChangeOrder subjects");
  check(receipt.spec?.beforeApproval?.result === "blocked"
    && receipt.spec.beforeApproval.authority === "ChangeWorkflow.ReleasePrerequisite"
    && /requires review: 1 Approval attestation\(s\)/.test(receipt.spec.beforeApproval.message ?? ""),
  "current AICR receipt lacks the specific ChangeWorkflow release refusal");
  check(receipt.spec?.release?.revision === changeOrder.revision
    && receipt.spec.release.unitCount === 2
    && /^sha256:[0-9a-f]{64}$/.test(receipt.spec.release.manifestDigest ?? ""),
  "current AICR receipt did not publish the exact two-Unit ChangeOrder boundary");
  check(!/ApplyGates|ApprovedBy/.test(JSON.stringify(receipt)),
    "current AICR receipt contains retired per-Unit approval evidence");
}

function verifyLiveCurrentApproval(receipt, uploadReceipt) {
  const live = inspectLive();
  verifyCurrentBaseLiveIdentity(live, uploadReceipt);
  check(live.space.ComponentID === receipt.spec.space.componentID,
    "live AICR base Component binding changed");
  const workflow = cubJson([
    "changeworkflow", "get", "--space", spaceSlug, receipt.spec.workflow.slug, "-o", "json",
  ]).ChangeWorkflow;
  assertCurrentApprovalWorkflow(workflow, live.space.SpaceID, receipt.spec.workflow.slug);
  check(workflow.ChangeWorkflowID === receipt.spec.workflow.id,
    "live AICR ChangeWorkflow ID changed");
  const changeOrder = cubJson([
    "changeorder", "get", "--space", spaceSlug, receipt.spec.changeOrder.slug, "-o", "json",
  ]).ChangeOrder;
  assertCurrentApprovalChangeOrder(changeOrder, workflow, live.space);
  check(changeOrder.ChangeOrderID === receipt.spec.changeOrder.id
    && changeOrder.EndTagID === receipt.spec.changeOrder.endTagID,
  "live AICR ChangeOrder boundary changed");
  const selected = currentApprovalSubjectsFromLive(live, uploadReceipt);
  const revisions = readChangeOrderRevisions(changeOrder, selected);
  check(sameCurrentApprovalSubjects(revisions, receipt.spec.subjects),
    "live ChangeOrder-selected revisions differ from the recorded current receipt");
  const observed = observeCurrentApprovalSubjects(selected, revisions, receipt.spec.approval.attestationID);
  check(JSON.stringify(observed) === JSON.stringify(receipt.spec.approval.observations),
    "live active Approval observation differs from the current receipt");
}

function selfTestCurrentApprovalBoundaries() {
  const expected = [
    { unitID: "config", headRevisionID: "config-r2", headRevisionNum: 2, dataHash: "a" },
    { unitID: "readme", headRevisionID: "readme-r3", headRevisionNum: 3, dataHash: "b" },
  ];
  assertExactCurrentApprovalSubjects(structuredClone(expected), expected);
  const expectFailure = (run, expectedMessage) => {
    let error;
    try { run(); } catch (caught) { error = caught; }
    check(String(error?.message ?? "").includes(expectedMessage),
      `current approval self-test expected '${expectedMessage}', got '${error?.message ?? "no failure"}'`);
  };
  expectFailure(() => assertExactCurrentApprovalSubjects([expected[0]], expected), "exactly two distinct subjects");
  expectFailure(() => assertExactCurrentApprovalSubjects([...expected, { unitID: "extra", headRevisionID: "extra-r1", headRevisionNum: 1 }], expected), "exactly two distinct subjects");
  expectFailure(() => assertExactCurrentApprovalSubjects([expected[0], { ...expected[1], headRevisionID: "wrong-r3" }], expected), "do not match both exact reviewed revisions");
  expectFailure(() => check(/requires review: 1 Approval attestation\(s\)/.test("permission denied"), "the fake unrelated refusal was accepted"), "fake unrelated refusal was accepted");
  check(assertCurrentApprovalVersion("Client Version:\n  Version: v0.6.2\nServer Version:\n  Version: v0.6.2\n").server === "v0.6.2",
    "reviewed cub/server version pair was rejected");
  expectFailure(() => assertCurrentApprovalVersion("Client Version:\n  Version: v0.6.1\nServer Version:\n  Version: v0.6.2\n"), "requires reviewed cub client and ConfigHub server v0.6.2");
  const unit = { UnitID: "config", SpaceID: "space", Slug: "config", DataHash: "a", HeadRevisionNum: 2 };
  const revision = { Revision: { UnitID: "config", RevisionID: "config-r2", RevisionNum: 2, DataHash: "a", Attestations: { expired: true } } };
  const expired = [{ AttestationID: "expired", SpaceID: "space", Type: "Approval", Result: "Pass", ExpiresAt: "2020-01-01T00:00:00.000Z" }];
  expectFailure(() => observeApprovalAttestations(unit, revision, expired, Date.parse("2026-01-01T00:00:00.000Z")), "no active passing Approval");
  selfTestCurrentApprovalFakeCallgraph();
}

function selfTestCurrentApprovalFakeCallgraph() {
  const temporary = mkdtempSync(join(tmpdir(), "aicr-current-approval-fake-"));
  const fakeCub = join(temporary, "cub");
  const receipt = readYaml(uploadReceiptPath);
  const configPath = join(temporary, "configuration.yaml");
  const readmePath = join(temporary, "readme.yaml");
  const receiptPath = join(temporary, "current-approval-receipt.yaml");
  const statePath = join(temporary, "approval-state");
  writeFileSync(configPath, `${sourceApplicationDocs().map((doc) => toYaml(doc)).join("\n---\n")}\n`);
  writeFileSync(readmePath, readFileSync(readmeUnitPath, "utf8"));
  const fixture = {
    space: receipt.spec.space,
    source: receipt.spec.source,
    configuration: receipt.spec.unit,
    readme: receipt.spec.readme,
    configPath,
    readmePath,
    statePath,
  };
  const fakeProgram = `#!/usr/bin/env node
const { readFileSync, writeFileSync } = require("node:fs");
const fixture = ${JSON.stringify(fixture)};
const args = process.argv.slice(2);
const scenario = process.env.AICR_FAKE_APPROVAL_SCENARIO || "pass";
const space = fixture.space;
const config = fixture.configuration;
const readme = fixture.readme;
const configSlug = ${JSON.stringify(unitSlug)};
const readmeSlug = ${JSON.stringify(readmeSlug)};
const spaceSlug = ${JSON.stringify(spaceSlug)};
const workflowSlug = args.find((value) => value.startsWith("aicr-base-approval-")) || "aicr-base-approval-fake";
const workflowID = "00000000-0000-4000-8000-000000000101";
const orderID = "00000000-0000-4000-8000-000000000102";
const endTagID = "00000000-0000-4000-8000-000000000103";
const attestationID = "00000000-0000-4000-8000-000000000104";
let approved = readFileSync(fixture.statePath, "utf8") === "approved";
const emit = (value) => process.stdout.write(JSON.stringify(value));
const subjectRows = () => {
  const rows = [
    { UnitID: config.id, RevisionID: "config-r" + config.headRevision, RevisionNum: config.headRevision },
    { UnitID: readme.id, RevisionID: "readme-r" + readme.headRevision, RevisionNum: readme.headRevision },
  ];
  if (scenario === "missing") return rows.slice(0, 1);
  if (scenario === "extra") return [...rows, { UnitID: "extra", RevisionID: "extra-r1", RevisionNum: 1 }];
  if (scenario === "wrong") rows[1].RevisionID = "wrong-r" + readme.headRevision;
  return rows;
};
const unit = (slug) => {
  const item = slug === configSlug ? config : readme;
  const prefix = slug === configSlug ? "config" : "readme";
  return { UnitID: item.id, SpaceID: space.id, SpaceSlug: spaceSlug, Slug: slug,
    HeadRevisionID: prefix + "-r" + item.headRevision,
    DataHash: item.dataHash, HeadRevisionNum: item.headRevision, Labels: item.labels || {} };
};
if (args[0] === "context" && args[1] === "get") { process.stdout.write("helm-catalog\\n"); process.exit(0); }
if (args[0] === "version") { process.stdout.write("Client Version:\\n  Version: v0.6.2\\nServer Version:\\n  Version: v0.6.2\\n"); process.exit(0); }
if (args[0] === "space" && args[1] === "get") {
  emit({ Space: { SpaceID: space.id, Slug: spaceSlug, ComponentID: "00000000-0000-4000-8000-000000000100", TriggerFilterID: "trigger-filter", Labels: space.labels, Annotations: { "confighub.com/external-source": JSON.stringify([{ ref: fixture.source.reference, digest: fixture.source.digest, granularity: "minimal" }]) } } }); process.exit(0);
}
if (args[0] === "unit" && args[1] === "get") { const slug = args[args.indexOf("--space") + 2]; emit({ Unit: unit(slug) }); process.exit(0); }
if (args[0] === "unit" && args[1] === "data") { const slug = args[args.length - 1]; process.stdout.write(readFileSync(slug === configSlug ? fixture.configPath : fixture.readmePath, "utf8")); process.exit(0); }
if (args[0] === "changeworkflow" && args[1] === "create") process.exit(0);
if (args[0] === "changeworkflow" && args[1] === "get") { emit({ ChangeWorkflow: { ChangeWorkflowID: workflowID, Slug: args[4], Stages: [{ Name: "publication", WhereSpace: "SpaceID = '" + space.id + "'", ReleasePrerequisites: ["review"] }], AttestationPrerequisites: [{ Name: "review", Type: "Approval", Count: 1, AllowAuthors: true, IgnoreFail: false }] } }); process.exit(0); }
if (args[0] === "changeorder" && args[1] === "create") process.exit(0);
if (args[0] === "changeorder" && args[1] === "get") { emit({ ChangeOrder: { ChangeOrderID: orderID, EndTagID: endTagID, ChangeWorkflowID: workflowID, ComponentID: "00000000-0000-4000-8000-000000000100", InScopeSpaceIDs: [space.id] } }); process.exit(0); }
if (args[0] === "revision" && args[1] === "list") { const unitArg = args[4]; const item = unitArg === configSlug ? config : readme; const prefix = unitArg === configSlug ? "config" : "readme"; emit([{ Revision: { UnitID: item.id, RevisionID: (scenario === "co-wrong" ? "wrong-" : "") + prefix + "-r" + item.headRevision, RevisionNum: item.headRevision, DataHash: item.dataHash } }]); process.exit(0); }
if (args[0] === "revision" && args[1] === "get") { const slug = args[2]; const item = slug === configSlug ? config : readme; const prefix = slug === configSlug ? "config" : "readme"; emit({ Revision: { UnitID: item.id, RevisionID: prefix + "-r" + item.headRevision, RevisionNum: item.headRevision, DataHash: item.dataHash, Attestations: { [attestationID]: true } } }); process.exit(0); }
if (args[0] === "release" && args[1] === "publish") { if (!approved) { process.stderr.write(scenario === "unrelated" ? "permission denied" : "requires review: 1 Approval attestation(s)"); process.exit(1); } emit({ Release: { ReleaseID: "00000000-0000-4000-8000-000000000105", ReleaseNum: 1, ManifestDigest: "sha256:" + "a".repeat(64), Digest: "sha256:" + "b".repeat(64), UnitCount: 2 } }); process.exit(0); }
if (args[0] === "variant" && args[1] === "approve") { if (!args.includes("--dry-run")) { approved = true; writeFileSync(fixture.statePath, "approved"); } emit({ Spaces: [{ SpaceSlug: spaceSlug, SpaceID: space.id, Subjects: subjectRows(), Attestation: args.includes("--dry-run") ? undefined : { AttestationID: attestationID, Type: "Approval", Result: "Pass", ChangeOrderID: orderID } }] }); process.exit(0); }
if (args[0] === "attestation" && args[1] === "get") { emit({ Attestation: { AttestationID: attestationID, Type: "Approval", Result: "Pass", ChangeOrderID: orderID } }); process.exit(0); }
if (args[0] === "attestation" && args[1] === "list") { emit([{ AttestationID: attestationID, SpaceID: space.id, Type: "Approval", Result: "Pass", ...(scenario === "expired" ? { ExpiresAt: "2020-01-01T00:00:00.000Z" } : {}) }]); process.exit(0); }
process.stderr.write("unexpected fake cub argv: " + args.join(" ")); process.exit(91);
`;
  try {
    writeFileSync(fakeCub, fakeProgram, "utf8");
    chmodSync(fakeCub, 0o755);
    const cases = [
      ["pass", 0, "recorded the current ChangeWorkflow approval proof"],
      ["missing", 1, "exactly two distinct subjects"],
      ["extra", 1, "exactly two distinct subjects"],
      ["wrong", 1, "do not match both exact reviewed revisions"],
      ["co-wrong", 1, "differs from the reviewed Unit head identity"],
      ["unrelated", 1, "did not refuse the unapproved ChangeOrder release"],
      ["expired", 1, "no active passing Approval"],
    ];
    for (const [scenario, expectedStatus, expectedText] of cases) {
      writeFileSync(statePath, "");
      const result = spawnSync(process.execPath, [process.argv[1], "--hub-current-policy-check"], {
        cwd: repoRoot, encoding: "utf8", env: {
          ...process.env, PATH: `${temporary}:${process.env.PATH ?? ""}`,
          AICR_ARGOCD_VERSION: "0.20.0", AICR_CURRENT_POLICY_RECEIPT_PATH: receiptPath,
          AICR_FAKE_APPROVAL_SCENARIO: scenario,
        },
      });
      const diagnostic = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
      check(result.status === expectedStatus && diagnostic.includes(expectedText),
        `current approval fake callgraph ${scenario} expected ${expectedStatus} and '${expectedText}', got ${result.status}: ${diagnostic}`);
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

function syncPersistentPromotion(uploadReceipt) {
  // Historical receipt path retained byte-compatible for its committed proof.
  // Native v0.6.2 promotion evidence is written by syncCurrentV020PersistentPromotion.
  return v020Entry
    ? syncV020PersistentPromotion(uploadReceipt)
    : syncLegacyPersistentPromotion(uploadReceipt);
}

function syncV020PersistentPromotion(uploadReceipt) {
  const baseDocs = sourceApplicationDocs();
  const changedDocs = withGrafanaSecret(baseDocs);
  let base = inspectPersistentVariant(spaceSlug);
  verifyPersistentVariant(base, {
    variant: baseVariantSlug,
    environment: "",
    upstreamSpaceId: "",
    fromLinks: 0,
    expectedDocs: baseDocs,
  });
  check(
    externalSourceRecords(base.space).some(
      (item) => item.ref === publicConfigRef && item.digest === configArtifact.digest,
    ),
    "persistent AICR v0.20.0 base does not record the public literal configuration OCI",
  );

  if (!spacePresent(developmentSpaceSlug)) {
    createEnvironmentVariant({
      source: spaceSlug,
      slug: developmentSpaceSlug,
      variant: "development",
      environment: "Development",
    });
  }

  let development = inspectPersistentVariant(developmentSpaceSlug);
  if (!spacePresent(stagingSpaceSlug)) {
    verifyPersistentVariant(development, {
      variant: "development",
      environment: "Development",
      upstreamSpaceId: base.space.SpaceID,
      fromLinks: 1,
      readmeFromLinks: 1,
      expectedDocs: baseDocs,
    });
    createEnvironmentVariant({
      source: developmentSpaceSlug,
      slug: stagingSpaceSlug,
      variant: "staging",
      environment: "Staging",
    });
  }

  let staging = inspectPersistentVariant(stagingSpaceSlug);
  if (!spacePresent(productionSpaceSlug)) {
    check(
      canonicalDocs(staging.docs) === canonicalDocs(baseDocs),
      "create the v0.20.0 production variant before promoting the staging change",
    );
    createEnvironmentVariant({
      source: stagingSpaceSlug,
      slug: productionSpaceSlug,
      variant: "production",
      environment: "Prod",
    });
  }
  let production = inspectPersistentVariant(productionSpaceSlug);

  let changePreview = previousPromotionEvidence()?.spec?.change?.preview ?? null;
  if (canonicalDocs(development.docs) === canonicalDocs(baseDocs)) {
    const before = persistentUnitState(development);
    const args = [
      "run",
      "search-replace",
      "--space",
      developmentSpaceSlug,
      "--unit",
      unitSlug,
      "--search-value",
      oldGrafanaValue,
      "--replace-value",
      newGrafanaValue,
    ];
    const output = cub([...args, "--dry-run", "-o", "mutations"]);
    check(
      output.includes("kube-prometheus-stack"),
      "AICR v0.20.0 development preview did not name kube-prometheus-stack",
    );
    development = inspectPersistentVariant(developmentSpaceSlug);
    check(
      JSON.stringify(persistentUnitState(development)) === JSON.stringify(before),
      "AICR v0.20.0 development preview changed stored configuration",
    );
    changePreview = {
      command: ["cub", ...args, "--dry-run", "-o", "mutations"],
      result: "pass",
      changedApplicationCount: 1,
      namedApplication: "argocd/kube-prometheus-stack",
      storedDataUnchanged: true,
    };
    writeV020PromotionCheckpoint(changePreview);
    cub([
      ...args,
      "--change-desc",
      "Use an existing Secret for the AICR Grafana administrator",
      "--wait",
    ], { inherit: true });
    development = inspectPersistentVariant(developmentSpaceSlug);
  }

  verifyPersistentVariant(development, {
    variant: "development",
    environment: "Development",
    upstreamSpaceId: base.space.SpaceID,
    fromLinks: 1,
    allowedReadmeFromLinks: [0, 1],
    expectedDocs: changedDocs,
  });
  check(changePreview, "AICR v0.20.0 development preview evidence is missing");

  const changeOrder = ensureV020ChangeOrder();
  const previous = previousPromotionEvidence();
  const stagingPromotion = promoteV020Destination({
    destination: stagingSpaceSlug,
    expectedBefore: baseDocs,
    expectedAfter: changedDocs,
    description: promotionDescription,
    previous: previous?.spec?.promotion?.destinations?.staging ?? null,
  });
  staging = inspectPersistentVariant(stagingSpaceSlug);
  const productionPromotion = promoteV020Destination({
    destination: productionSpaceSlug,
    expectedBefore: baseDocs,
    expectedAfter: changedDocs,
    description: productionPromotionDescription,
    previous: previous?.spec?.promotion?.destinations?.production ?? null,
  });

  ensureIndependentVariantReadme(developmentSpaceSlug);
  ensureIndependentVariantReadme(stagingSpaceSlug);
  ensureIndependentVariantReadme(productionSpaceSlug);
  base = inspectPersistentVariant(spaceSlug);
  development = inspectPersistentVariant(developmentSpaceSlug);
  staging = inspectPersistentVariant(stagingSpaceSlug);
  production = inspectPersistentVariant(productionSpaceSlug);

  verifyPersistentVariant(base, {
    variant: baseVariantSlug,
    environment: "",
    upstreamSpaceId: "",
    fromLinks: 0,
    expectedDocs: baseDocs,
  });
  verifyPersistentVariant(development, {
    variant: "development",
    environment: "Development",
    upstreamSpaceId: base.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });
  verifyPersistentVariant(staging, {
    variant: "staging",
    environment: "Staging",
    upstreamSpaceId: development.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });
  verifyPersistentVariant(production, {
    variant: "production",
    environment: "Prod",
    upstreamSpaceId: staging.space.SpaceID,
    fromLinks: 1,
    allowApprovedRelease: true,
    expectedDocs: changedDocs,
  });
  check(
    staging.configuration.upstreamRevision === development.configuration.headRevision
      && staging.upgradableUnitCount === 0
      && production.configuration.upstreamRevision === staging.configuration.headRevision
      && production.upgradableUnitCount === 0,
    "AICR v0.20.0 environment chain has pending upstream configuration",
  );

  const developmentRevision = findPersistentRevision(
    development.revisions,
    (revision) =>
      revision.Source === "Invoke"
      && revision.Description?.includes("existing Secret"),
    "AICR v0.20.0 development Secret revision",
  );
  const resolvedChangeOrder = inspectV020ChangeOrder();
  const policy = readYaml(policyPath);

  return {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "VariantReadinessReceipt",
    metadata: {
      name: `${componentSlug}-${versionSlug}-production`,
    },
    spec: {
      checkedAt: new Date().toISOString(),
      organization: expectedOrg,
      source: {
        sourcePackage: {
          reference: publicSourceRef,
          digest: sourceArtifact.portableDigest,
          anonymousPull: "pass",
        },
        literalConfiguration: {
          reference: publicConfigRef,
          digest: configArtifact.digest,
          anonymousPull: "pass",
        },
        configHubUploadReceipt: relative(repoRoot, uploadReceiptPath)
          .replaceAll("\\", "/"),
      },
      chain: {
        base: persistentVariantRecord(base),
        development: persistentVariantRecord(development),
        staging: persistentVariantRecord(staging),
        production: persistentVariantRecord(production),
      },
      change: {
        resource:
          "argoproj.io/v1alpha1/Application argocd/kube-prometheus-stack",
        path: "spec.source.helm.values.grafana",
        from: "grafana.adminPassword",
        to: "grafana.admin.existingSecret",
        requiredSecret: "monitoring/aicr-grafana-admin",
        changedApplicationCount: 1,
        preview: changePreview,
        revision: persistentRevisionRecord(developmentRevision),
      },
      changeOrder: changeOrderRecord(resolvedChangeOrder),
      promotion: {
        path: "base -> development -> staging -> production",
        scope: `configuration Unit ${unitSlug}`,
        changeOrder: `${developmentSpaceSlug}/${changeOrderSlug}`,
        destinations: {
          staging: stagingPromotion,
          production: productionPromotion,
        },
        result: "pass",
        pendingAfter: 0,
        destinationsMatchDevelopment: true,
      },
      policy: {
        profile: policy.metadata.name,
        filter: approvalRequiredFilterRef,
        checks: expectedPersistentCheckSlugs(),
        approvalGate,
        approvalReason:
          "AICR is system configuration, so every environment requires approval before release or apply.",
        approvalRequiredOnEverySpace: true,
      },
      documentation: {
        oneReadmePerSpace: true,
        readmesIndependentOfConfigurationLinks: true,
        promotionScope:
          "Only the configuration Unit is promoted. Each Space keeps its own README.",
      },
      limits: [
        "The target must provide monitoring/aicr-grafana-admin with the expected user and password keys.",
        "This receipt proves stored configuration, one reviewed change, a named ChangeOrder, and promotion through staging and production. It does not prove controller reconciliation or GPU workload health.",
        "Publishing the production release OCI is a separate action and has its own receipt.",
      ],
    },
    status: {
      result: "pass",
      publicOci: "pass",
      baseVariant: "pass",
      developmentChange: "pass",
      changeOrder: "pass",
      stagingPromotion: "pass",
      productionPromotion: "pass",
      approvalRequired: "pass",
      claim: "ConfigHub retained the exact AICR v0.20.0 configuration, recorded one named development change, and promoted that change through staging and production.",
    },
  };
}

function syncLegacyPersistentPromotion(uploadReceipt) {
  const baseDocs = sourceApplicationDocs();
  const changedDocs = withGrafanaSecret(baseDocs);
  let base = inspectPersistentVariant(spaceSlug);
  verifyPersistentVariant(base, {
    variant: baseVariantSlug,
    environment: "",
    upstreamSpaceId: "",
    fromLinks: 0,
    expectedDocs: baseDocs,
  });
  check(
    externalSourceRecords(base.space).some(
      (item) => item.ref === publicConfigRef && item.digest === configArtifact.digest,
    ),
    "persistent AICR base does not record the public literal configuration OCI",
  );

  if (!spacePresent(developmentSpaceSlug)) {
    cub([
      "variant",
      "create",
      "development",
      spaceSlug,
      "--space-pattern",
      `template:${developmentSpaceSlug}`,
      "--environment",
      "Development",
      "--region",
      "demo",
      "--wait",
      "--timeout",
      "10m",
    ], { inherit: true });
  }

  ensureIndependentVariantReadme(developmentSpaceSlug);
  let development = inspectPersistentVariant(developmentSpaceSlug);
  if (!spacePresent(stagingSpaceSlug)) {
    verifyPersistentVariant(development, {
      variant: "development",
      environment: "Development",
      upstreamSpaceId: base.space.SpaceID,
      fromLinks: 1,
      expectedDocs: baseDocs,
    });
    cub([
      "variant",
      "create",
      "staging",
      developmentSpaceSlug,
      "--space-pattern",
      `template:${stagingSpaceSlug}`,
      "--environment",
      "Staging",
      "--region",
      "demo",
      "--wait",
      "--timeout",
      "10m",
    ], { inherit: true });
  }

  ensureIndependentVariantReadme(developmentSpaceSlug);
  ensureIndependentVariantReadme(stagingSpaceSlug);
  development = inspectPersistentVariant(developmentSpaceSlug);
  let staging = inspectPersistentVariant(stagingSpaceSlug);

  let changePreview = previousPromotionEvidence()?.spec?.change?.preview ?? null;
  if (canonicalDocs(development.docs) === canonicalDocs(baseDocs)) {
    const before = persistentUnitState(development);
    const args = [
      "run",
      "search-replace",
      "--space",
      developmentSpaceSlug,
      "--unit",
      unitSlug,
      "--search-value",
      oldGrafanaValue,
      "--replace-value",
      newGrafanaValue,
    ];
    const output = cub([...args, "--dry-run", "-o", "mutations"]);
    check(
      output.includes("kube-prometheus-stack"),
      "AICR development dry-run did not name kube-prometheus-stack",
    );
    development = inspectPersistentVariant(developmentSpaceSlug);
    check(
      JSON.stringify(persistentUnitState(development)) === JSON.stringify(before),
      "AICR development dry-run changed stored configuration",
    );
    changePreview = {
      command: ["cub", ...args, "--dry-run", "-o", "mutations"],
      result: "pass",
      changedApplicationCount: 1,
      namedApplication: "argocd/kube-prometheus-stack",
      storedDataUnchanged: true,
    };
    cub([
      ...args,
      "--change-desc",
      "Use an existing Secret for the AICR Grafana administrator",
      "--wait",
    ], { inherit: true });
    development = inspectPersistentVariant(developmentSpaceSlug);
  }

  verifyPersistentVariant(development, {
    variant: "development",
    environment: "Development",
    upstreamSpaceId: base.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });

  const needsPromotion =
    staging.configuration.upstreamRevision !== development.configuration.headRevision;
  let promotionPreview =
    previousPromotionEvidence()?.spec?.promotion?.preview ?? null;
  if (needsPromotion) {
    verifyPersistentVariant(staging, {
      variant: "staging",
      environment: "Staging",
      upstreamSpaceId: development.space.SpaceID,
      fromLinks: 1,
      expectedDocs: baseDocs,
    });
    const before = persistentUnitState(staging);
    const command = [
      "unit",
      "update",
      "--space",
      stagingSpaceSlug,
      unitSlug,
      "--upgrade",
      "--dry-run",
      "-o",
      "mutations",
    ];
    const output = cub(command);
    check(
      output.includes("kube-prometheus-stack"),
      `AICR promotion dry-run did not name kube-prometheus-stack: ${output.trim()}`,
    );
    staging = inspectPersistentVariant(stagingSpaceSlug);
    check(
      JSON.stringify(persistentUnitState(staging)) === JSON.stringify(before),
      "AICR promotion dry-run changed staging",
    );
    promotionPreview = {
      command: ["cub", ...command],
      result: "pass",
      reportedUnitCount: 1,
      namedApplication: "argocd/kube-prometheus-stack",
      storedDataUnchanged: true,
    };
    cub([
      "unit",
      "update",
      "--space",
      stagingSpaceSlug,
      unitSlug,
      "--upgrade",
      "--change-desc",
      promotionDescription,
    ], { inherit: true });
    staging = inspectPersistentVariant(stagingSpaceSlug);
  }

  ensureIndependentVariantReadme(developmentSpaceSlug);
  ensureIndependentVariantReadme(stagingSpaceSlug);
  base = inspectPersistentVariant(spaceSlug);
  development = inspectPersistentVariant(developmentSpaceSlug);
  staging = inspectPersistentVariant(stagingSpaceSlug);
  verifyPersistentVariant(base, {
    variant: baseVariantSlug,
    environment: "",
    upstreamSpaceId: "",
    fromLinks: 0,
    expectedDocs: baseDocs,
  });
  verifyPersistentVariant(development, {
    variant: "development",
    environment: "Development",
    upstreamSpaceId: base.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });
  verifyPersistentVariant(staging, {
    variant: "staging",
    environment: "Staging",
    upstreamSpaceId: development.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });
  check(
    staging.configuration.upstreamRevision
      === development.configuration.headRevision
      && staging.upgradableUnitCount === 0,
    "persistent AICR staging has not caught up with development",
  );
  check(changePreview, "AICR development preview evidence is missing");
  check(promotionPreview, "AICR promotion preview evidence is missing");

  const developmentRevision = findPersistentRevision(
    development.revisions,
    (revision) =>
      revision.Source === "Invoke"
      && revision.Description?.includes("existing Secret"),
    "AICR development Secret revision",
  );
  const stagingRevision = findPersistentRevision(
    staging.revisions,
    (revision) =>
      revision.Source === "UpgradeUnit"
      && revision.Description === promotionDescription,
    "AICR staging promotion revision",
  );
  const policy = readYaml(policyPath);

  return {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "VariantReadinessReceipt",
    metadata: {
      name: `${componentSlug}-${versionSlug}-staging`,
    },
    spec: {
      checkedAt: new Date().toISOString(),
      organization: expectedOrg,
      source: {
        sourcePackage: {
          reference: publicSourceRef,
          digest: sourceArtifact.portableDigest,
          anonymousPull: "pass",
        },
        literalConfiguration: {
          reference: publicConfigRef,
          digest: configArtifact.digest,
          anonymousPull: "pass",
        },
        configHubUploadReceipt: relative(repoRoot, uploadReceiptPath)
          .replaceAll("\\", "/"),
      },
      chain: {
        base: persistentVariantRecord(base),
        development: persistentVariantRecord(development),
        staging: persistentVariantRecord(staging),
      },
      change: {
        resource:
          "argoproj.io/v1alpha1/Application argocd/kube-prometheus-stack",
        path: "spec.source.helm.values.grafana",
        from: "grafana.adminPassword",
        to: "grafana.admin.existingSecret",
        requiredSecret: "monitoring/aicr-grafana-admin",
        changedApplicationCount: 1,
        preview: changePreview,
        revision: persistentRevisionRecord(developmentRevision),
      },
      promotion: {
        path: "base -> development -> staging",
        scope: `configuration Unit ${unitSlug}`,
        preview: promotionPreview,
        result: "pass",
        stagingRevision: persistentRevisionRecord(stagingRevision),
        upstreamRevisionMatched: true,
        pendingAfter: 0,
        stagingMatchesDevelopment: true,
      },
      policy: {
        profile: policy.metadata.name,
        filter: approvalRequiredFilterRef,
        checks: expectedPersistentCheckSlugs(),
        approvalGate,
        approvalRequiredOnEverySpace: true,
      },
      documentation: {
        oneReadmePerSpace: true,
        readmesIndependentOfConfigurationLinks: true,
        promotionScope:
          "The configuration Unit is promoted by itself so each Space keeps its own README.",
      },
      limits: [
        "The target must provide monitoring/aicr-grafana-admin with the expected user and password keys.",
        "This receipt proves stored configuration, policy assignment, one development change, and one promotion. It does not prove Argo CD reconciliation or GPU workload health.",
        `This changes one AICR v${version} bundle. It does not prove an AICR package-version upgrade.`,
      ],
    },
    status: {
      result: "pass",
      publicOci: "pass",
      baseVariant: "pass",
      developmentChange: "pass",
      promotionPreview: "pass",
      promotion: "pass",
      approvalRequired: "pass",
      claim: "ConfigHub kept the public AICR configuration as an unchanged base, changed one Application in development to use an existing Secret, and promoted that exact reviewed result to staging.",
    },
  };
}

// The retained VariantReadinessReceipt above is historical Trigger evidence.
// This current path assumes that chain already exists, then proves one native
// ChangeOrder across development, staging, and production without rewriting it.
function syncCurrentV020PersistentPromotion(uploadReceipt, versions) {
  const records = currentPersistentRecords();
  assertCurrentPersistentShape(records);
  const componentID = records.development.space.ComponentID;
  const runSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const workflowSlug = `aicr-persistent-review-${runSuffix}`;
  const orderSlug = `aicr-persistent-review-${runSuffix}`;
  const workflowDocument = {
    Stages: [
      { Name: "staging", WhereSpace: `SpaceID = '${records.staging.space.SpaceID}'` },
      { Name: "production", WhereSpace: `SpaceID = '${records.production.space.SpaceID}'`, ReleasePrerequisites: ["review"] },
    ],
    AttestationPrerequisites: [{
      Name: "review", Type: "Approval", Count: 1, AllowAuthors: true, IgnoreFail: false,
    }],
  };
  const workflowCommand = ["cub", "changeworkflow", "create", "--space", developmentSpaceSlug,
    workflowSlug, "--from-stdin", "--quiet"];
  cubText(workflowCommand.slice(1), `${JSON.stringify(workflowDocument)}\n`);
  const workflow = cubJson([
    "changeworkflow", "get", "--space", developmentSpaceSlug, workflowSlug, "-o", "json",
  ]).ChangeWorkflow;
  assertCurrentPersistentWorkflow(workflow, records, workflowSlug);

  const componentBefore = cubJson(["component", "get", componentSlug, "-o", "json"]).Component;
  check(componentBefore?.ComponentID === componentID,
    "AICR persistent component readback differs from the variant chain");
  cub([
    "component", "update", "--patch", componentSlug, "--change-workflow-required",
    "--allowed-change-workflow", `${developmentSpaceSlug}/${workflowSlug}`, "--quiet",
  ]);
  const component = cubJson(["component", "get", componentSlug, "-o", "json"]).Component;
  check(component?.ComponentID === componentID && component.ChangeWorkflowRequired === true
    && (component.AllowedChangeWorkflowIDs ?? []).includes(workflow.ChangeWorkflowID),
  "AICR persistent Component did not retain the native ChangeWorkflow binding");

  const changeOrderCommand = ["cub", "changeorder", "create", "--space", developmentSpaceSlug,
    orderSlug, "--component", componentID, "--in-scope-space",
    `${records.staging.space.SpaceID},${records.production.space.SpaceID}`,
    "--change-workflow", `${developmentSpaceSlug}/${workflowSlug}`,
    "--description", "Review the AICR Grafana Secret promotion across staging and production", "--quiet"];
  cub(changeOrderCommand.slice(1));
  const changeOrder = cubJson([
    "changeorder", "get", "--space", developmentSpaceSlug, orderSlug, "-o", "json",
  ]).ChangeOrder;
  assertCurrentPersistentChangeOrder(changeOrder, workflow, records);
  const revision = `ChangeOrder:${changeOrder.ChangeOrderID}`;
  const developmentSubjects = currentChangeOrderSubjects(records.development, changeOrder.ChangeOrderID);
  const stagingPromotion = promoteCurrentPersistentDestination(records.staging, revision, developmentSpaceSlug, orderSlug);
  const productionPromotion = promoteCurrentPersistentDestination(records.production, revision, developmentSpaceSlug, orderSlug);
  const current = currentPersistentRecords();
  assertCurrentPersistentShape(current);
  const stagingSubjects = currentChangeOrderSubjects(current.staging, changeOrder.ChangeOrderID);
  const productionSubjects = currentChangeOrderSubjects(current.production, changeOrder.ChangeOrderID);

  const refusalCommand = ["cub", "release", "publish", "--revision", revision, productionSpaceSlug, "-o", "json"];
  const refused = cubResult(refusalCommand.slice(1), { allowFailure: true });
  const refusal = `${refused.stdout ?? ""}\n${refused.stderr ?? ""}`;
  check(refused.status !== 0 && /requires review: 1 Approval attestation\(s\)/.test(refusal),
    `the persistent ChangeWorkflow did not refuse the unapproved production release: ${refusal}`);
  const approvalCommand = ["cub", "variant", "approve", productionSpaceSlug,
    "--change-order", changeOrder.ChangeOrderID, "--stage", "production", "--all", "-o", "json"];
  const approved = cubJson(approvalCommand.slice(1));
  const approval = currentPromotionApprovalSubjects(approved, current.production, productionSubjects);
  check(approval.attestation?.AttestationID && approval.attestation.Type === "Approval"
    && approval.attestation.Result === "Pass"
    && approval.attestation.ChangeOrderID === changeOrder.ChangeOrderID,
  "persistent variant approval did not return a passing ChangeOrder attestation");
  const attestation = cubJson(["attestation", "get", approval.attestation.AttestationID, "-o", "json"]).Attestation;
  check(attestation?.AttestationID === approval.attestation.AttestationID
    && attestation.ChangeOrderID === changeOrder.ChangeOrderID,
  "persistent Approval attestation did not read back");
  const observations = observeCurrentPromotionSubjects(current.production, productionSubjects, attestation.AttestationID);
  const releaseCommand = ["cub", "release", "publish", "--revision", revision,
    "--label", "SourceType=aicr", "--label", `SourceVersion=${version}`, productionSpaceSlug, "-o", "json"];
  const published = cubJson(releaseCommand.slice(1));
  const release = published.Release ?? published;
  check(/^sha256:[0-9a-f]{64}$/.test(release?.ManifestDigest ?? "") && release.UnitCount === 2,
    "persistent ChangeOrder release did not contain exactly configuration and README Units");

  return {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "AicrCurrentPersistentPromotionReceipt",
    metadata: { name: `${componentSlug}-${versionSlug}-current-persistent-approval` },
    spec: {
      model: currentPromotionModel, organization: expectedOrg, verifiedAt: new Date().toISOString(),
      execution: { cub: versions },
      source: { reference: uploadReceipt.spec.source.reference, digest: uploadReceipt.spec.source.digest },
      component: { id: componentID, slug: componentSlug, changeWorkflowRequired: true, workflowID: workflow.ChangeWorkflowID },
      workflow: { id: workflow.ChangeWorkflowID, slug: workflowSlug, space: developmentSpaceSlug,
        stages: ["staging", "production"], productionReleasePrerequisite: "review", command: workflowCommand },
      changeOrder: { id: changeOrder.ChangeOrderID, slug: orderSlug, endTagID: changeOrder.EndTagID,
        revision, sourceSpaceID: current.development.space.SpaceID,
        scopeSpaceIDs: [current.staging.space.SpaceID, current.production.space.SpaceID].sort(), command: changeOrderCommand },
      chain: currentPersistentChainRecord(current),
      subjects: { development: developmentSubjects, staging: stagingSubjects, production: productionSubjects },
      promotion: { staging: stagingPromotion, production: productionPromotion },
      beforeApproval: { result: "blocked", authority: "ChangeWorkflow.ReleasePrerequisite", command: refusalCommand, message: refusal },
      approval: { attestationID: attestation.AttestationID, changeOrderID: attestation.ChangeOrderID,
        subjects: approval.subjects, observations, command: approvalCommand },
      release: { id: release.ReleaseID, manifestDigest: release.ManifestDigest, bundleDigest: release.Digest,
        unitCount: release.UnitCount,
        revision, command: releaseCommand },
    },
    status: {
      result: "pass", nativeChangeOrder: "pass", stagingPromotion: "pass", productionPromotion: "pass",
      productionRelease: "pass", configurationApplied: "not-run",
      claim: "ConfigHub bound the existing AICR development, staging, and production chain to one native ChangeOrder, selected configuration and README revisions in every Space, refused the unapproved production release, then approved and published the exact two-Unit production boundary.",
      limits: [
        "This current receipt is separate from the retained historical VariantReadinessReceipt and Trigger receipt.",
        "The current proof observes the existing persistent chain. It does not recreate the historical development change.",
        "No configuration was sent to Kubernetes, and it does not prove Argo CD reconciliation or GPU workload health.",
      ],
    },
  };
}

function currentPersistentRecords() {
  return {
    base: inspectPersistentVariant(spaceSlug),
    development: inspectPersistentVariant(developmentSpaceSlug),
    staging: inspectPersistentVariant(stagingSpaceSlug),
    production: inspectPersistentVariant(productionSpaceSlug),
  };
}

function assertCurrentPersistentShape(records) {
  const changedDocs = currentPersistentExpectedDocs ?? withGrafanaSecret(sourceApplicationDocs());
  const base = records.base;
  check(base?.space?.Labels?.Variant === baseVariantSlug
    && !base.space.Annotations?.UpstreamSpaceID,
  "base AICR variant does not retain its exact Variant and root identity");
  for (const [name, expected] of [["development", "Development"], ["staging", "Staging"], ["production", "Prod"]]) {
    const record = records[name];
    check(record.space.Labels?.Environment === expected
      && record.configuration.fromLinkIds.length === 1 && record.readme.fromLinkIds.length === 0
      && canonicalDocs(record.docs) === canonicalDocs(changedDocs)
      && typeof record.space.ComponentID === "string" && record.space.ComponentID.length > 0
      && typeof record.configuration.headRevisionId === "string" && typeof record.readme.headRevisionId === "string",
    `${name} does not retain the current AICR configuration and README identity contract`);
  }
  check(records.development.space.ComponentID === records.staging.space.ComponentID
    && records.staging.space.ComponentID === records.production.space.ComponentID,
  "persistent AICR Component binding changed");
  check(records.development.space.Labels?.Variant === "development"
    && records.development.space.Annotations?.UpstreamSpaceID === base.space.SpaceID
    && records.staging.space.Labels?.Variant === "staging"
    && records.staging.space.Annotations?.UpstreamSpaceID === records.development.space.SpaceID
    && records.production.space.Labels?.Variant === "production"
    && records.production.space.Annotations?.UpstreamSpaceID === records.staging.space.SpaceID,
  "persistent AICR Variant and UpstreamSpaceID chain differs from the reviewed base to production identity");
}

function assertCurrentPersistentWorkflow(workflow, records, slug) {
  const stages = workflow?.Stages ?? [];
  const prerequisite = workflow?.AttestationPrerequisites?.[0];
  const staging = stages.find((stage) => stage.Name === "staging");
  const production = stages.find((stage) => stage.Name === "production");
  check(typeof workflow?.ChangeWorkflowID === "string" && workflow.Slug === slug && stages.length === 2
    && staging?.WhereSpace === `SpaceID = '${records.staging.space.SpaceID}'`
    && production?.WhereSpace === `SpaceID = '${records.production.space.SpaceID}'`
    && sameStringSet(production?.ReleasePrerequisites ?? [], ["review"])
    && workflow.AttestationPrerequisites?.length === 1 && prerequisite?.Name === "review"
    && prerequisite.Type === "Approval" && prerequisite.Count === 1
    && prerequisite.AllowAuthors === true && (prerequisite.IgnoreFail ?? false) === false,
  "persistent ChangeWorkflow differs from its reviewed staging and production contract");
}

function assertCurrentPersistentChangeOrder(changeOrder, workflow, records) {
  check(typeof changeOrder?.ChangeOrderID === "string" && typeof changeOrder.EndTagID === "string"
    && changeOrder.ChangeWorkflowID === workflow.ChangeWorkflowID
    && changeOrder.ComponentID === records.development.space.ComponentID
    && sameStringSet(changeOrder.InScopeSpaceIDs ?? [], [records.staging.space.SpaceID, records.production.space.SpaceID]),
  "persistent ChangeOrder does not bind the native workflow, Component, staging, and production Spaces");
}

function currentChangeOrderSubjects(record, changeOrderID) {
  const units = [
    { slug: unitSlug, ...record.configuration },
    { slug: readmeSlug, ...record.readme },
  ];
  return units.map((unit) => {
    const rows = cubJson(["revision", "list", "--space", record.slug, unit.slug,
      "--change-order", changeOrderID, "-o", "json"]).map((row) => row.Revision ?? row);
    check(rows.length === 1, `${record.slug}/${unit.slug}: ChangeOrder must select exactly one revision`);
    const revision = rows[0];
    check(revision?.UnitID === unit.id && revision.RevisionID === unit.headRevisionId
      && Number(revision.RevisionNum) === unit.headRevision && revision.DataHash === unit.dataHash,
    `${record.slug}/${unit.slug}: ChangeOrder revision differs from the exact Unit head`);
    return { unitID: unit.id, slug: unit.slug, revisionID: revision.RevisionID,
      revisionNum: Number(revision.RevisionNum), dataHash: revision.DataHash };
  });
}

function promoteCurrentPersistentDestination(record, revision, sourceSpace, orderSlug) {
  const args = ["variant", "promote", record.slug, "--change-order", `${sourceSpace}/${orderSlug}`];
  cub([...args, "--dry-run", "-o", "mutations"]);
  cub(args);
  return { space: record.slug, command: ["cub", ...args], result: "pass" };
}

function currentPromotionApprovalSubjects(result, record, expected) {
  check(Array.isArray(result?.Spaces) && result.Spaces.length === 1,
    "persistent variant approval did not select exactly one production Space");
  const row = result.Spaces[0];
  check(row.SpaceSlug === record.slug && row.SpaceID === record.space.SpaceID && !row.Error
    && Array.isArray(row.Subjects) && (!Object.hasOwn(row, "SkippedUnits")
      || Array.isArray(row.SkippedUnits) && row.SkippedUnits.length === 0),
  "persistent variant approval returned a different Space, an error, or skipped Units");
  const subjects = row.Subjects.map((subject) => ({ unitID: subject.UnitID, revisionID: subject.RevisionID,
    revisionNum: Number(subject.RevisionNum) }));
  const normalize = (rows) => rows.map((subject) => `${subject.unitID}:${subject.revisionID}:${subject.revisionNum}`).sort();
  check(JSON.stringify(normalize(subjects)) === JSON.stringify(normalize(expected)),
    "persistent variant approval subjects differ from the exact production ChangeOrder revisions");
  return { subjects, attestation: row.Attestation ?? null };
}

function observeCurrentPromotionSubjects(record, subjects, attestationID) {
  const attestations = cubJson(["attestation", "list", "--space", record.slug, "-o", "json"]);
  return subjects.map((subject) => {
    const unit = subject.slug === unitSlug ? record.configuration : record.readme;
    const revision = cubJson(["revision", "get", subject.slug, String(subject.revisionNum),
      "--space", record.slug, "-o", "json"]);
    const observed = observeApprovalAttestations({ UnitID: unit.id, SpaceID: record.space.SpaceID,
      Slug: subject.slug, DataHash: unit.dataHash, HeadRevisionNum: unit.headRevision }, revision, attestations);
    check(observed.revisionID === subject.revisionID && observed.attestationIDs.includes(attestationID),
      `${record.slug}/${subject.slug}: production Approval is not active on the exact ChangeOrder revision`);
    return { ...subject, dataHash: unit.dataHash, attestationIDs: observed.attestationIDs };
  });
}

function currentPersistentChainRecord(records) {
  return Object.fromEntries(Object.entries(records).map(([name, record]) => [name, {
    space: record.slug, id: record.space.SpaceID, componentID: record.space.ComponentID,
    variant: record.space.Labels?.Variant ?? "",
    upstreamSpaceID: record.space.Annotations?.UpstreamSpaceID ?? "",
    configuration: record.configuration, readme: record.readme,
  }]));
}

function verifyCurrentV020PromotionReceipt(receipt, uploadReceipt) {
  check(receipt?.kind === "AicrCurrentPersistentPromotionReceipt"
    && receipt.spec?.model === currentPromotionModel && receipt.spec.organization === expectedOrg
    && receipt.spec?.execution?.cub?.client === "v0.6.2" && receipt.spec.execution.cub.server === "v0.6.2"
    && receipt.spec?.source?.reference === uploadReceipt.spec.source.reference
    && receipt.spec.source.digest === uploadReceipt.spec.source.digest
    && receipt.status?.result === "pass" && receipt.status?.nativeChangeOrder === "pass"
    && receipt.status?.productionRelease === "pass",
  "current persistent AICR receipt identity or result changed");
  const chain = receipt.spec?.chain;
  const subjects = receipt.spec?.subjects;
  check(chain?.base?.space === spaceSlug && chain.base.id && chain.base.variant === baseVariantSlug
    && chain.base.upstreamSpaceID === "",
  "current persistent receipt lacks the exact base Variant identity");
  for (const [name, slug, variant, upstream] of [["development", developmentSpaceSlug, "development", chain.base.id], ["staging", stagingSpaceSlug, "staging", chain.development?.id], ["production", productionSpaceSlug, "production", chain.staging?.id]]) {
    const record = chain?.[name];
    const rows = subjects?.[name];
    check(record?.space === slug && typeof record.id === "string" && typeof record.componentID === "string"
      && record.variant === variant && record.upstreamSpaceID === upstream
      && record.configuration?.headRevisionId && record.readme?.headRevisionId
      && Array.isArray(rows) && rows.length === 2
      && new Set(rows.map((row) => row.unitID)).size === 2,
    `${name}: current persistent receipt lacks exact configuration and README subjects`);
    for (const [unit, label] of [[record.configuration, unitSlug], [record.readme, readmeSlug]]) {
      const row = rows.find((subject) => subject.unitID === unit.id);
      check(row?.slug === label && row.revisionID === unit.headRevisionId
        && row.revisionNum === unit.headRevision && row.dataHash === unit.dataHash,
      `${name}/${label}: current persistent receipt subject differs from its exact head`);
    }
  }
  const workflow = receipt.spec?.workflow;
  const order = receipt.spec?.changeOrder;
  check(receipt.spec?.component?.id === chain.development.componentID
    && receipt.spec.component.changeWorkflowRequired === true
    && workflow?.id === receipt.spec.component.workflowID && workflow.stages?.join(",") === "staging,production"
    && workflow.productionReleasePrerequisite === "review"
    && order?.revision === `ChangeOrder:${order.id}` && order.sourceSpaceID === chain.development.id
    && sameStringSet(order.scopeSpaceIDs ?? [], [chain.staging.id, chain.production.id]),
  "current persistent receipt workflow, Component, or ChangeOrder scope changed");
  check(receipt.spec?.beforeApproval?.result === "blocked"
    && receipt.spec.beforeApproval.authority === "ChangeWorkflow.ReleasePrerequisite"
    && /requires review: 1 Approval attestation\(s\)/.test(receipt.spec.beforeApproval.message ?? ""),
  "current persistent receipt lacks the specific pre-Approval release refusal");
  const approval = receipt.spec?.approval;
  check(approval?.changeOrderID === order.id && typeof approval.attestationID === "string"
    && Array.isArray(approval.subjects) && approval.subjects.length === 2
    && Array.isArray(approval.observations) && approval.observations.length === 2
    && JSON.stringify(approval.subjects) === JSON.stringify(subjects.production.map((row) => ({
      unitID: row.unitID, revisionID: row.revisionID, revisionNum: row.revisionNum,
    }))),
  "current persistent receipt Approval does not cover both exact production subjects");
  check(receipt.spec?.release?.revision === order.revision && typeof receipt.spec.release.id === "string"
    && receipt.spec.release.unitCount === 2
    && /^sha256:[0-9a-f]{64}$/.test(receipt.spec.release.manifestDigest ?? "")
    && /^sha256:[0-9a-f]{64}$/.test(receipt.spec.release.bundleDigest ?? ""),
  "current persistent receipt release is not the exact two-Unit ChangeOrder boundary");
  check(!/ApplyGates|ApprovedBy/.test(JSON.stringify(receipt)),
    "current persistent receipt contains retired per-Unit approval evidence");
}

function verifyCurrentV020PromotionLive(receipt, uploadReceipt) {
  const records = currentPersistentRecords();
  assertCurrentPersistentShape(records);
  const chain = currentPersistentChainRecord(records);
  check(JSON.stringify(chain) === JSON.stringify(receipt.spec.chain),
    "live persistent AICR chain differs from the current receipt");
  const workflow = cubJson(["changeworkflow", "get", "--space", developmentSpaceSlug,
    receipt.spec.workflow.slug, "-o", "json"]).ChangeWorkflow;
  assertCurrentPersistentWorkflow(workflow, records, receipt.spec.workflow.slug);
  check(workflow.ChangeWorkflowID === receipt.spec.workflow.id,
    "live persistent ChangeWorkflow ID differs from the receipt");
  const component = cubJson(["component", "get", componentSlug, "-o", "json"]).Component;
  check(component?.ComponentID === receipt.spec.component.id
    && component.ChangeWorkflowRequired === true
    && (component.AllowedChangeWorkflowIDs ?? []).includes(workflow.ChangeWorkflowID),
  "live AICR Component binding does not retain the receipt's required ChangeWorkflow");
  const order = cubJson(["changeorder", "get", "--space", developmentSpaceSlug,
    receipt.spec.changeOrder.slug, "-o", "json"]).ChangeOrder;
  assertCurrentPersistentChangeOrder(order, workflow, records);
  check(order.ChangeOrderID === receipt.spec.changeOrder.id && order.EndTagID === receipt.spec.changeOrder.endTagID,
    "live persistent ChangeOrder differs from the receipt");
  for (const name of ["development", "staging", "production"]) {
    const subjects = currentChangeOrderSubjects(records[name], order.ChangeOrderID);
    check(JSON.stringify(subjects) === JSON.stringify(receipt.spec.subjects[name]),
      `${name}: live ChangeOrder subjects differ from the current receipt`);
  }
  const observed = observeCurrentPromotionSubjects(records.production, receipt.spec.subjects.production,
    receipt.spec.approval.attestationID);
  check(JSON.stringify(observed) === JSON.stringify(receipt.spec.approval.observations),
    "live persistent Approval observations differ from the current receipt");
  const published = cubJson(["release", "get", "--space", productionSpaceSlug,
    receipt.spec.release.id, "-o", "json"]);
  const release = published.Release ?? published;
  check(release?.ReleaseID === receipt.spec.release.id
    && release.ManifestDigest === receipt.spec.release.manifestDigest
    && release.Digest === receipt.spec.release.bundleDigest
    && release.UnitCount === 2,
  "live persistent Release ID, digest, or two-Unit boundary differs from the current receipt");
}

function selfTestCurrentPromotionBoundaries() {
  const expectFailure = (run, pattern) => {
    let error;
    try { run(); } catch (caught) { error = caught; }
    check(pattern.test(error?.message ?? ""), `persistent self-test expected ${pattern}, got ${error?.message ?? "no failure"}`);
  };
  const upload = { spec: { source: { reference: configRef, digest: `sha256:${"a".repeat(64)}` } } };
  const fakeDocs = withGrafanaSecret(sourceApplicationDocs());
  const run = (scenario = {}) => {
    const fake = fakeCurrentPromotionCli(scenario);
    commandRunner = fake.run;
    persistentDocsReader = () => fakeDocs;
    currentPersistentExpectedDocs = fakeDocs;
    try {
      const receipt = syncCurrentV020PersistentPromotion(upload, { client: "v0.6.2", server: "v0.6.2" });
      verifyCurrentV020PromotionReceipt(receipt, upload);
      verifyCurrentV020PromotionLive(receipt, upload);
      return { receipt, calls: fake.calls, fake };
    } finally {
      commandRunner = null;
      persistentDocsReader = null;
      currentPersistentExpectedDocs = null;
    }
  };
  const passed = run();
  check(passed.calls.filter((args) => args[0] === "variant" && args[1] === "promote").length === 4
    && passed.calls.filter((args) => args[0] === "release" && args[1] === "publish").length === 2
    && passed.calls.some((args) => args[0] === "component" && args[1] === "update"),
  "persistent self-test did not exercise staged promotion, required approval, and publication");
  for (const shape of ["missing", "extra", "wrong"]) {
    expectFailure(() => run({ approvalShape: shape }), /subjects differ/,);
  }
  const unrelatedRefusal = fakeCurrentPromotionCli({ refusal: "network unavailable" });
  commandRunner = unrelatedRefusal.run;
  persistentDocsReader = () => fakeDocs;
  currentPersistentExpectedDocs = fakeDocs;
  try {
    expectFailure(() => syncCurrentV020PersistentPromotion(upload, { client: "v0.6.2", server: "v0.6.2" }), /did not refuse/,);
  } finally {
    commandRunner = null;
    persistentDocsReader = null;
    currentPersistentExpectedDocs = null;
  }
  check(unrelatedRefusal.calls.filter((args) => args[0] === "release" && args[1] === "publish").length === 1
    && !unrelatedRefusal.calls.some((args) => args[0] === "variant" && args[1] === "approve"),
  "persistent self-test accepted an unrelated refusal or attempted approval after it");
  expectFailure(() => run({ upstreamMismatch: true }), /Variant and UpstreamSpaceID chain/,);
  const verifyLiveFailure = (mutate, pattern) => {
    const passedCase = run();
    mutate(passedCase.fake.state);
    commandRunner = passedCase.fake.run;
    persistentDocsReader = () => fakeDocs;
    currentPersistentExpectedDocs = fakeDocs;
    try {
      expectFailure(() => verifyCurrentV020PromotionLive(passedCase.receipt, upload), pattern);
    } finally {
      commandRunner = null;
      persistentDocsReader = null;
      currentPersistentExpectedDocs = null;
    }
  };
  verifyLiveFailure((state) => { state.component.ComponentID = "other-component"; }, /Component binding/);
  verifyLiveFailure((state) => { state.release.Digest = `sha256:${"d".repeat(64)}`; }, /Release ID, digest, or two-Unit boundary/);
}

function fakeCurrentPromotionCli({ approvalShape = "exact", refusal = null, upstreamMismatch = false } = {}) {
  const calls = [];
  const configData = "# source-only fake configuration data\n";
  const spaces = {
    [spaceSlug]: { SpaceID: "base", Slug: spaceSlug, Labels: { Variant: baseVariantSlug }, Annotations: {} },
    [developmentSpaceSlug]: { SpaceID: "development", Slug: developmentSpaceSlug, ComponentID: "component",
      Labels: { Variant: "development", Environment: "Development" }, Annotations: { UpstreamSpaceID: "base" } },
    [stagingSpaceSlug]: { SpaceID: "staging", Slug: stagingSpaceSlug, ComponentID: "component",
      Labels: { Variant: "staging", Environment: "Staging" }, Annotations: { UpstreamSpaceID: upstreamMismatch ? "lookalike-development" : "development" } },
    [productionSpaceSlug]: { SpaceID: "production", Slug: productionSpaceSlug, ComponentID: "component",
      Labels: { Variant: "production", Environment: "Prod" }, Annotations: { UpstreamSpaceID: "staging" } },
  };
  const unitsFor = (slug) => [
    { UnitID: `${spaces[slug].SpaceID}-configuration`, Slug: unitSlug, SpaceSlug: slug,
      DataHash: "config-hash", HeadRevisionID: `${spaces[slug].SpaceID}-configuration-r2`, HeadRevisionNum: 2,
      FromLinkID: slug === spaceSlug ? [] : ["configuration-link"] },
    { UnitID: `${spaces[slug].SpaceID}-readme`, Slug: readmeSlug, SpaceSlug: slug,
      DataHash: "readme-hash", HeadRevisionID: `${spaces[slug].SpaceID}-readme-r3`, HeadRevisionNum: 3, FromLinkID: [] },
  ];
  let workflow = null;
  let order = null;
  let approved = false;
  const attestation = { AttestationID: "approval", ChangeOrderID: "order", SpaceID: "production", Type: "Approval", Result: "Pass" };
  const release = { ReleaseID: "release", ManifestDigest: `sha256:${"b".repeat(64)}`,
    Digest: `sha256:${"c".repeat(64)}`, UnitCount: 2 };
  const component = { ComponentID: "component", Slug: componentSlug, ChangeWorkflowRequired: false, AllowedChangeWorkflowIDs: [] };
  const json = (value) => ({ status: 0, stdout: `${JSON.stringify(value)}\n`, stderr: "" });
  const text = (value = "") => ({ status: 0, stdout: value, stderr: "" });
  const failure = (message) => ({ status: 1, stdout: "", stderr: message });
  const run = (command, rawArgs, { input }) => {
    check(command === "cub", "persistent fake CLI only accepts cub");
    const args = [...rawArgs];
    if (args[0] === "--context") args.splice(0, 2);
    calls.push(args);
    const [group, verb] = args;
    if (group === "space" && verb === "get") return json({ Space: spaces[args[2]], UpgradableUnitCount: 0 });
    if (group === "trigger" && verb === "list") return json([]);
    if (group === "unit" && verb === "list") return json(unitsFor(args[args.indexOf("--space") + 1]).map((Unit) => ({ Unit })));
    if (group === "unit" && verb === "get") {
      const slug = args[args.indexOf("--space") + 1];
      return json({ Unit: unitsFor(slug).find((row) => row.Slug === args[args.length - 3]) });
    }
    if (group === "unit" && verb === "data") return text(configData);
    if (group === "revision" && verb === "list") {
      if (!args.includes("--change-order")) return json([]);
      const slug = args[args.indexOf("--space") + 1];
      const unit = unitsFor(slug).find((row) => row.Slug === args[4]);
      return json([{ Revision: { UnitID: unit.UnitID, RevisionID: unit.HeadRevisionID,
        RevisionNum: unit.HeadRevisionNum, DataHash: unit.DataHash } }]);
    }
    if (group === "revision" && verb === "get") {
      const slug = args[args.indexOf("--space") + 1];
      const unit = unitsFor(slug).find((row) => row.Slug === args[2]);
      return json({ Revision: { UnitID: unit.UnitID, RevisionID: unit.HeadRevisionID,
        RevisionNum: unit.HeadRevisionNum, DataHash: unit.DataHash, Attestations: approved ? { approval: {} } : {} } });
    }
    if (group === "changeworkflow" && verb === "create") {
      workflow = { ...JSON.parse(input), ChangeWorkflowID: "workflow", Slug: args[4] };
      return text();
    }
    if (group === "changeworkflow" && verb === "get") return json({ ChangeWorkflow: workflow });
    if (group === "component" && verb === "get") return json({ Component: component });
    if (group === "component" && verb === "update") {
      component.ChangeWorkflowRequired = true;
      component.AllowedChangeWorkflowIDs = ["workflow"];
      return text();
    }
    if (group === "changeorder" && verb === "create") {
      order = { ChangeOrderID: "order", EndTagID: "end-tag", ChangeWorkflowID: "workflow", ComponentID: "component",
        InScopeSpaceIDs: args[args.indexOf("--in-scope-space") + 1].split(",") };
      return text();
    }
    if (group === "changeorder" && verb === "get") return json({ ChangeOrder: order });
    if (group === "variant" && verb === "promote") return text();
    if (group === "variant" && verb === "approve") {
      approved = true;
      const subjects = unitsFor(productionSpaceSlug).map((unit) => ({ UnitID: unit.UnitID, RevisionID: unit.HeadRevisionID, RevisionNum: unit.HeadRevisionNum }));
      if (approvalShape === "missing") subjects.pop();
      if (approvalShape === "extra") subjects.push({ UnitID: "extra", RevisionID: "extra-r1", RevisionNum: 1 });
      if (approvalShape === "wrong") subjects[1].RevisionID = "wrong-r3";
      return json({ Spaces: [{ SpaceSlug: productionSpaceSlug, SpaceID: "production", Subjects: subjects, Attestation: attestation }] });
    }
    if (group === "attestation" && verb === "get") return json({ Attestation: attestation });
    if (group === "attestation" && verb === "list") return json([attestation]);
    if (group === "release" && verb === "publish") {
      if (!approved) return failure(refusal ?? "requires review: 1 Approval attestation(s)");
      return json({ Release: release });
    }
    if (group === "release" && verb === "get") return json({ Release: release });
    throw new Error(`persistent fake CLI has no response for cub ${args.join(" ")}`);
  };
  return { calls, run, state: { component, release } };
}

function createEnvironmentVariant({ source, slug, variant, environment }) {
  cub([
    "variant",
    "create",
    variant,
    source,
    "--space-pattern",
    `template:${slug}`,
    "--environment",
    environment,
    "--region",
    "demo",
    "--wait",
    "--timeout",
    "10m",
  ], { inherit: true });
}

function ensureV020ChangeOrder() {
  // Historical V0.20 ChangeOrder route retained only for VariantReadinessReceipt.
  // It deliberately has no ChangeWorkflow and is not current approval evidence.
  if (!changeOrderPresent()) {
    cub([
      "changeorder",
      "create",
      "--space",
      developmentSpaceSlug,
      changeOrderSlug,
      "--description",
      "Use an existing Secret for the AICR Grafana administrator",
      "--in-scope-space",
      `${stagingSpaceSlug},${productionSpaceSlug}`,
      "--update-type",
      "UpgradeUnit",
      "--label",
      "SourceType=aicr",
      "--label",
      `SourceVersion=${version}`,
    ], { inherit: true });
  }
  const record = inspectV020ChangeOrder();
  const development = inspectPersistentVariant(developmentSpaceSlug);
  const staging = inspectPersistentVariant(stagingSpaceSlug);
  const production = inspectPersistentVariant(productionSpaceSlug);
  check(record.SpaceID === development.space.SpaceID, "AICR ChangeOrder belongs to a different Space");
  check(record.UpdateType === "UpgradeUnit", "AICR ChangeOrder update type changed");
  check(
    sameStringSet(record.InScopeSpaceIDs ?? [], [
      staging.space.SpaceID,
      production.space.SpaceID,
    ]),
    "AICR ChangeOrder scope changed",
  );
  check(
    typeof record.StartTagID === "string" && typeof record.EndTagID === "string",
    "AICR ChangeOrder does not have immutable start and end Tags",
  );
  return record;
}

function changeOrderPresent() {
  return inspectV020ChangeOrder({ allowMissing: true }) !== null;
}

function inspectV020ChangeOrder({ allowMissing = false } = {}) {
  const result = cubResult([
    "changeorder", "get", "--space", developmentSpaceSlug, changeOrderSlug, "-o", "json",
  ], { allowFailure: true });
  if (result.status !== 0) {
    const diagnostic = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
    if (allowMissing && /not found|404/i.test(diagnostic)) return null;
    check(false, `ConfigHub ChangeOrder read failed: ${diagnostic}`);
  }
  const record = JSON.parse(result.stdout).ChangeOrder;
  check(record, `ConfigHub ChangeOrder ${developmentSpaceSlug}/${changeOrderSlug} is missing`);
  return record;
}

function changeOrderRecord(record) {
  return {
    slug: record.Slug,
    id: record.ChangeOrderID,
    space: developmentSpaceSlug,
    startTagId: record.StartTagID,
    endTagId: record.EndTagID,
    updateType: record.UpdateType,
    whereSpace: record.WhereSpace ?? null,
    inScopeSpaceIds: [...(record.InScopeSpaceIDs ?? [])].sort(),
    resolvedSpaceIds: [...(record.ResolvedSpaceIDs ?? [])].sort(),
    releasedSpaceIds: [...(record.ReleasedSpaceIDs ?? [])].sort(),
    state: record.State,
  };
}

function promoteV020Destination({
  destination,
  expectedBefore,
  expectedAfter,
  description,
  previous,
}) {
  let record = inspectPersistentVariant(destination);
  let preview = previous?.preview ?? null;
  if (canonicalDocs(record.docs) === canonicalDocs(expectedBefore)) {
    const before = persistentUnitState(record);
    const args = [
      "variant",
      "promote",
      destination,
      "--change-order",
      `${developmentSpaceSlug}/${changeOrderSlug}`,
    ];
    const output = cub([...args, "--dry-run", "-o", "mutations"]);
    check(
      output.includes("kube-prometheus-stack") || output.includes(unitSlug),
      `${destination}: ChangeOrder preview did not name the changed configuration`,
    );
    record = inspectPersistentVariant(destination);
    check(
      JSON.stringify(persistentUnitState(record)) === JSON.stringify(before),
      `${destination}: ChangeOrder preview changed stored configuration`,
    );
    preview = {
      command: ["cub", ...args, "--dry-run", "-o", "mutations"],
      result: "pass",
      reportedUnitCount: 1,
      storedDataUnchanged: true,
    };
    cub([...args, "--change-desc", description], { inherit: true });
    record = inspectPersistentVariant(destination);
  }
  check(preview, `${destination}: ChangeOrder preview evidence is missing`);
  check(
    canonicalDocs(record.docs) === canonicalDocs(expectedAfter),
    `${destination}: promoted configuration does not match development`,
  );
  const revision = findPersistentRevision(
    record.revisions,
    (candidate) => candidate.Source === "UpgradeUnit",
    `${destination} ChangeOrder revision`,
  );
  return {
    space: destination,
    preview,
    result: "pass",
    revision: persistentRevisionRecord(revision),
    upstreamRevisionMatched: true,
    pendingAfter: 0,
  };
}

function inspectPersistentVariant(slug) {
  const response = cubJson(["space", "get", slug, "-o", "json"]);
  const space = response.Space;
  const listed = cubJson(["unit", "list", "--space", slug, "-o", "json"])
    .map((item) => item.Unit ?? item);
  const units = listed.map((item) =>
    cubJson(["unit", "get", "--space", slug, item.Slug, "-o", "json"]).Unit
  );
  const configuration = units.find((item) => item.Slug === unitSlug);
  const readme = units.find((item) => item.Slug === readmeSlug);
  check(configuration, `${slug} has no ${unitSlug} Unit`);
  check(readme, `${slug} has no README Unit`);
  const configurationData = storedUnitData(configuration);
  const docs = persistentDocsReader
    ? persistentDocsReader(slug, configurationData)
    : parseDocs(configurationData);
  const revisions = cubJson([
    "revision",
    "list",
    "--space",
    slug,
    unitSlug,
    "-o",
    "json",
  ]).map((item) => item.Revision ?? item);
  return {
    slug,
    space,
    docs,
    upgradableUnitCount: Number(response.UpgradableUnitCount ?? 0),
    configuration: {
      id: configuration.UnitID,
      dataHash: configuration.DataHash,
      headRevisionId: configuration.HeadRevisionID,
      headRevision: Number(configuration.HeadRevisionNum ?? 0),
      upstreamRevision: Number(configuration.UpstreamRevisionNum ?? 0),
      fromLinkIds: configuration.FromLinkID ?? [],
      applyGates: Object.keys(configuration.ApplyGates ?? {}).sort(),
    },
    readme: {
      id: readme.UnitID,
      dataHash: readme.DataHash,
      headRevisionId: readme.HeadRevisionID,
      headRevision: Number(readme.HeadRevisionNum ?? 0),
      fromLinkIds: readme.FromLinkID ?? [],
      applyGates: Object.keys(readme.ApplyGates ?? {}).sort(),
    },
    checkSlugs: selectedPersistentTriggerSlugs(space),
    revisions,
  };
}

function verifyPersistentVariant(record, expected) {
  check(
    record.space.Labels?.Variant === expected.variant,
    `${record.slug} Variant label changed`,
  );
  check(
    String(record.space.Labels?.Environment ?? "") === expected.environment,
    `${record.slug} Environment label changed`,
  );
  check(
    String(record.space.Annotations?.UpstreamSpaceID ?? "")
      === expected.upstreamSpaceId,
    `${record.slug} upstream Space changed`,
  );
  check(
    record.configuration.fromLinkIds.length === expected.fromLinks,
    `${record.slug} configuration link count changed`,
  );
  const allowedReadmeFromLinks = expected.allowedReadmeFromLinks
    ?? [expected.readmeFromLinks ?? 0];
  check(
    allowedReadmeFromLinks.includes(record.readme.fromLinkIds.length),
    `${record.slug} README link count changed`,
  );
  check(record.docs.length === 17, `${record.slug} must contain 17 Applications`);
  check(
    canonicalDocs(record.docs) === canonicalDocs(expected.expectedDocs),
    `${record.slug} contains an unexpected Application change`,
  );
  check(
    sameStringSet(record.checkSlugs, expectedPersistentCheckSlugs()),
    `${record.slug} does not select the expected system-configuration checks`,
  );
  check(
    requiredApprovalCovered(record, expected.allowApprovedRelease),
    `${record.slug} has neither a required approval gate nor a matching approved release`,
  );
}

function requiredApprovalCovered(record, allowApprovedRelease = false) {
  // Historical receipt verifier only. Current promotion verification reads the
  // separate ChangeWorkflow/ChangeOrder receipt and never consults ApplyGates.
  const release = allowApprovedRelease ? approvedReleaseCoverage(record) : null;
  return (
    record.configuration.applyGates.includes(approvalGate)
      || release?.configuration === true
  ) && (
    record.readme.applyGates.includes(approvalGate)
      || release?.readme === true
  );
}

function approvedReleaseCoverage(record) {
  if (!existsSync(releaseReceiptPath)) return false;
  const receipt = readYaml(releaseReceiptPath);
  const usable = receipt.status?.approval === "pass"
    && receipt.status?.releasePublish === "pass"
    && receipt.spec?.space?.slug === record.slug;
  if (!usable) return null;
  return {
    configuration:
      receipt.spec?.approval?.configuration?.id === record.configuration.id
      && receipt.spec.approval.configuration.revision
        === record.configuration.headRevision,
    readme:
      receipt.spec?.approval?.readme?.id === record.readme.id
      && receipt.spec.approval.readme.revision === record.readme.headRevision,
  };
}

function verifyPersistentPromotionReceipt(receipt, uploadReceipt) {
  if (v020Entry) {
    verifyV020PersistentPromotionReceipt(receipt, uploadReceipt);
    return;
  }
  verifyLegacyPersistentPromotionReceipt(receipt, uploadReceipt);
}

function verifyV020PersistentPromotionReceipt(receipt, uploadReceipt) {
  check(
    receipt.kind === "VariantReadinessReceipt"
      && receipt.status?.result === "pass",
    "persistent AICR v0.20.0 promotion receipt is not pass",
  );
  check(
    receipt.spec?.source?.literalConfiguration?.reference === publicConfigRef
      && receipt.spec.source.literalConfiguration.digest === configArtifact.digest
      && receipt.spec.source.literalConfiguration.anonymousPull === "pass"
      && receipt.spec.source.sourcePackage.reference === publicSourceRef
      && receipt.spec.source.sourcePackage.digest === sourceArtifact.portableDigest,
    "persistent AICR v0.20.0 promotion source changed",
  );
  const chain = receipt.spec?.chain;
  check(
    chain?.base?.space === spaceSlug
      && chain.base.id === uploadReceipt.spec.space.id
      && chain.development?.space === developmentSpaceSlug
      && chain.development.upstreamSpaceId === chain.base.id
      && chain.staging?.space === stagingSpaceSlug
      && chain.staging.upstreamSpaceId === chain.development.id
      && chain.production?.space === productionSpaceSlug
      && chain.production.upstreamSpaceId === chain.staging.id
      && chain.staging.configurationUnit.upstreamRevision
        === chain.development.configurationUnit.headRevision
      && chain.production.configurationUnit.upstreamRevision
        === chain.staging.configurationUnit.headRevision,
    "persistent AICR v0.20.0 environment chain changed",
  );
  const baseDocs = sourceApplicationDocs();
  const changedDocs = withGrafanaSecret(baseDocs);
  check(
    chain.base.canonicalDataSha256 === hash(canonicalDocs(baseDocs))
      && chain.development.canonicalDataSha256 === hash(canonicalDocs(changedDocs))
      && chain.staging.canonicalDataSha256 === hash(canonicalDocs(changedDocs))
      && chain.production.canonicalDataSha256 === hash(canonicalDocs(changedDocs)),
    "persistent AICR v0.20.0 receipt contains an unexpected Application set",
  );
  for (const record of [
    chain.base,
    chain.development,
    chain.staging,
    chain.production,
  ]) {
    check(
      record.applicationCount === 17
        && record.readmeUnit.fromLinkIds.length === 0
        && sameStringSet(commonCheckSlugs(record.policyChecks), expectedPersistentCheckSlugs())
        && record.applyGates.includes(approvalGate),
      `${record.space} receipt evidence changed`,
    );
  }
  check(
    receipt.spec?.change?.resource
      === "argoproj.io/v1alpha1/Application argocd/kube-prometheus-stack"
      && receipt.spec.change.changedApplicationCount === 1
      && receipt.spec.change.preview?.result === "pass"
      && receipt.spec.change.preview.storedDataUnchanged === true,
    "persistent AICR v0.20.0 development change evidence changed",
  );
  const order = receipt.spec?.changeOrder;
  check(
    order?.slug === changeOrderSlug
      && typeof order.id === "string"
      && typeof order.startTagId === "string"
      && typeof order.endTagId === "string"
      && order.updateType === "UpgradeUnit"
      && sameStringSet(order.inScopeSpaceIds ?? [], [
        chain.staging.id,
        chain.production.id,
      ]),
    "persistent AICR v0.20.0 ChangeOrder evidence changed",
  );
  const destinations = receipt.spec?.promotion?.destinations;
  for (const [name, slug] of [
    ["staging", stagingSpaceSlug],
    ["production", productionSpaceSlug],
  ]) {
    const destination = destinations?.[name];
    check(
      destination?.space === slug
        && destination.preview?.result === "pass"
        && destination.preview.reportedUnitCount === 1
        && destination.preview.storedDataUnchanged === true
        && destination.result === "pass"
        && destination.revision?.source === "UpgradeUnit"
        && destination.upstreamRevisionMatched === true
        && destination.pendingAfter === 0,
      `${slug}: persistent AICR v0.20.0 promotion evidence changed`,
    );
  }
  check(
    receipt.spec?.promotion?.changeOrder
      === `${developmentSpaceSlug}/${changeOrderSlug}`
      && receipt.spec.promotion.result === "pass"
      && receipt.spec.promotion.pendingAfter === 0
      && receipt.spec.promotion.destinationsMatchDevelopment === true,
    "persistent AICR v0.20.0 promotion result changed",
  );
  check(
    receipt.spec?.policy?.profile === "catalog-standard"
      && receipt.spec.policy.filter === approvalRequiredFilterRef
      && receipt.spec.policy.approvalGate === approvalGate
      && receipt.spec.policy.approvalRequiredOnEverySpace === true,
    "persistent AICR v0.20.0 policy evidence changed",
  );
}

function verifyLegacyPersistentPromotionReceipt(receipt, uploadReceipt) {
  check(
    receipt.kind === "VariantReadinessReceipt"
      && receipt.status?.result === "pass",
    "persistent AICR promotion receipt is not pass",
  );
  check(
    receipt.spec?.source?.literalConfiguration?.reference === publicConfigRef
      && receipt.spec.source.literalConfiguration.digest === configArtifact.digest
      && receipt.spec.source.literalConfiguration.anonymousPull === "pass"
      && receipt.spec.source.sourcePackage.reference === publicSourceRef
      && receipt.spec.source.sourcePackage.digest === sourceArtifact.portableDigest,
    "persistent AICR promotion source changed",
  );
  const chain = receipt.spec?.chain;
  check(
    chain?.base?.space === spaceSlug
      && chain.base.id === uploadReceipt.spec.space.id
      && chain.development?.space === developmentSpaceSlug
      && chain.development.upstreamSpaceId === chain.base.id
      && chain.staging?.space === stagingSpaceSlug
      && chain.staging.upstreamSpaceId === chain.development.id
      && chain.staging.configurationUnit.upstreamRevision
        === chain.development.configurationUnit.headRevision,
    "persistent AICR promotion chain changed",
  );
  const baseDocs = sourceApplicationDocs();
  const changedDocs = withGrafanaSecret(baseDocs);
  check(
    chain.base.canonicalDataSha256 === hash(canonicalDocs(baseDocs))
      && chain.development.canonicalDataSha256
        === hash(canonicalDocs(changedDocs))
      && chain.staging.canonicalDataSha256
        === hash(canonicalDocs(changedDocs)),
    "persistent AICR receipt contains an unexpected Application set",
  );
  for (const record of [chain.base, chain.development, chain.staging]) {
    check(
      record.applicationCount === 17
        && record.readmeUnit.fromLinkIds.length === 0
        && sameStringSet(commonCheckSlugs(record.policyChecks), expectedPersistentCheckSlugs())
        && record.applyGates.includes(approvalGate),
      `${record.space} receipt evidence changed`,
    );
  }
  check(
    receipt.spec?.change?.resource
      === "argoproj.io/v1alpha1/Application argocd/kube-prometheus-stack"
      && receipt.spec.change.changedApplicationCount === 1
      && receipt.spec.change.preview?.result === "pass"
      && receipt.spec.change.preview.storedDataUnchanged === true,
    "persistent AICR development change evidence changed",
  );
  check(
    receipt.spec?.promotion?.preview?.result === "pass"
      && receipt.spec.promotion.preview.reportedUnitCount === 1
      && receipt.spec.promotion.preview.storedDataUnchanged === true
      && receipt.spec.promotion.result === "pass"
      && receipt.spec.promotion.stagingRevision?.source === "UpgradeUnit"
      && receipt.spec.promotion.stagingRevision?.description
        === promotionDescription
      && receipt.spec.promotion.upstreamRevisionMatched === true
      && receipt.spec.promotion.pendingAfter === 0
      && receipt.spec.promotion.stagingMatchesDevelopment === true,
    "persistent AICR promotion evidence changed",
  );
  check(
    receipt.spec?.policy?.profile === "catalog-standard"
      && receipt.spec.policy.filter === approvalRequiredFilterRef
      && receipt.spec.policy.approvalGate === approvalGate
      && receipt.spec.policy.approvalRequiredOnEverySpace === true,
    "persistent AICR policy evidence changed",
  );
}

function verifyPersistentPromotionLive(receipt) {
  if (v020Entry) {
    verifyV020PersistentPromotionLive(receipt);
    return;
  }
  verifyLegacyPersistentPromotionLive(receipt);
}

function verifyV020PersistentPromotionLive(receipt) {
  const records = {
    base: inspectPersistentVariant(spaceSlug),
    development: inspectPersistentVariant(developmentSpaceSlug),
    staging: inspectPersistentVariant(stagingSpaceSlug),
    production: inspectPersistentVariant(productionSpaceSlug),
  };
  const baseDocs = sourceApplicationDocs();
  const changedDocs = withGrafanaSecret(baseDocs);
  verifyPersistentVariant(records.base, {
    variant: baseVariantSlug,
    environment: "",
    upstreamSpaceId: "",
    fromLinks: 0,
    expectedDocs: baseDocs,
  });
  verifyPersistentVariant(records.development, {
    variant: "development",
    environment: "Development",
    upstreamSpaceId: records.base.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });
  verifyPersistentVariant(records.staging, {
    variant: "staging",
    environment: "Staging",
    upstreamSpaceId: records.development.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });
  verifyPersistentVariant(records.production, {
    variant: "production",
    environment: "Prod",
    upstreamSpaceId: records.staging.space.SpaceID,
    fromLinks: 1,
    allowApprovedRelease: true,
    expectedDocs: changedDocs,
  });
  for (const key of Object.keys(records)) {
    const live = persistentVariantRecord(records[key]);
    const saved = receipt.spec.chain[key];
    check(
      live.id === saved.id
        && live.configurationUnit.id === saved.configurationUnit.id
        && live.configurationUnit.dataHash === saved.configurationUnit.dataHash
        && live.configurationUnit.headRevision
          === saved.configurationUnit.headRevision
        && live.readmeUnit.id === saved.readmeUnit.id
        && live.readmeUnit.dataHash === saved.readmeUnit.dataHash,
      `${saved.space} drifted from the persistent AICR v0.20.0 receipt`,
    );
  }
  const liveOrder = changeOrderRecord(inspectV020ChangeOrder());
  check(
    liveOrder.id === receipt.spec.changeOrder.id
      && liveOrder.startTagId === receipt.spec.changeOrder.startTagId
      && liveOrder.endTagId === receipt.spec.changeOrder.endTagId,
    "live AICR v0.20.0 ChangeOrder drifted from its receipt",
  );
}

function verifyLegacyPersistentPromotionLive(receipt) {
  const records = {
    base: inspectPersistentVariant(spaceSlug),
    development: inspectPersistentVariant(developmentSpaceSlug),
    staging: inspectPersistentVariant(stagingSpaceSlug),
  };
  const baseDocs = sourceApplicationDocs();
  const changedDocs = withGrafanaSecret(baseDocs);
  verifyPersistentVariant(records.base, {
    variant: baseVariantSlug,
    environment: "",
    upstreamSpaceId: "",
    fromLinks: 0,
    expectedDocs: baseDocs,
  });
  verifyPersistentVariant(records.development, {
    variant: "development",
    environment: "Development",
    upstreamSpaceId: records.base.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });
  verifyPersistentVariant(records.staging, {
    variant: "staging",
    environment: "Staging",
    upstreamSpaceId: records.development.space.SpaceID,
    fromLinks: 1,
    expectedDocs: changedDocs,
  });
  for (const key of Object.keys(records)) {
    const live = persistentVariantRecord(records[key]);
    const saved = receipt.spec.chain[key];
    check(
      live.id === saved.id
        && live.configurationUnit.id === saved.configurationUnit.id
        && live.configurationUnit.dataHash === saved.configurationUnit.dataHash
        && live.configurationUnit.headRevision
          === saved.configurationUnit.headRevision
        && live.readmeUnit.id === saved.readmeUnit.id
        && live.readmeUnit.dataHash === saved.readmeUnit.dataHash,
      `${saved.space} drifted from the persistent AICR receipt`,
    );
  }
}

function ensureIndependentVariantReadme(space) {
  const path = variantReadmeUnitPath(space);
  check(
    existsSync(path),
    `${relative(repoRoot, path)} is missing; run npm run helm-catalog-readmes`,
  );
  const existingResult = cubResult(
    ["unit", "get", "--space", space, readmeSlug, "-o", "json"],
    { allowFailure: true },
  );
  let existing = existingResult.status === 0
    ? JSON.parse(existingResult.stdout).Unit
    : null;
  if (existing && (existing.FromLinkID ?? []).length) {
    cub(["unit", "delete", readmeSlug, "--space", space, "--quiet"]);
    existing = null;
  }
  const source = readFileSync(path, "utf8");
  if (existing && storedUnitData(existing) === source) return;
  cub([
    "unit",
    existing ? "update" : "create",
    "--space",
    space,
    readmeSlug,
    path,
    "--change-desc",
    `Explain ${space}`,
    "--label",
    "helm-expt.confighub.com/readme=true",
    "--label",
    `helm-expt.confighub.com/source-space=${space}`,
    "--quiet",
  ]);
}

function persistentVariantRecord(record) {
  return {
    space: record.slug,
    id: record.space.SpaceID,
    variant: record.space.Labels?.Variant ?? "",
    environment: record.space.Labels?.Environment ?? "",
    upstreamSpaceId: String(record.space.Annotations?.UpstreamSpaceID ?? ""),
    applicationCount: record.docs.length,
    canonicalDataSha256: hash(canonicalDocs(record.docs)),
    configurationUnit: {
      slug: unitSlug,
      id: record.configuration.id,
      dataHash: record.configuration.dataHash,
      headRevision: record.configuration.headRevision,
      upstreamRevision: record.configuration.upstreamRevision,
      fromLinkIds: record.configuration.fromLinkIds,
      applyGates: record.configuration.applyGates,
    },
    readmeUnit: {
      slug: readmeSlug,
      id: record.readme.id,
      dataHash: record.readme.dataHash,
      headRevision: record.readme.headRevision,
      fromLinkIds: record.readme.fromLinkIds,
      applyGates: record.readme.applyGates,
    },
    policyChecks: record.checkSlugs,
    applyGates: [...new Set([
      ...record.configuration.applyGates,
      ...record.readme.applyGates,
    ])].sort(),
    pendingUpstreamChanges: record.upgradableUnitCount,
  };
}

function persistentUnitState(record) {
  return {
    dataHash: record.configuration.dataHash,
    headRevision: record.configuration.headRevision,
    upstreamRevision: record.configuration.upstreamRevision,
  };
}

function withGrafanaSecret(docs) {
  const changed = structuredClone(docs);
  const application = changed.find(
    (doc) =>
      doc.kind === "Application"
      && doc.metadata?.namespace === "argocd"
      && doc.metadata?.name === "kube-prometheus-stack",
  );
  check(application, "AICR kube-prometheus-stack Application is missing");
  const values = String(application.spec?.source?.helm?.values ?? "");
  check(values.includes(oldGrafanaValue), "AICR Grafana password fixture changed");
  application.spec.source.helm.values = values.replace(
    oldGrafanaValue,
    newGrafanaValue,
  );
  return changed;
}

function selectedPersistentTriggerSlugs(space) {
  const selected = new Set(space.TriggerIDs ?? []);
  return cubJson(["trigger", "list", "--space", "platform", "-o", "json"])
    .map((item) => item.Trigger ?? item)
    .filter((item) => selected.has(item.TriggerID))
    .map((item) => item.Slug)
    .sort();
}

function expectedPersistentCheckSlugs() {
  return commonCheckSlugs(readYaml(policyPath).spec.approvalRequired.checks
    .map((item) => item.trigger.split("/").at(-1)));
}

// Approval was a policy check until 2026-09-26, when it moved to workflow
// attestations. A receipt written before that day still lists it, so the
// comparison is made on the common checks. Each record's apply gates are
// checked beside this.
function commonCheckSlugs(slugs) {
  return [...(slugs ?? [])].filter((slug) => slug !== "require-approval").sort();
}

function previousPromotionEvidence() {
  if (!existsSync(promotionReceiptPath)) return null;
  const receipt = readYaml(promotionReceiptPath);
  return receipt.status?.result === "pass" || receipt.spec?.change?.preview?.result === "pass"
    ? receipt
    : null;
}

function writeV020PromotionCheckpoint(preview) {
  if (!v020Entry) return;
  writeYaml(promotionReceiptPath, {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "VariantReadinessReceipt",
    metadata: {
      name: `${componentSlug}-${versionSlug}-production`,
    },
    spec: {
      checkedAt: new Date().toISOString(),
      organization: expectedOrg,
      change: {
        resource:
          "argoproj.io/v1alpha1/Application argocd/kube-prometheus-stack",
        path: "spec.source.helm.values.grafana",
        from: "grafana.adminPassword",
        to: "grafana.admin.existingSecret",
        requiredSecret: "monitoring/aicr-grafana-admin",
        changedApplicationCount: 1,
        preview,
      },
    },
    status: {
      result: "in-progress",
      claim: "The development preview is retained. Environment promotion has not completed.",
    },
  });
}

function persistentRevisionRecord(revision) {
  return {
    id: revision.RevisionID,
    number: Number(revision.RevisionNum),
    source: revision.Source,
    description: revision.Description,
    createdAt: revision.CreatedAt,
  };
}

function findPersistentRevision(revisions, predicate, label) {
  const revision = revisions.find(predicate);
  check(revision, `missing ${label}`);
  return revision;
}

// Configuration data is not a Unit field any more. It is read from the Unit's own
// data endpoint, which `cub unit data` calls, and it comes back as text.
// One Unit for each object. The Units are read in slug order so that two reads
// of the same Space give the same list.
function perUnitStoredState() {
  const space = cubJson(["space", "get", spaceSlug, "-o", "json"]).Space;
  const units = cubJson(["unit", "list", "--space", spaceSlug, "-o", "json"])
    .map((item) => item.Unit)
    .sort((left, right) => (left.Slug < right.Slug ? -1 : 1));
  const storedDocs = units.flatMap((unit) => parseDocs(cub(["unit", "data", "--space", spaceSlug, unit.Slug])));
  return { space, units, storedDocs };
}

function perUnitSlug(doc) {
  return `${doc.metadata?.name}-${String(doc.kind ?? "").toLowerCase()}`;
}

function collectPerUnitUploadReceipt() {
  const { space, units, storedDocs } = perUnitStoredState();
  const sourceDocs = sourceApplicationDocs();
  check(
    canonicalDocs(storedDocs) === canonicalDocs(sourceDocs),
    "the Units stored in ConfigHub differ from the retained Application files",
  );
  check(
    space.Annotations?.ExternalSourceRef === publicConfigRef
      && space.Annotations?.ExternalSourceDigest === configArtifact.digest,
    "the ConfigHub Space does not record the published OCI reference and digest it was uploaded from",
  );
  return {
    apiVersion: "catalog.confighub.com/v1alpha1",
    kind: "ConfigHubUploadReceipt",
    metadata: { name: spaceSlug },
    spec: {
      organization: expectedOrg,
      verifiedAt: new Date().toISOString(),
      layout: "one-unit-per-object",
      command: [
        "cub",
        "variant",
        "upload",
        "--component",
        componentSlug,
        "--variant",
        baseVariantSlug,
        "--space",
        spaceSlug,
        "--space-label",
        "SourceType=aicr",
        "--space-label",
        "ResourceClass=system-configuration",
        "--layer",
        "Platform",
        "--owner",
        "Platform",
        "--change-desc",
        `Upload AICR v${version} Argo application bundle`,
        publicConfigRef,
      ],
      source: {
        reference: publicConfigRef,
        digest: configArtifact.digest,
        renderedObjectCount: sourceDocs.length,
      },
      space: {
        slug: spaceSlug,
        id: space.SpaceID,
        labels: space.Labels,
        externalSource: {
          reference: space.Annotations.ExternalSourceRef,
          manifestDigest: space.Annotations.ExternalSourceDigest,
        },
      },
      units: units.map((unit) => ({
        slug: unit.Slug,
        id: unit.UnitID,
        dataHash: unit.DataHash,
        headRevision: unit.HeadRevisionNum,
        uploadFile: unit.Annotations?.UploadFile ?? "",
        uploadResource: unit.Annotations?.UploadResource ?? "",
      })),
      storedObjectCount: storedDocs.length,
      storedObjectSetSha256: hash(canonicalDocs(storedDocs)),
      provenanceBinding: {
        method: "external-source-annotation-plus-exact-object-comparison",
        ociManifestDigest: configArtifact.digest,
        objectIdentitiesMatched: true,
        note: "The OCI manifest digest and the ConfigHub data hashes identify different records. The exact-object comparison binds them.",
      },
      notRecorded: [
        "a README Unit",
        "an apply policy on the Space",
        "a Target",
        "development, staging, or production variants",
      ],
    },
    status: {
      result: "pass",
      configHubBaseVariantUpload: "pass",
      objectIdentitiesMatched: "pass",
    },
  };
}

// The offline check. It holds the receipt to the retained files, so a receipt
// edited by hand, or a retained file changed after the upload, is refused.
function verifyPerUnitUploadReceipt(receipt) {
  const sourceDocs = sourceApplicationDocs();
  check(receipt?.kind === "ConfigHubUploadReceipt" && receipt.metadata?.name === spaceSlug, "AICR upload receipt names another Space");
  check(receipt.spec?.organization === expectedOrg, "AICR upload receipt names another organization");
  check(receipt.spec?.layout === "one-unit-per-object", "AICR upload receipt does not record the one-Unit-per-object layout");
  check(
    receipt.spec?.source?.reference === publicConfigRef && receipt.spec.source.digest === configArtifact.digest,
    "AICR upload receipt names another OCI reference or digest",
  );
  check(
    receipt.spec?.space?.slug === spaceSlug
      && receipt.spec.space.externalSource?.reference === publicConfigRef
      && receipt.spec.space.externalSource?.manifestDigest === configArtifact.digest
      && receipt.spec.space.labels?.SourceType === "aicr"
      && receipt.spec.space.labels?.ResourceClass === "system-configuration",
    "AICR upload receipt Space record changed",
  );
  const units = receipt.spec?.units ?? [];
  check(
    JSON.stringify(units.map((unit) => unit.slug).sort()) === JSON.stringify(sourceDocs.map(perUnitSlug).sort()),
    "AICR upload receipt does not list one Unit for each retained Application",
  );
  check(
    units.every((unit) => /^[0-9a-f]{64}$/.test(unit.dataHash) && /^[0-9a-f-]{36}$/.test(unit.id)),
    "AICR upload receipt Unit identity or data hash changed shape",
  );
  check(
    receipt.spec.storedObjectCount === sourceDocs.length
      && receipt.spec.storedObjectSetSha256 === hash(canonicalDocs(sourceDocs)),
    "AICR upload receipt object set differs from the retained Application files",
  );
  check(
    receipt.spec?.provenanceBinding?.method === "external-source-annotation-plus-exact-object-comparison"
      && receipt.spec.provenanceBinding.ociManifestDigest === configArtifact.digest
      && receipt.spec.provenanceBinding.objectIdentitiesMatched === true,
    "AICR upload receipt provenance binding changed",
  );
  check(
    receipt.status?.result === "pass"
      && receipt.status.configHubBaseVariantUpload === "pass"
      && receipt.status.objectIdentitiesMatched === "pass",
    "AICR upload receipt is not pass",
  );
  return receipt;
}

// The check that reads ConfigHub. It holds the stored Units to the receipt.
function verifyPerUnitStoredState(receipt) {
  const { space, units, storedDocs } = perUnitStoredState();
  check(space.SpaceID === receipt.spec.space.id, "the ConfigHub Space is not the one the receipt records");
  check(
    JSON.stringify(units.map((unit) => [unit.Slug, unit.UnitID, unit.DataHash]))
      === JSON.stringify(receipt.spec.units.map((unit) => [unit.slug, unit.id, unit.dataHash])),
    "a Unit in ConfigHub differs from the receipt",
  );
  check(
    hash(canonicalDocs(storedDocs)) === receipt.spec.storedObjectSetSha256,
    "the objects stored in ConfigHub differ from the receipt",
  );
}

function storedUnitData(unit) {
  check(unit.SpaceSlug && unit.Slug, "stored Unit identity is missing");
  return cub([
    "unit",
    "data",
    "--space",
    unit.SpaceSlug,
    unit.Slug,
  ]);
}

function spacePresent(space) {
  return cubResult(["space", "get", space, "-o", "json"], {
    allowFailure: true,
  }).status === 0;
}

function sameStringSet(left, right) {
  return JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());
}

function assertOrg() {
  const context = cub(["context", "get"]);
  check(
    context.includes(expectedOrg),
    `refusing to run: cub context does not show organization '${expectedOrg}'`,
  );
}

function stripOci(reference) {
  return reference.replace(/^oci:\/\//, "");
}

function cub(args, { inherit = false } = {}) {
  return run("cub", [...contextArgs(), ...args], { inherit });
}

function cubJson(args) {
  return JSON.parse(cub(args));
}

function cubText(args, input) {
  if (commandRunner) {
    const result = commandRunner("cub", [...contextArgs(), ...args], { input });
    check(result.status === 0, result.stderr || result.stdout);
    return result.stdout;
  }
  const result = spawnSync("cub", [...contextArgs(), ...args], {
    cwd: repoRoot,
    encoding: "utf8",
    input,
    env: { ...process.env, CONFIGHUB_AGENT: "1" },
    maxBuffer: 1024 * 1024 * 200,
  });
  check(result.status === 0, result.stderr || result.stdout);
  return result.stdout;
}

function cubResult(args, { allowFailure = false } = {}) {
  if (commandRunner) {
    const result = commandRunner("cub", [...contextArgs(), ...args], { input: null });
    if (!allowFailure) check(result.status === 0, result.stderr || result.stdout);
    return result;
  }
  const result = spawnSync("cub", [...contextArgs(), ...args], {
    cwd: repoRoot,
    encoding: "utf8",
    env: { ...process.env, CONFIGHUB_AGENT: "1" },
    maxBuffer: 1024 * 1024 * 200,
  });
  if (!allowFailure) check(result.status === 0, result.stderr || result.stdout);
  return result;
}

function contextArgs() {
  return cubContext ? ["--context", cubContext] : [];
}

function run(command, args, { inherit = false } = {}) {
  if (commandRunner) {
    const result = commandRunner(command, args, { input: null });
    check(result.status === 0, result.stderr || result.stdout);
    return result.stdout;
  }
  return execFileSync(command, args, {
    cwd: repoRoot,
    encoding: "utf8",
    env: { ...process.env, CONFIGHUB_AGENT: "1" },
    stdio: inherit ? ["ignore", "inherit", "inherit"] : ["ignore", "pipe", "inherit"],
    maxBuffer: 1024 * 1024 * 200,
  });
}

function listFiles(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

function hash(contents) {
  return createHash("sha256").update(contents).digest("hex");
}
