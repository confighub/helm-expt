#!/usr/bin/env node

// Verify the AICR bundles retained outside the overlay mirror.
//
// The overlay mirror under examples/aicr/<overlay> holds one AICR release and
// is replaced in place when the pinned release moves. A Catalog package whose
// base takes its values from an AICR bundle is published once and never
// rebuilt, so it cannot be bound to files that will be replaced. A retained
// bundle is the copy such a package is bound to: the recipe, the generation
// receipt and the argocd-helm bundle of one overlay at one release, under
// examples/aicr/retained-bundles/<name>.
//
// A retained bundle is not a Catalog entry. It holds no rendered Applications
// and no digest index, nothing is published from it, and no page is generated
// for it. examples/aicr/retained-bundles itself has no generation receipt, so
// the scripts that list AICR entries do not read it.
//
//   node scripts/verify-aicr-retained-bundles.mjs            verify every retained bundle
//   node scripts/verify-aicr-retained-bundles.mjs --self-test
//
// For each retained bundle this checks that
//   - retention.yaml says what was copied, from where, and at which commit;
//   - the generation receipt names the same release and overlay, and the
//     provenance receipt it cites is in the repository;
//   - both checksum lists of the bundle name every file and every digest holds;
//   - the directory holds no file retention.yaml does not account for;
//   - while the mirror still holds that overlay at that release, the retained
//     bytes equal the mirror's bytes.

import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

import { check, readYaml, repoRoot } from "./lib/proof-common.mjs";

export const RETAINED_BUNDLES_ROOT = "examples/aicr/retained-bundles";
const RETENTION_FILE = "retention.yaml";
const BUNDLE_DIR = "argocd-helm-bundle";
const OUTER_CHECKSUMS = "argocd-helm-bundle-checksums.txt";
const INNER_CHECKSUMS = "checksums.txt";
const TOP_LEVEL_FILES = ["recipe.yaml", "generation-receipt.yaml", OUTER_CHECKSUMS];

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function filesUnder(dir) {
  const found = [];
  const walk = (current) => {
    for (const name of readdirSync(current).sort()) {
      const path = join(current, name);
      if (statSync(path).isDirectory()) walk(path);
      else found.push(relative(dir, path).split("\\").join("/"));
    }
  };
  walk(dir);
  return found.sort();
}

function checksumList(path) {
  const rows = new Map();
  for (const line of readFileSync(path, "utf8").split("\n").filter(Boolean)) {
    const match = /^([0-9a-f]{64})  (\S.*)$/.exec(line);
    check(match, `${path}: "${line}" is not a sha256 line`);
    check(!rows.has(match[2]), `${path} names ${match[2]} twice`);
    rows.set(match[2], match[1]);
  }
  return rows;
}

// The digest of a retained bundle: the SHA-256 of one "<sha256>  <path>" line
// per file, in path order, for every file but retention.yaml.
export function retainedTreeSha256(dir) {
  const lines = filesUnder(dir)
    .filter((file) => file !== RETENTION_FILE)
    .map((file) => `${sha256(readFileSync(join(dir, file)))}  ${file}\n`);
  return sha256(lines.join(""));
}

export function verifyRetainedBundle(name, { root = repoRoot } = {}) {
  const rel = `${RETAINED_BUNDLES_ROOT}/${name}`;
  const dir = join(root, rel);
  check(existsSync(join(dir, RETENTION_FILE)), `${rel} has no ${RETENTION_FILE}`);
  const retention = readYaml(join(dir, RETENTION_FILE));
  check(retention?.apiVersion === "catalog.confighub.com/v1alpha1" && retention.kind === "AicrRetainedBundle", `${rel}/${RETENTION_FILE} is not an AicrRetainedBundle`);
  check(retention.metadata?.name === name, `${rel}/${RETENTION_FILE} is named ${retention.metadata?.name}, and its directory is ${name}`);
  const spec = retention.spec ?? {};
  check(/^v\d+\.\d+\.\d+$/.test(String(spec.release ?? "")), `${rel}/${RETENTION_FILE} names no AICR release`);
  check(spec.overlay, `${rel}/${RETENTION_FILE} names no overlay`);
  check(spec.copiedFrom?.path && /^[0-9a-f]{40}$/.test(String(spec.copiedFrom?.commit ?? "")), `${rel}/${RETENTION_FILE} does not say which path and commit the bytes were copied from`);
  check(spec.catalogEntry === false, `${rel}/${RETENTION_FILE} must say catalogEntry: false, because a retained bundle is not a Catalog entry`);

  for (const file of TOP_LEVEL_FILES) check(existsSync(join(dir, file)), `${rel} has no ${file}`);
  check(existsSync(join(dir, BUNDLE_DIR)), `${rel} has no ${BUNDLE_DIR}`);
  const allowed = new Set([RETENTION_FILE, ...TOP_LEVEL_FILES]);
  const stray = filesUnder(dir).filter((file) => !allowed.has(file) && !file.startsWith(`${BUNDLE_DIR}/`));
  check(!stray.length, `${rel} holds file(s) a retained bundle does not keep: ${stray.join(", ")}`);

  const receipt = readYaml(join(dir, "generation-receipt.yaml"));
  check(receipt?.spec?.source?.version === spec.release, `${rel}/generation-receipt.yaml says ${receipt?.spec?.source?.version}, and ${RETENTION_FILE} says ${spec.release}`);
  check(receipt.spec.overlay?.name === spec.overlay, `${rel}/generation-receipt.yaml is for the overlay ${receipt.spec.overlay?.name}, and ${RETENTION_FILE} says ${spec.overlay}`);
  const provenance = String(receipt.spec.source?.provenance?.receipt ?? "");
  check(provenance && existsSync(join(root, provenance)), `${rel}/generation-receipt.yaml cites the provenance receipt ${provenance || "(none)"}, which is not in the repository`);

  const bundleFiles = filesUnder(join(dir, BUNDLE_DIR));
  const lists = [
    [OUTER_CHECKSUMS, checksumList(join(dir, OUTER_CHECKSUMS)), bundleFiles],
    [`${BUNDLE_DIR}/${INNER_CHECKSUMS}`, checksumList(join(dir, BUNDLE_DIR, INNER_CHECKSUMS)), bundleFiles.filter((file) => file !== INNER_CHECKSUMS)],
  ];
  for (const [listName, rows, expected] of lists) {
    const unlisted = expected.filter((file) => !rows.has(file));
    const missing = [...rows.keys()].filter((file) => !expected.includes(file));
    check(!unlisted.length, `${rel}/${listName} does not name ${unlisted.join(", ")}`);
    check(!missing.length, `${rel}/${listName} names ${missing.join(", ")}, which the bundle does not hold`);
    for (const [file, digest] of rows) {
      check(sha256(readFileSync(join(dir, BUNDLE_DIR, file))) === digest, `${rel}/${BUNDLE_DIR}/${file} does not match the digest in ${listName}`);
    }
  }

  const kept = filesUnder(dir).filter((file) => file !== RETENTION_FILE);
  check(Number(spec.files) === kept.length, `${rel} holds ${kept.length} file(s), and ${RETENTION_FILE} says ${spec.files}`);
  check(spec.treeSha256 === retainedTreeSha256(dir), `${rel} does not match the treeSha256 in ${RETENTION_FILE}`);

  // The mirror is replaced in place when its release moves. Until then the
  // retained bytes can be compared with it directly.
  const mirror = join(root, spec.copiedFrom.path);
  const mirrorReceipt = join(mirror, "generation-receipt.yaml");
  const mirrorHoldsRelease = existsSync(mirrorReceipt) && readYaml(mirrorReceipt)?.spec?.source?.version === spec.release;
  if (mirrorHoldsRelease) {
    for (const file of kept) {
      check(existsSync(join(mirror, file)), `${spec.copiedFrom.path} holds AICR ${spec.release} and has no ${file}`);
      check(readFileSync(join(mirror, file)).equals(readFileSync(join(dir, file))), `${rel}/${file} differs from ${spec.copiedFrom.path}/${file}, which still holds AICR ${spec.release}`);
    }
  }
  return { name, release: spec.release, files: kept.length, comparedWithMirror: mirrorHoldsRelease };
}

export function retainedBundleNames(root = repoRoot) {
  const dir = join(root, RETAINED_BUNDLES_ROOT);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory()).sort();
}

function selfTest() {
  const names = retainedBundleNames();
  check(names.length > 0, "self-test needs one retained bundle to copy");
  const name = names[0];
  const original = readYaml(join(repoRoot, RETAINED_BUNDLES_ROOT, name, RETENTION_FILE)).spec;
  const cases = [
    ["a changed values file", /does not match the digest/, (dir) => {
      const file = filesUnder(join(dir, BUNDLE_DIR)).find((candidate) => candidate.endsWith("/values.yaml"));
      writeFileSync(join(dir, BUNDLE_DIR, file), `${readFileSync(join(dir, BUNDLE_DIR, file), "utf8")}\nchanged: true\n`);
    }],
    ["a file the checksum lists do not name", /does not name extra\.yaml/, (dir) => writeFileSync(join(dir, BUNDLE_DIR, "extra.yaml"), "a: 1\n")],
    ["a file a retained bundle does not keep", /does not keep: argocd-rendered\/checksums\.txt/, (dir) => {
      cpSync(join(dir, "recipe.yaml"), join(dir, "argocd-rendered", "checksums.txt"));
    }],
    ["a changed recipe", /does not match the treeSha256|differs from/, (dir) => writeFileSync(join(dir, "recipe.yaml"), `${readFileSync(join(dir, "recipe.yaml"), "utf8")}\n# changed\n`)],
    ["another release in retention.yaml", /generation-receipt\.yaml says/, (dir) => {
      const path = join(dir, RETENTION_FILE);
      writeFileSync(path, readFileSync(path, "utf8").replace(`release: "${original.release}"`, 'release: "v9.9.9"'));
    }],
    ["a retained bundle called a Catalog entry", /catalogEntry: false/, (dir) => {
      const path = join(dir, RETENTION_FILE);
      writeFileSync(path, readFileSync(path, "utf8").replace("catalogEntry: false", "catalogEntry: true"));
    }],
  ];
  for (const [label, pattern, tamper] of cases) {
    const scratch = mkdtempSync(join(tmpdir(), "aicr-retained-bundle-"));
    try {
      cpSync(join(repoRoot, RETAINED_BUNDLES_ROOT, name), join(scratch, RETAINED_BUNDLES_ROOT, name), { recursive: true });
      // The provenance receipt the generation receipt cites, and the mirror
      // entry the bytes were copied from, so the untampered copy verifies.
      const receipt = readYaml(join(repoRoot, RETAINED_BUNDLES_ROOT, name, "generation-receipt.yaml"));
      cpSync(join(repoRoot, receipt.spec.source.provenance.receipt), join(scratch, receipt.spec.source.provenance.receipt));
      verifyRetainedBundle(name, { root: scratch });
      tamper(join(scratch, RETAINED_BUNDLES_ROOT, name));
      let message = "";
      try {
        verifyRetainedBundle(name, { root: scratch });
      } catch (error) {
        message = error.message;
      }
      check(pattern.test(message), `self-test: ${label} was ${message ? `refused for another reason: ${message}` : "accepted"}`);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
  console.log(`self-test passed: ${cases.length} changed copies of ${name} were refused`);
}

if (process.argv.includes("--self-test")) {
  selfTest();
} else {
  const names = retainedBundleNames();
  check(names.length > 0, `${RETAINED_BUNDLES_ROOT} holds no retained bundle`);
  const results = names.map((name) => verifyRetainedBundle(name));
  for (const result of results) {
    console.log(`${result.name}: AICR ${result.release}, ${result.files} file(s)${result.comparedWithMirror ? ", equal to the mirror entry that still holds that release" : ", the mirror has moved to another release"}`);
  }
  console.log(`verified ${results.length} retained AICR bundle(s)`);
}
