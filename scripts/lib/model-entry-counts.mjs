// The Entries column of the table on the model page: how many Catalog entries
// each type of config has. The rows are written by hand; the counts are read
// from the Catalog's own list.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const MODEL_PAGE = "docs/user/model-and-vocabulary.md";

const ENTRY_ROWS = {
  helm: "Helm chart",
  aicr: "NVIDIA AICR recipe",
  "kubernetes-yaml": "Plain YAML",
  timoni: "Timoni module",
  "cub-installer": "Installer package",
  "configuration-oci": "Configuration OCI",
  kubara: "Kubara platform",
  sveltos: "Sveltos ClusterProfile",
};

export function readEntryCounts(root) {
  const list = JSON.parse(readFileSync(join(root, "site", "configs.json"), "utf8"));
  const counts = new Map(Object.keys(ENTRY_ROWS).map((format) => [format, 0]));
  for (const row of list.rows ?? list) counts.set(row.format, (counts.get(row.format) ?? 0) + 1);
  return counts;
}

// The page with every count set. Only the last cell of a counted row changes.
export function withEntryCounts(page, counts) {
  const lines = page.split("\n");
  for (const [format, count] of counts) {
    const name = ENTRY_ROWS[format];
    if (!name) throw new Error(`the model page has no row for the Catalog format ${format}`);
    const at = lines.flatMap((line, index) => (line.startsWith(`| ${name} |`) && /\| \d+ \|\s*$/.test(line) ? [index] : []));
    if (at.length !== 1) throw new Error(`the model page must have one ${name} row that ends in a count, and it has ${at.length}`);
    lines[at[0]] = lines[at[0]].replace(/\| \d+ \|\s*$/, `| ${count} |`);
  }
  return lines.join("\n");
}
