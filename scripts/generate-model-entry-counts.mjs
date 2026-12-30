#!/usr/bin/env node

// Writes the counts on the model page from the Catalog, so a night that adds
// chart versions does not leave one behind: the Entries column, and the two
// sentences about what the Catalog's packages hold. No other text on the page is
// written here.
//
//   node scripts/generate-model-entry-counts.mjs --generate
//   node scripts/generate-model-entry-counts.mjs --verify
//   node scripts/generate-model-entry-counts.mjs --self-test
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { check, repoRoot } from "./lib/proof-common.mjs";
import { MODEL_PAGE, countedModelPage, withEntryCounts, withPackagedCounts } from "./lib/model-entry-counts.mjs";

const mode = process.argv[2] ?? "--generate";

if (mode === "--self-test") selfTest();
else if (mode === "--generate" || mode === "--verify") {
  const path = join(repoRoot, MODEL_PAGE);
  const current = readFileSync(path, "utf8");
  const expected = countedModelPage(repoRoot, current);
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

  const prose = "Packages: 418 of the 419 Helm entries are held in one.\n| This Catalog | 124 charts, 214 chart versions | 419 |\n";
  const packaged = { entries: 434, held: 433, charts: 125, versions: 222 };
  const written = withPackagedCounts(prose, packaged);
  check(
    written === "Packages: 433 of the 434 Helm entries are held in one.\n| This Catalog | 125 charts, 222 chart versions | 419 |\n",
    "only the two sentences' counts may move",
  );
  check(withPackagedCounts(written, packaged) === written, "a second run must change no sentence");
  for (const [label, text] of [["a missing sentence", "Packages.\n"], ["a repeated sentence", prose + prose]]) {
    let refused = false;
    try {
      withPackagedCounts(text, packaged);
    } catch {
      refused = true;
    }
    check(refused, `${label} was accepted`);
  }
  console.log("model entry count self-test passed: counts move, other text does not, and unknown, missing and repeated rows and sentences are refused");
}
