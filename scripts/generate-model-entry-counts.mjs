#!/usr/bin/env node

// Writes the Entries column on the model page from the Catalog, so a night
// that adds chart versions does not leave a count behind. No other text on the
// page is written here.
//
//   node scripts/generate-model-entry-counts.mjs --generate
//   node scripts/generate-model-entry-counts.mjs --verify
//   node scripts/generate-model-entry-counts.mjs --self-test
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { check, repoRoot } from "./lib/proof-common.mjs";
import { MODEL_PAGE, readEntryCounts, withEntryCounts } from "./lib/model-entry-counts.mjs";

const mode = process.argv[2] ?? "--generate";

if (mode === "--self-test") selfTest();
else if (mode === "--generate" || mode === "--verify") {
  const path = join(repoRoot, MODEL_PAGE);
  const current = readFileSync(path, "utf8");
  const expected = withEntryCounts(current, readEntryCounts(repoRoot));
  if (mode === "--generate") {
    if (current !== expected) writeFileSync(path, expected);
    console.log(`${current === expected ? "unchanged" : "wrote"} ${MODEL_PAGE}`);
  } else {
    check(current === expected, `the entry counts in ${MODEL_PAGE} are stale; run npm run model:entry-counts`);
    console.log(`verified the entry counts in ${MODEL_PAGE}`);
  }
} else {
  console.log(`Usage:
  node scripts/generate-model-entry-counts.mjs --generate
  node scripts/generate-model-entry-counts.mjs --verify
  node scripts/generate-model-entry-counts.mjs --self-test`);
  process.exitCode = 1;
}

function selfTest() {
  const page = "| Type | Entries |\n| --- | --- |\n| Helm chart | 419 |\n| Plain YAML | 39 |\n\n| Helm chart | not a count |\n";
  const counted = withEntryCounts(page, new Map([["helm", 434], ["kubernetes-yaml", 39]]));
  check(counted === page.replace("419", "434"), "only the changed count may move");
  check(withEntryCounts(counted, new Map([["helm", 434]])) === counted, "a second run must change nothing");
  const refuses = (label, text, counts) => {
    let refused = false;
    try {
      withEntryCounts(text, new Map(counts));
    } catch {
      refused = true;
    }
    check(refused, `${label} was accepted`);
  };
  refuses("a format with no row name", page, [["new-format", 1]]);
  refuses("a missing row", page, [["timoni", 2]]);
  refuses("a repeated row", `${page}| Helm chart | 7 |\n`, [["helm", 1]]);
  console.log("model entry count self-test passed: counts move, other text does not, and unknown, missing and repeated rows are refused");
}
