// The counts on the model page: the Entries column of its table, which says how
// many Catalog entries each type of config has, and the two sentences that say
// how many Helm entries, charts and chart versions the Catalog's packages hold.
// The text is written by hand; the counts are read from the Catalog's own list
// and from packages/.
import { existsSync, readFileSync } from "node:fs";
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

const PACKAGED_ENTRIES = /\b\d+ of the \d+ Helm entries are held in one\b/g;
const PACKAGED_CHARTS = /\b\d+ charts, \d+ chart versions\b/g;

function catalogRows(root) {
  const list = JSON.parse(readFileSync(join(root, "site", "configs.json"), "utf8"));
  return list.rows ?? list;
}

export function readEntryCounts(root) {
  const counts = new Map(Object.keys(ENTRY_ROWS).map((format) => [format, 0]));
  for (const row of catalogRows(root)) counts.set(row.format, (counts.get(row.format) ?? 0) + 1);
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

// A Helm entry is held in a package when its chart version has one and that
// package carries the entry's preset. A version whose package is not published
// yet is not in the Catalog's list, so it is not counted.
export function readPackagedCounts(root) {
  const helm = catalogRows(root).filter((row) => row.format === "helm");
  const held = helm.filter((row) => {
    const folder = join(root, "packages", row.name, row.version);
    return existsSync(join(folder, "installer.yaml")) && existsSync(join(folder, "bases", row.base));
  });
  return {
    entries: helm.length,
    held: held.length,
    charts: new Set(held.map((row) => row.name)).size,
    versions: new Set(held.map((row) => `${row.name}@${row.version}`)).size,
  };
}

// The page with the two sentences' counts set.
export function withPackagedCounts(page, { entries, held, charts, versions }) {
  const set = (text, pattern, sentence) => {
    const found = text.match(pattern)?.length ?? 0;
    if (found !== 1) throw new Error(`the model page must say "${sentence}" once, and it says it ${found} times`);
    return text.replace(pattern, sentence);
  };
  return set(
    set(page, PACKAGED_ENTRIES, `${held} of the ${entries} Helm entries are held in one`),
    PACKAGED_CHARTS,
    `${charts} charts, ${versions} chart versions`,
  );
}

// The page as the Catalog says it should be.
export function countedModelPage(root, page) {
  return withPackagedCounts(withEntryCounts(page, readEntryCounts(root)), readPackagedCounts(root));
}
