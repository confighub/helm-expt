#!/usr/bin/env node
// Checks that data/ghcr-packages/built-elsewhere.yaml lists every package in
// ghcr.io/confighub/packages that another repository builds, so the catalog
// lists every ConfigHub package and never gives one of its own packages a name
// that already means another package. Also counts the catalog's own packages
// in ghcr.io/confighub/workshop-packages, and names any that are still in
// ghcr.io/confighub/packages, where they were published until December 2026.
//
// GitHub's package API names the repository each package belongs to. Reading
// it needs a GitHub token that can read the organization's packages: `gh` uses
// the caller's, and a workflow passes GITHUB_TOKEN.
//
// Usage:
//   node scripts/refresh-registry-packages.mjs --check

import { execFileSync } from "node:child_process";

import { builtElsewhere } from "./lib/ghcr-packages.mjs";

const THIS_REPOSITORY = "confighub/helm-expt";

const [mode = "--check"] = process.argv.slice(2);
if (mode !== "--check") {
  console.error("Usage: node scripts/refresh-registry-packages.mjs --check");
  process.exit(2);
}

const output = execFileSync(
  "gh",
  ["api", "--paginate", "/orgs/confighub/packages?package_type=container&per_page=100", "--jq", '.[] | select(.name | test("^(workshop-)?packages/")) | "\\(.name) \\(.repository.full_name // "")"'],
  { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
);
const rows = output.split("\n").filter(Boolean).map((line) => {
  const [path, repository] = line.split(" ");
  const [prefix, ...rest] = path.split("/");
  return { prefix, name: rest.join("/"), repository: repository || "(no repository)" };
});
const registry = new Map(rows.filter((row) => row.prefix === "packages" && row.repository !== THIS_REPOSITORY).map((row) => [row.name, row.repository]));
const ours = rows.filter((row) => row.prefix === "workshop-packages" && row.repository === THIS_REPOSITORY);
const leftBehind = rows.filter((row) => row.prefix === "packages" && row.repository === THIS_REPOSITORY);

const listed = new Map(builtElsewhere().map((entry) => [entry.name, entry.builtBy]));
const problems = [];
for (const [name, repository] of registry) {
  if (!listed.has(name)) problems.push(`${name} is built by ${repository} and is not in data/ghcr-packages/built-elsewhere.yaml`);
  else if (listed.get(name) !== repository) problems.push(`${name} is built by ${repository}; data/ghcr-packages/built-elsewhere.yaml says ${listed.get(name)}`);
}
for (const name of listed.keys()) {
  if (!registry.has(name)) problems.push(`${name} is in data/ghcr-packages/built-elsewhere.yaml and not in ghcr.io/confighub/packages`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`ghcr.io/confighub/workshop-packages holds ${ours.length} packages built here. ghcr.io/confighub/packages holds ${registry.size} built elsewhere, all listed.`);
if (leftBehind.length > 0) {
  console.log(`${leftBehind.length} packages this repository published to ghcr.io/confighub/packages before the move are still there; nothing in the catalog reads them.`);
}
