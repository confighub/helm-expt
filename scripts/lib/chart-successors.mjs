// Where a chart built by scripts/chart-successor-proof.mjs keeps its settings
// and its reviewed counts.

import { existsSync } from "node:fs";
import { join } from "node:path";

import { repoRoot } from "./proof-common.mjs";

export const SUCCESSOR_DECLARATION = "scripts/chart-successor-proof.mjs";

export function successorModule(ref) {
  return `scripts/chart-successors/${ref.replace("/", "--")}.mjs`;
}

export function hasSuccessorModule(ref) {
  return existsSync(join(repoRoot, successorModule(ref)));
}
