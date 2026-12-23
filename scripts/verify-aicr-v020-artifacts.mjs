#!/usr/bin/env node

// Verify one retained AICR entry against its own bytes: the source chart and
// its checksums, the two local OCI layouts, a fresh Helm render, the
// flattening verdict, and the hand-authored records beside them.
//
// AICR_ARTIFACTS_VERSION selects the retained version and defaults to 0.20.0.
// What differs between versions (counts, the stage each entry has reached)
// comes from lib/aicr-retained-versions.mjs. Publication and ConfigHub results
// are read from the receipts that exist: an entry with no public receipt must
// say publication has not run, and one with a receipt must match it.

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  check,
  listFiles,
  parseDocs,
  readYaml,
  relativeRepo,
  repoRoot,
  sha256,
} from "./lib/proof-common.mjs";
import {
  placeholderLandings,
  requiredInputFindings,
  runRequiredInputSelfTest,
} from "./lib/aicr-required-inputs.mjs";
import { aicrRetainedVersion } from "./lib/aicr-retained-versions.mjs";
import {
  resolveSourceCatalogImports,
  validateSourceCatalogRecord,
} from "./lib/source-catalog-import.mjs";

const retained = aicrRetainedVersion("AICR_ARTIFACTS_VERSION");
check(
  retained.hasRetainedEntry,
  `AICR ${retained.version} has no hand-retained entry, so AICR_ARTIFACTS_VERSION cannot select it`,
);
const { version, semver } = retained;
const facts = retained.artifacts;
const root = retained.entryRoot;
const selectedVariant = "h100-eks-ubuntu-training-kubeflow";
const sourceRoot = join(root, "argocd-helm-bundle");
const renderedRoot = join(root, "argocd-rendered");
const receipt = readYaml(join(root, "generation-receipt.yaml"));
const flatteningVerdictPath = join(root, "flattening-safety-verdict.yaml");
const platformIndexPath = join(root, "digest-index", "platform-index.json");
const sourceCatalogPath = join(root, "source-catalog", "source-catalog-record.yaml");
const routeIntentPath = join(root, "route-intent.yaml");
const fieldPolicyPath = join(root, "field-policy-assessment.yaml");
const publicReceiptPath = join(root, "public-oci-receipt.yaml");
const publicSummaryPath = join(root, "public-oci-summary.md");
const ociReceiptPath = join(root, "argocd-oci-receipt.yaml");
const uploadReceiptPath = join(root, "confighub-upload-receipt.yaml");
const promotionReceiptPath = join(root, "promotion-readiness-receipt.yaml");
const releaseReceiptPath = join(root, "confighub-release-oci-receipt.yaml");
const expected = receipt.spec?.processing?.transport ?? {};
// An entry with a base-variant record is in the source-catalog import
// registry, and the registry validates its record. An entry that has not
// reached that stage has its record validated directly against the same rules.
if (facts.baseVariantRecord) {
  const sourceCatalogImport = resolveSourceCatalogImports().find(
    (item) => item.baseVariantRecord === facts.baseVariantRecord,
  );
  check(sourceCatalogImport, `AICR ${version} source-catalog import is missing`);
} else {
  validateSourceCatalogRecord(
    readYaml(sourceCatalogPath),
    {
      providerName: "NVIDIA",
      catalogVersion: version,
      catalogDigest: retained.sourceCatalog.catalogDigest,
      selectedSourceVariant: selectedVariant,
    },
    { recordPath: relativeRepo(sourceCatalogPath) },
  );
}

verifySourceChecksums();
verifyBundleRecipes();
verifySourceLayout();
verifyConfigurationLayout();
verifyFreshRender();
verifyFlatteningVerdict();
verifySupportingRecords();
console.log(`verified the AICR ${version} source chart and exact-configuration OCI layouts`);

function readLayout(name, expectedDigest) {
  const layoutRoot = join(root, "oci-layouts", name);
  const index = JSON.parse(readFileSync(join(layoutRoot, "index.json"), "utf8"));
  check(index.manifests?.length === 1, `${name}: expected one tagged manifest`);
  const descriptor = index.manifests[0];
  check(descriptor.digest === expectedDigest, `${name}: layout digest changed`);
  check(
    descriptor.annotations?.["org.opencontainers.image.ref.name"] === semver,
    `${name}: layout tag changed`,
  );
  const manifestPath = join(
    layoutRoot,
    "blobs",
    "sha256",
    descriptor.digest.replace("sha256:", ""),
  );
  const manifestBytes = readFileSync(manifestPath);
  check(`sha256:${sha256(manifestBytes)}` === descriptor.digest, `${name}: manifest blob changed`);
  return {
    layoutRoot,
    manifest: JSON.parse(manifestBytes.toString("utf8")),
  };
}

function verifySourceChecksums() {
  verifyBundleChecksums(sourceRoot, "source chart");
  verifyBundleChecksums(join(root, "flux-bundle"), "Flux bundle");
}

function verifyBundleChecksums(bundleRoot, label) {
  const rows = readChecksumFile(join(bundleRoot, "checksums.txt"));
  const files = listFiles(bundleRoot)
    .filter((path) => relativeRepo(path) !== relativeRepo(join(bundleRoot, "checksums.txt")))
    .map((path) => relativeRepo(path).slice(`${relativeRepo(bundleRoot)}/`.length))
    .sort();
  check(
    JSON.stringify(files) === JSON.stringify([...rows.keys()].sort()),
    `${label} files differ from checksums.txt`,
  );
  for (const [file, digest] of rows) {
    check(
      sha256(readFileSync(join(bundleRoot, file))) === digest,
      `${label} checksum changed: ${file}`,
    );
  }
}

// From v1.0.0 a bundle carries the recipe it was built from and records that
// recipe's digest in bundle-info.yaml. When the generation receipt records
// those digests, hold the retained bytes to them. The bundled recipe can
// differ from the selected recipe, because AICR may leave a component out.
function verifyBundleRecipes() {
  const digests = receipt.spec?.result?.recipeDigests;
  if (!digests) return;
  check(
    digests.selectedRecipe === `sha256:${sha256(readFileSync(join(root, "recipe.yaml")))}`,
    "generation receipt records a different selected recipe digest",
  );
  for (const bundle of ["argocd-helm-bundle", "flux-bundle"]) {
    const bundled = `sha256:${sha256(readFileSync(join(root, bundle, "recipe.yaml")))}`;
    check(bundled === digests.bundledRecipe, `${bundle}/recipe.yaml differs from the recorded bundled recipe digest`);
    check(
      readYaml(join(root, bundle, "bundle-info.yaml")).build?.recipe?.digest === bundled,
      `${bundle}/bundle-info.yaml records a different recipe digest`,
    );
  }
  const selectedNames = (readYaml(join(root, "recipe.yaml")).componentRefs ?? []).map((item) => item.name);
  const bundledNames = (readYaml(join(sourceRoot, "recipe.yaml")).componentRefs ?? []).map((item) => item.name);
  const leftOut = selectedNames.filter((name) => !bundledNames.includes(name)).sort();
  check(
    stableJson(leftOut)
      === stableJson((receipt.spec.result.componentsLeftOutOfBundle ?? []).map((item) => item.name).sort()),
    "generation receipt does not name exactly the components the bundle left out",
  );
  check(
    receipt.spec.result.componentCount === selectedNames.length
      && receipt.spec.result.bundledComponentCount === bundledNames.length,
    "generation receipt component counts differ from the retained recipes",
  );
}

function verifySourceLayout() {
  const expectedDigest = expected.sourcePackage?.digest ?? "";
  check(/^sha256:[0-9a-f]{64}$/.test(expectedDigest), "source package digest is missing");
  const { layoutRoot, manifest } = readLayout("argocd-source", expectedDigest);
  check(
    manifest.config?.mediaType === "application/vnd.cncf.helm.config.v1+json",
    "source package has the wrong Helm config media type",
  );
  check(manifest.layers?.length === 1, "source package must contain one Helm chart layer");
  const layer = manifest.layers[0];
  check(
    layer.mediaType === "application/vnd.cncf.helm.chart.content.v1.tar+gzip",
    "source package has the wrong Helm chart layer type",
  );
  const layerPath = join(
    layoutRoot,
    "blobs",
    "sha256",
    layer.digest.replace("sha256:", ""),
  );
  const layerBytes = readFileSync(layerPath);
  check(`sha256:${sha256(layerBytes)}` === layer.digest, "source package chart layer changed");

  const work = mkdtempSync(join(tmpdir(), `helm-expt-aicr-${retained.slug}-source-`));
  try {
    execFileSync("tar", ["-xzf", layerPath, "-C", work]);
    const extractedRoot = join(work, "aicr-bundle");
    const expectedFiles = listFiles(sourceRoot)
      .map((path) => relativeRepo(path).slice(`${relativeRepo(sourceRoot)}/`.length))
      .sort();
    const actualFiles = listFiles(extractedRoot)
      .map((path) => relativeRepo(path).slice(`${relativeRepo(extractedRoot)}/`.length))
      .sort();
    check(
      JSON.stringify(actualFiles) === JSON.stringify(expectedFiles),
      "the Helm chart OCI file inventory differs from the retained source chart",
    );
    for (const file of expectedFiles) {
      if (file === "Chart.yaml") {
        check(
          stableJson(readYaml(join(extractedRoot, file))) === stableJson(readYaml(join(sourceRoot, file))),
          "the Helm chart OCI carries different chart metadata",
        );
        continue;
      }
      check(
        sha256(readFileSync(join(extractedRoot, file))) === sha256(readFileSync(join(sourceRoot, file))),
        `the Helm chart OCI differs from the retained source chart at ${file}`,
      );
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function verifyConfigurationLayout() {
  const expectedDigest = expected.literalConfiguration?.digest ?? "";
  check(/^sha256:[0-9a-f]{64}$/.test(expectedDigest), "literal configuration digest is missing");
  const { layoutRoot, manifest } = readLayout("argocd-config", expectedDigest);
  check(
    manifest.artifactType === "application/vnd.confighub.kubernetes.config.v1",
    "literal configuration has the wrong artifact type",
  );
  check(
    manifest.layers?.length === facts.renderedApplications,
    `literal configuration must contain ${facts.renderedApplications} YAML layers`,
  );
  const checksums = readChecksumFile(join(renderedRoot, "checksums.txt"));
  const seen = new Set();
  for (const layer of manifest.layers) {
    check(layer.mediaType === "application/yaml", "literal configuration contains a non-YAML layer");
    const title = layer.annotations?.["org.opencontainers.image.title"] ?? "";
    check(checksums.has(title), `literal configuration contains an unexpected layer: ${title}`);
    check(!seen.has(title), `literal configuration repeats ${title}`);
    seen.add(title);
    check(layer.digest === `sha256:${checksums.get(title)}`, `${title}: layer digest differs from checksums.txt`);
    const blob = readFileSync(join(layoutRoot, "blobs", "sha256", layer.digest.replace("sha256:", "")));
    check(sha256(blob) === checksums.get(title), `${title}: layer blob changed`);
    check(
      sha256(blob) === sha256(readFileSync(join(renderedRoot, title))),
      `${title}: OCI layer differs from the retained object file`,
    );
  }
  check(seen.size === checksums.size, "literal configuration omitted a rendered object file");
}

function verifyFreshRender() {
  const work = mkdtempSync(join(tmpdir(), `helm-expt-aicr-${retained.slug}-render-`));
  try {
    execFileSync(
      "helm",
      [
        "template",
        "aicr-argocd",
        sourceRoot,
        "--namespace",
        "argocd",
        "--set",
        "repoURL=oci://europe-west1-docker.pkg.dev/nth-fort-499605-q5/helm-expt/aicr-eks-h100-training-kubeflow",
        "--output-dir",
        work,
      ],
      { stdio: "ignore" },
    );
    const freshRoot = join(work, "aicr-bundle", "templates");
    const retained = applicationSet(join(renderedRoot, "templates"));
    const fresh = applicationSet(freshRoot);
    check(
      stableJson(fresh) === stableJson(retained),
      "a fresh Helm render of the retained source chart differs from the exact configuration",
    );
    const rootApplication = retained.find((doc) => doc.metadata?.name === "aicr-stack");
    check(rootApplication, "the exact configuration has no aicr-stack root Application");
    check(
      rootApplication.spec?.source?.repoURL ===
        "oci://europe-west1-docker.pkg.dev/nth-fort-499605-q5/helm-expt/aicr-eks-h100-training-kubeflow/aicr-bundle",
      "the root Application does not point at the versioned AICR source package",
    );
    check(rootApplication.spec?.source?.targetRevision === semver, "the root Application version changed");
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function verifyFlatteningVerdict() {
  const verdict = readYaml(flatteningVerdictPath);
  const platformIndex = JSON.parse(readFileSync(platformIndexPath, "utf8"));
  const applications = applicationSet(join(renderedRoot, "templates"));
  const nestedApplications = applications
    .filter((doc) => doc.metadata?.name !== "aicr-stack")
    .map((doc) => doc.metadata?.name)
    .sort();
  const waves = new Set(
    applications
      .filter((doc) => doc.metadata?.name !== "aicr-stack")
      .map((doc) => doc.metadata?.annotations?.["argocd.argoproj.io/sync-wave"]),
  );
  check(verdict.kind === "FlatteningSafetyVerdict", "flattening verdict has the wrong kind");
  check(
    verdict.spec?.subject?.upstreamVersion === version,
    "flattening verdict is for a different AICR version",
  );
  check(
    verdict.spec?.subject?.platformDigest === platformIndex.spec?.platformDigest,
    "flattening verdict does not bind the exact platform digest",
  );
  check(
    verdict.spec?.verdict?.lane === "flatten-with-routes",
    "AICR wrapper must retain its ordering route",
  );
  check(
    stableJson(verdict.spec?.componentScope?.referencedCharts ?? [])
      === stableJson(nestedApplications),
    "flattening verdict does not name every nested Application source",
  );
  check(
    waves.size === facts.componentWaves,
    `expected ${facts.componentWaves} distinct component waves, found ${waves.size}`,
  );
  // The verdict's two "absent" findings are claims about the retained bytes.
  check(
    applications.length === facts.renderedApplications
      && applications.every((doc) => doc.apiVersion === "argoproj.io/v1alpha1" && doc.kind === "Application"),
    "the retained set is not exactly the expected Argo CD Applications, so the no-Secret finding does not hold",
  );
  check(
    applications.every((doc) => Object.keys(doc.metadata?.annotations ?? {})
      .every((key) => !key.startsWith("helm.sh/hook") && !key.startsWith("argocd.argoproj.io/hook"))),
    "a retained Application carries a hook annotation, so the no-hook finding does not hold",
  );
  for (const absent of ["wrapper-helm-hooks", "wrapper-secrets"]) {
    check(
      verdict.spec?.dispositions?.some((item) => item.class === absent && item.finding === "absent"),
      `flattening verdict does not record ${absent} as absent`,
    );
  }
  check(
    verdict.spec?.dispositions?.some(
      (item) => item.class === "component-ordering"
        && item.finding === "present"
        && item.companionRequired === relativeRepo(join(root, "route-intent.yaml")),
    ),
    "flattening verdict does not bind component ordering to the route intent",
  );
  check(
    verdict.spec?.dispositions?.some(
      (item) => item.class === "nested-component-sources"
        && item.finding === "present"
        && (facts.nestedSources.gap
          ? item.gap === facts.nestedSources.gap
          : item.evidence?.includes(relativeRepo(routeIntentPath))),
    ),
    "flattening verdict does not name the unfinished nested-source work",
  );
  for (const path of verdict.spec?.provenance?.generatedFrom ?? []) {
    check(existsPath(path), `flattening verdict points at missing ${path}`);
  }
}

function verifySupportingRecords() {
  const sourceCatalog = readYaml(sourceCatalogPath);
  check(
    sourceCatalog.spec?.provider?.name === "NVIDIA"
      && sourceCatalog.spec?.provider?.role === "source-catalog-curator"
      && sourceCatalog.spec?.catalog?.digest === retained.sourceCatalog.catalogDigest
      && sourceCatalog.spec?.selection?.name === selectedVariant
      && sourceCatalog.status?.catalogDigestVerified === true
      && sourceCatalog.status?.selectedVariantReproducible === true
      && sourceCatalog.status?.runtimeProven === false,
    "source catalog record lost its provider, catalog digest, selection, or claim boundary",
  );

  const routeIntent = readYaml(routeIntentPath);
  check(routeIntent.kind === "PlatformRouteIntent", "route intent has the wrong kind");
  check(routeIntent.status?.configurationGenerated === true, "route intent omits the generated configuration");
  check(routeIntent.status?.routesExecuted === false, "route intent must not claim route execution");
  check(routeIntent.status?.runtimeProven === false, "route intent must not claim runtime proof");
  check(
    routeIntent.spec?.routes?.some(
      (route) => route.id === "downstream-chart-lifecycle"
        && route.status === facts.nestedSources.status
        && facts.nestedSources.evidence.every((path) => route.evidence?.includes(path)),
    ),
    facts.nestedSources.evidence.length > 0
      ? "route intent does not link the materialized nested sources and destination resolutions"
      : "route intent does not name the unfinished nested lifecycle work",
  );

  const fieldPolicy = readYaml(fieldPolicyPath);
  check(fieldPolicy.kind === "SourceFieldPolicyAssessment", "field policy assessment has the wrong kind");
  check(fieldPolicy.status?.configPlaneOnly === true, "field policy assessment is not bounded to config-plane work");
  check(fieldPolicy.status?.targetContacted === false, "field policy assessment must not claim target contact");
  check(fieldPolicy.status?.gpuWorkloadRun === false, "field policy assessment must not claim a GPU run");

  check(receipt.status?.generated === true, "generation receipt does not record generation");
  check(receipt.status?.localOciLayoutsVerified === true, "generation receipt does not record local OCI verification");
  check(receipt.status?.upstreamSignatureVerified === true, "generation receipt does not record source signature verification");
  check(receipt.status?.binaryAttestationVerified === true, "generation receipt does not record binary verification");
  check(receipt.status?.sbomAttestationVerified === true, "generation receipt does not record SBOM verification");
  check(
    receipt.spec?.provenance?.verifiedReceipt === retained.provenanceReceipt,
    "generation receipt does not link the provenance receipt",
  );
  check(receipt.spec?.source?.version === version, "generation receipt is for a different AICR version");
  check(receipt.spec?.source?.commit === retained.commit, "generation receipt pins a different AICR commit");
  check(existsPath(receipt.spec.provenance.verifiedReceipt), "linked provenance receipt is missing");
  const published = existsSync(publicReceiptPath);
  check(
    receipt.spec?.processing?.transport?.publicStatus === (published ? "pass" : "not-run"),
    "generation receipt publication status disagrees with the public receipt",
  );
  check(
    receipt.status?.publicOciPublication === (published ? "pass" : "not-run"),
    "generation receipt public OCI result disagrees with the public receipt",
  );
  check(receipt.status?.published === (published ? true : undefined), "generation receipt published flag changed");
  const retainedConfigHubResults = [
    ["configHubUpload", existsSync(uploadReceiptPath)],
    [
      "promotion",
      existsSync(promotionReceiptPath)
        && readYaml(promotionReceiptPath).status?.result === "pass",
    ],
    [
      "configHubReleaseOci",
      existsSync(releaseReceiptPath)
        && readYaml(releaseReceiptPath).status?.result === "pass",
    ],
  ];
  for (const [key, complete] of retainedConfigHubResults) {
    check(
      receipt.status?.[key] === (complete ? "pass" : "not-run"),
      `generation receipt ${key} status disagrees with its retained receipt`,
    );
  }
  for (const key of ["argoCdDelivery", "fluxDelivery", "eksH100Runtime"]) {
    check(receipt.status?.[key] === "not-run", `generation receipt must keep ${key} at not-run`);
  }
  if (published) verifyPublicationRecords();
  verifyRequiredInputs(published);

  verifyRetainedManifest(
    "argocd-source",
    join(root, "local-argocd-source-oci-manifest.json"),
    expected.sourcePackage?.digest,
  );
  verifyRetainedManifest(
    "argocd-config",
    join(root, "local-argocd-config-oci-manifest.json"),
    expected.literalConfiguration?.digest,
  );
}

// A generation input that a version newly requires changes the retained bytes.
// Each one must appear in the recorded bundle commands. An entry must not be
// published while the value of one is neither confirmed nor a recorded
// placeholder, and a recorded placeholder must name every place the rendered
// Applications carry it. The rule lives in lib/aicr-required-inputs.mjs, and
// its refusals are exercised here on every run.
function verifyRequiredInputs(published) {
  runRequiredInputSelfTest();
  const inputs = receipt.spec?.sourceAndIntent?.newRequiredInputs ?? [];
  const applications = inputs.length > 0 ? applicationSet(join(renderedRoot, "templates")) : [];
  const routeIntent = inputs.length > 0 ? readYaml(routeIntentPath) : null;
  for (const input of inputs) {
    const landings = placeholderLandings(applications, input.value);
    for (const finding of requiredInputFindings(input, { published, landings })) check(false, finding);
    check(
      receipt.spec.sourceAndIntent.generationInputs?.[input.input] === input.value,
      `${input.input}: required input value differs from the generation inputs`,
    );
    for (const command of ["bundle", "fluxBundle"]) {
      const words = receipt.spec.commands?.[command] ?? [];
      const index = words.indexOf(input.flag);
      check(
        index !== -1 && words[index + 1] === input.value,
        `${input.input}: the recorded ${command} command does not pass ${input.flag} ${input.value}`,
      );
    }
    if (input.placeholder) {
      check(
        input.placeholder.renderedIn === relativeRepo(join(renderedRoot, "templates")),
        `${input.input}: the placeholder record names a different rendered directory`,
      );
      check(
        routeIntent.spec?.routes?.some(
          (route) => route.id === input.placeholder.route
            && route.status === "recorded-not-run"
            && route.evidence?.includes(relativeRepo(join(root, "generation-receipt.yaml"))),
        ),
        `${input.input}: the route intent has no ${input.placeholder.route} route that is recorded, not run, and bound to the generation receipt`,
      );
    }
  }
}

function verifyPublicationRecords() {
  const source = expected.sourcePackage;
  const configuration = expected.literalConfiguration;
  const publicReceipt = readYaml(publicReceiptPath);
  check(publicReceipt.kind === "PublicOciReceipt", "public OCI receipt has the wrong kind");
  check(publicReceipt.status?.result === "pass", "public OCI receipt is not pass");
  check(publicReceipt.status?.anonymousPull === "pass", "public OCI receipt does not record anonymous pull");
  for (const [name, artifact] of [
    ["sourcePackage", source],
    ["literalConfiguration", configuration],
  ]) {
    const observed = publicReceipt.spec?.artifacts?.[name];
    check(observed?.reference === artifact?.publicTarget, `${name}: public reference changed`);
    check(observed?.digest === artifact?.digest, `${name}: public digest changed`);
    check(observed?.authenticatedPush === "pass", `${name}: authenticated push is not pass`);
    check(observed?.anonymousPull === "pass", `${name}: anonymous pull is not pass`);
  }
  check(existsSync(publicSummaryPath), "public OCI summary is missing");

  const ociReceipt = readYaml(ociReceiptPath);
  check(ociReceipt.kind === "OciArtifactReceipt", "OCI artifact receipt has the wrong kind");
  check(ociReceipt.status?.result === "pass", "OCI artifact receipt is not pass");
  for (const key of [
    "publicSourcePush",
    "publicSourcePull",
    "publicRenderedPush",
    "publicRenderedPull",
  ]) {
    check(ociReceipt.status?.[key] === "pass", `OCI artifact receipt must record ${key} as pass`);
  }
  check(ociReceipt.status?.liveArgoReconciliation === "not-run", "OCI publication must not claim Argo CD delivery");
  check(ociReceipt.status?.liveGpuReconciliation === "not-run", "OCI publication must not claim GPU runtime");
}

function verifyRetainedManifest(layoutName, retainedPath, expectedDigest) {
  const retained = readFileSync(retainedPath);
  check(`sha256:${sha256(retained)}` === expectedDigest, `${layoutName}: retained manifest digest changed`);
  const { manifest } = readLayout(layoutName, expectedDigest);
  check(
    stableJson(JSON.parse(retained.toString("utf8"))) === stableJson(manifest),
    `${layoutName}: retained manifest differs from the local OCI layout`,
  );
}

function existsPath(path) {
  return existsSync(join(repoRoot, path));
}

function applicationSet(dir) {
  return listFiles(dir)
    .filter((path) => path.endsWith(".yaml"))
    .flatMap((path) => parseDocs(readFileSync(path, "utf8")))
    .sort((left, right) => identity(left).localeCompare(identity(right)));
}

function identity(doc) {
  return [doc.apiVersion, doc.kind, doc.metadata?.namespace ?? "", doc.metadata?.name ?? ""].join("|");
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function readChecksumFile(path) {
  const rows = new Map();
  for (const line of readFileSync(path, "utf8").split("\n").filter(Boolean)) {
    const match = line.match(/^([0-9a-f]{64})  (.+)$/);
    check(match, `${relativeRepo(path)}: cannot parse ${line}`);
    check(!rows.has(match[2]), `${relativeRepo(path)} repeats ${match[2]}`);
    rows.set(match[2], match[1]);
  }
  return rows;
}
