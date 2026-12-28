#!/usr/bin/env node

// Top-100 APIService coverage bridge.
//
// APIService objects are rendered configuration, but the important runtime
// question is whether Kubernetes API aggregation and TLS readiness work after
// apply. This report separates source detection, recipe/model coverage,
// object/workload observation, live parity, and the remaining aggregated API
// availability receipt.
//
//   node scripts/generate-apiservice-coverage.mjs --generate
//   node scripts/generate-apiservice-coverage.mjs --verify
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

import { check, readYaml, relativeRepo, repoRoot, write } from "./lib/proof-common.mjs";

const mode = process.argv[2] ?? "--generate";
const outputRoot = join(repoRoot, "data", "apiservice-coverage");
const promotionReviewRoot = join(outputRoot, "promotion-reviews");
const capabilityCandidateRoot = join(outputRoot, "capability-profile-candidates");
const outputs = {
  csv: join(outputRoot, "top100-apiservice-coverage.csv"),
  maintainedCsv: join(outputRoot, "maintained-apiservice-coverage.csv"),
  renderPathCsv: join(outputRoot, "render-path-notes.csv"),
  renderPathMd: join(outputRoot, "render-path-notes.md"),
  targetDecisionCsv: join(outputRoot, "target-compatibility-decisions.csv"),
  targetDecisionMd: join(outputRoot, "target-compatibility-decisions.md"),
  capabilityCandidateCsv: join(outputRoot, "capability-profile-candidates.csv"),
  capabilityCandidateMd: join(outputRoot, "capability-profile-candidates.md"),
  promotionReviewCsv: join(promotionReviewRoot, "promotion-reviews.csv"),
  promotionReviewMd: join(promotionReviewRoot, "README.md"),
  summary: join(outputRoot, "summary.md"),
  workOrdersCsv: join(outputRoot, "work-orders.csv"),
  workOrdersMd: join(outputRoot, "work-orders.md"),
};

const knownReceipts = {
  "metrics-server/metrics-server@3.13.0": {
    configHubProof: "runs/metrics-server-confighub-proof/latest/confighub-proof-receipt.yaml",
    localObservation: "runs/top20-local-kind/metrics-server-default/observation-receipt.json",
    objectSet: "runs/top20-local-kind/metrics-server-default/cub-scout.object-set.receipt.json",
    workload: "runs/top20-local-kind/metrics-server-default/cub-scout.workloads.receipt.json",
    liveParity: "runs/live-helm-confighub-compare/metrics-server-metrics-server-default/receipt.yaml",
    kindParity: [
      "runs/live-kind-parity/metrics-server-metrics-server-default/receipt.yaml",
      "runs/live-kind-parity/metrics-server-metrics-server-external-tls-ca/receipt.yaml",
    ],
    runtimeGitOps: "data/runtime-gitops/receipts/metrics-server-metrics-server/default/latest.yaml",
  },
  "kedacore/keda@2.19.0": {
    configHubProof: "runs/keda-confighub-proof/latest/confighub-proof-receipt.yaml",
    kindParity: [
      "runs/live-kind-parity/kedacore-keda-default/receipt.yaml",
    ],
    runtimeGitOps: "data/runtime-gitops/receipts/kedacore-keda/default/latest.yaml",
  },
  "prometheus-community/prometheus-adapter@5.3.0": {
    configHubProof: "runs/prometheus-adapter-confighub-proof/latest/confighub-proof-receipt.yaml",
    capabilityCandidate: "data/apiservice-coverage/capability-profile-candidates/prometheus-community-prometheus-adapter-5.3.0-apiservice-v1.yaml",
  },
};

if (mode === "--generate") {
  const report = buildReport();
  write(outputs.csv, report.outputs.csv);
  write(outputs.maintainedCsv, report.outputs.maintainedCsv);
  write(outputs.renderPathCsv, report.outputs.renderPathCsv);
  write(outputs.renderPathMd, report.outputs.renderPathMd);
  write(outputs.targetDecisionCsv, report.outputs.targetDecisionCsv);
  write(outputs.targetDecisionMd, report.outputs.targetDecisionMd);
  write(outputs.capabilityCandidateCsv, report.outputs.capabilityCandidateCsv);
  write(outputs.capabilityCandidateMd, report.outputs.capabilityCandidateMd);
  write(outputs.promotionReviewCsv, report.outputs.promotionReviewCsv);
  write(outputs.promotionReviewMd, report.outputs.promotionReviewMd);
  for (const packet of report.promotionReviewPackets) write(join(repoRoot, packet.path), packet.yaml);
  // --verify rejects a packet no row asks for any more, so it goes.
  for (const path of leftoverPackets(report)) {
    rmSync(join(repoRoot, path));
    console.log(`removed ${path}`);
  }
  write(outputs.summary, report.outputs.summary);
  write(outputs.workOrdersCsv, report.outputs.workOrdersCsv);
  write(outputs.workOrdersMd, report.outputs.workOrdersMd);
  console.log(`wrote ${relativeRepo(outputRoot)}/`);
} else if (mode === "--verify") {
  const report = buildReport();
  for (const path of Object.values(outputs)) {
    check(existsSync(path), `${relativeRepo(path)} is missing; run npm run apiservice:coverage`);
  }
  check(readFileSync(outputs.csv, "utf8") === report.outputs.csv, `${relativeRepo(outputs.csv)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.maintainedCsv, "utf8") === report.outputs.maintainedCsv, `${relativeRepo(outputs.maintainedCsv)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.renderPathCsv, "utf8") === report.outputs.renderPathCsv, `${relativeRepo(outputs.renderPathCsv)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.renderPathMd, "utf8") === report.outputs.renderPathMd, `${relativeRepo(outputs.renderPathMd)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.targetDecisionCsv, "utf8") === report.outputs.targetDecisionCsv, `${relativeRepo(outputs.targetDecisionCsv)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.targetDecisionMd, "utf8") === report.outputs.targetDecisionMd, `${relativeRepo(outputs.targetDecisionMd)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.capabilityCandidateCsv, "utf8") === report.outputs.capabilityCandidateCsv, `${relativeRepo(outputs.capabilityCandidateCsv)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.capabilityCandidateMd, "utf8") === report.outputs.capabilityCandidateMd, `${relativeRepo(outputs.capabilityCandidateMd)} is stale; run npm run apiservice:coverage`);
  verifyCapabilityCandidateReceipts(report.capabilityCandidates);
  check(readFileSync(outputs.promotionReviewCsv, "utf8") === report.outputs.promotionReviewCsv, `${relativeRepo(outputs.promotionReviewCsv)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.promotionReviewMd, "utf8") === report.outputs.promotionReviewMd, `${relativeRepo(outputs.promotionReviewMd)} is stale; run npm run apiservice:coverage`);
  const [leftover] = leftoverPackets(report);
  check(!leftover, `${leftover} is not generated by APIService coverage; run npm run apiservice:coverage`);
  for (const packet of report.promotionReviewPackets) {
    const full = join(repoRoot, packet.path);
    check(existsSync(full), `${packet.path} is missing; run npm run apiservice:coverage`);
    check(readFileSync(full, "utf8") === packet.yaml, `${packet.path} is stale; run npm run apiservice:coverage`);
  }
  check(readFileSync(outputs.summary, "utf8") === report.outputs.summary, `${relativeRepo(outputs.summary)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.workOrdersCsv, "utf8") === report.outputs.workOrdersCsv, `${relativeRepo(outputs.workOrdersCsv)} is stale; run npm run apiservice:coverage`);
  check(readFileSync(outputs.workOrdersMd, "utf8") === report.outputs.workOrdersMd, `${relativeRepo(outputs.workOrdersMd)} is stale; run npm run apiservice:coverage`);
  console.log(`verified APIService coverage for ${report.rows.length} top100 source row(s)`);
} else {
  console.log(`Usage:
  node scripts/generate-apiservice-coverage.mjs --generate
  node scripts/generate-apiservice-coverage.mjs --verify`);
}

function leftoverPackets(report) {
  if (!existsSync(promotionReviewRoot)) return [];
  const expected = new Set(report.promotionReviewPackets.map((packet) => packet.path));
  return readdirSync(promotionReviewRoot, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".yaml"))
    .map((entry) => relativeRepo(join(promotionReviewRoot, entry.name)))
    .filter((path) => !expected.has(path))
    .sort();
}

function buildReport() {
  const sourceRows = JSON.parse(readFileSync(join(repoRoot, "data/top500-catalog-analysis/source/source-feature-scan.raw.json"), "utf8"))
    .filter((row) => row.scanStatus === "scanned" && Number(row.rank) <= 100 && Number(row.apiServices ?? 0) > 0)
    .sort((left, right) => Number(left.rank) - Number(right.rank));
  const reviewRows = parseCsvFile("data/top100-catalog-analysis/review.csv");
  const quirkRows = parseCsvFile("data/quirk-work-queue/top100-queue.csv");
  const reviewByChart = new Map(reviewRows.map((row) => [row.chart, row]));
  const quirkByRef = new Map(quirkRows.map((row) => [`${row.chart}@${row.source_version}`, row]));
  const targetDecisions = targetCompatibilityDecisionIndex();
  const capabilityCandidates = capabilityCandidateIndex();

  check(sourceRows.length === 5, `expected 5 source top100 APIService rows; found ${sourceRows.length}`);

  const localTriageRows = parseCsvFile("data/local-live-triage/triage.csv");
  const localTriageByRef = new Map(localTriageRows.map((row) => [row.chart, row]));

  const rows = sourceRows.map((source) => rowFor(source, reviewByChart.get(source.chart), quirkByRef.get(`${source.chart}@${source.version}`), localTriageByRef, targetDecisions, capabilityCandidates));
  const sourceRefs = new Set(rows.map((row) => `${row.chart}@${row.source_version}`));
  const maintainedRows = JSON.parse(readFileSync(join(repoRoot, "data/top500-catalog-analysis/source/source-feature-scan.raw.json"), "utf8"))
    .filter((row) => row.scanStatus === "scanned" && Number(row.apiServices ?? 0) > 0)
    .map((source) => rowFor(source, reviewByChart.get(source.chart), quirkByRef.get(`${source.chart}@${source.version}`), localTriageByRef, targetDecisions, capabilityCandidates))
    .filter((row) => Boolean(row.evidence_recipe_path))
    .sort((left, right) => Number(left.rank) - Number(right.rank));
  const maintainedExtraRows = maintainedRows.filter((row) => !sourceRefs.has(`${row.chart}@${row.source_version}`));
  const aggregationRows = rows.filter((row) => row.api_aggregation_observed === "yes");
  const renderPathRows = renderPathNotesFor(maintainedRows);
  const targetDecisionRows = targetDecisionRowsFor(rows.concat(maintainedExtraRows));

  check(rows.some((row) => row.chart === "metrics-server/metrics-server" && row.coverage_status === "api-aggregation-observed"), "expected Metrics Server API aggregation observation row");
  check(rows.some((row) => row.chart === "kedacore/keda" && row.coverage_status === "api-aggregation-observed"), "expected KEDA ConfigHub OCI/API aggregation observation row");
  check(maintainedExtraRows.some((row) => row.chart === "prometheus-community/prometheus-adapter" && row.coverage_status === "compatible-base-created-needs-standard-lanes"), "expected Prometheus Adapter compatible base maintained row");
  check(renderPathRows.length === 2, `expected two APIService render-path note rows; found ${renderPathRows.length}`);
  check(renderPathRows.some((row) => row.chart === "fairwinds-stable/goldilocks" && row.conditional_dependencies.includes("metrics-server.enabled")), "expected Goldilocks metrics-server render-path note");
  check(renderPathRows.some((row) => row.chart === "fairwinds-stable/vpa" && row.conditional_dependencies.includes("metrics-server.enabled")), "expected VPA metrics-server render-path note");
  check(targetDecisionRows.length === 1, `expected one APIService target compatibility decision row; found ${targetDecisionRows.length}`);
  check(targetDecisionRows[0]?.chart === "prometheus-community/prometheus-adapter", "expected Prometheus Adapter target compatibility decision row");
  check(capabilityCandidates.size === 1, `expected one APIService capability-profile candidate; found ${capabilityCandidates.size}`);
  check(capabilityCandidates.get("prometheus-community/prometheus-adapter@5.3.0")?.live_result === "pass", "expected Prometheus Adapter APIService v1 candidate to have a passing live rehearsal");
  check(aggregationRows.length === 2, `expected exactly two API aggregation availability rows; found ${aggregationRows.length}`);
  for (const row of aggregationRows) {
    check(row.api_condition_observed === "yes", `${row.chart}@${row.source_version} aggregation row missing APIService condition evidence`);
    check(row.aggregated_query_observed === "yes", `${row.chart}@${row.source_version} aggregation row missing aggregated API query evidence`);
    check(row.freshness_observed === "yes", `${row.chart}@${row.source_version} aggregation row missing freshness evidence`);
    check(row.aggregation_receipt && receiptExists(row.aggregation_receipt), `${row.chart}@${row.source_version} aggregation row missing receipt path`);
    check(row.contract_gaps === "none", `${row.chart}@${row.source_version} aggregation row has unresolved contract gap: ${row.contract_gaps}`);
  }

  const workOrders = workOrdersFor(rows, maintainedExtraRows);
  const promotionReviewPackets = promotionReviewPacketsFor(rows);

  check(workOrders.length === rows.length + maintainedExtraRows.length, `expected one APIService work order per source row plus maintained extra row; found ${workOrders.length}`);
  check(workOrders[0]?.chart === "kedacore/keda", "expected KEDA as first APIService proof-wave work order");
  check(promotionReviewPackets.length === 1, `expected one APIService promotion review packet; found ${promotionReviewPackets.length}`);
  check(promotionReviewPackets[0]?.chart === "kedacore/keda", "expected KEDA APIService promotion review packet");

  return {
    rows,
    workOrders,
    capabilityCandidates: [...capabilityCandidates.values()],
    promotionReviewPackets,
    outputs: {
      csv: toCsv(rows),
      maintainedCsv: toCsv(maintainedRows),
      renderPathCsv: toCsv(renderPathRows),
      renderPathMd: renderPathMarkdown(renderPathRows),
      targetDecisionCsv: toCsv(targetDecisionRows),
      targetDecisionMd: targetDecisionMarkdown(targetDecisionRows),
      capabilityCandidateCsv: toCsv([...capabilityCandidates.values()]),
      capabilityCandidateMd: capabilityCandidateMarkdown([...capabilityCandidates.values()]),
      promotionReviewCsv: toCsv(promotionReviewPackets.map((packet) => packet.row)),
      promotionReviewMd: promotionReviewMarkdown(promotionReviewPackets),
      summary: summaryMarkdown(rows, workOrders, maintainedRows, maintainedExtraRows, [...capabilityCandidates.values()]),
      workOrdersCsv: toCsv(workOrders),
      workOrdersMd: workOrdersMarkdown(workOrders),
    },
  };
}

// A row names one chart version, and its receipts were recorded on that version.
// The top-100 review lists each chart's current version, which moves on when a
// newer package is published. The row keeps reading its own version's recipe
// then, so evidence for one version never stands beside another's objects.
function reviewForVersion(review, source) {
  if (!review || review.version === source.version) return review;
  const root = `recipes/${source.chart}/${source.version}`;
  const indexPath = join(repoRoot, root, "artifact-index.yaml");
  if (!existsSync(indexPath)) return review;
  return {
    ...review,
    version: source.version,
    catalog_status: readYaml(indexPath).spec?.catalogStatus?.status ?? review.catalog_status,
    recipe_path: `${root}/recipe.yaml`,
  };
}

function rowFor(source, currentReview, quirk, localTriageByRef, targetDecisions, capabilityCandidates) {
  const review = reviewForVersion(currentReview, source);
  const ref = `${source.chart}@${source.version}`;
  const receipts = knownReceipts[ref] ?? {};
  const targetBlock = localTriageByRef.get(ref);
  const targetDecision = targetDecisions.get(ref);
  const capabilityCandidate = capabilityCandidates.get(ref);
  const renderedApiService = renderedApiServiceEvidence(review?.recipe_path);
  const local = receiptExists(receipts.localObservation) && observationHasPassCheck(receipts.localObservation, "apiservice-");
  const objectSet = receiptExists(receipts.objectSet) && objectSetHasAPIService(receipts.objectSet);
  const workload = receiptExists(receipts.workload) && receiptVerdict(receipts.workload) === "PASS";
  const liveParity = receiptExists(receipts.liveParity);
  const kindParity = (receipts.kindParity ?? []).filter(receiptExists);
  const runtimeGitOpsEvidence = runtimeGitOpsAggregationEvidence(receipts.runtimeGitOps);
  const runtimeGitOpsAggregation = runtimeGitOpsEvidence.contract === "pass";
  const runtimeGitOpsWorkload = runtimeGitOpsEvidence.workload === "yes";
  const kindParityEvidence = kindParityAggregationEvidence(kindParity);
  const kindParityAggregation = kindParityEvidence.contract === "pass";
  const apiAggregation = runtimeGitOpsAggregation || kindParityAggregation;
  const hasRecipe = Boolean(review?.recipe_path);
  const coverageStatus = coverageStatusFor({
    hasRecipe,
    local,
    objectSet,
    workload,
    liveParity,
    kindParity,
    runtimeGitOpsAggregation,
    kindParityAggregation,
    targetBlock,
    targetDecision,
    capabilityCandidate,
    renderedApiServiceCount: renderedApiService.count,
  });
  const contract = contractFor({
    hasRecipe,
    objectObserved: renderedApiService.count > 0 || objectSet || local || runtimeGitOpsAggregation,
    workloadObserved: workload || runtimeGitOpsWorkload,
    runtimeGitOpsEvidence,
    kindParityEvidence,
    apiAggregation,
    targetDecision,
    capabilityCandidate,
    renderedApiServiceCount: renderedApiService.count,
  });
  return {
    rank: source.rank,
    chart: source.chart,
    source_version: source.version,
    api_service_count: String(source.apiServices ?? ""),
    rendered_api_service_count: String(renderedApiService.count),
    catalog_status: review?.catalog_status ?? "not-in-modeled-top100",
    proof_surface: review?.proof_surface ?? "",
    modeled_version: review?.version ?? "",
    coverage_status: coverageStatus,
    api_object_observed: objectSet || local || runtimeGitOpsAggregation ? "yes" : "no",
    workload_observed: workload || runtimeGitOpsWorkload ? "yes" : "no",
    live_parity_observed: liveParity ? "yes" : "no",
    two_cluster_parity_observed: kindParity.length > 0 ? "yes" : "no",
    api_aggregation_observed: apiAggregation ? "yes" : "no",
    api_aggregation_evidence: runtimeGitOpsAggregation ? "runtime-gitops" : kindParityAggregation ? "two-cluster-kind" : "",
    aggregation_receipt: contract.receipt,
    api_condition_observed: contract.condition,
    aggregated_query_observed: contract.query,
    freshness_observed: contract.freshness,
    contract_gaps: contract.gaps,
    evidence: evidenceFor({ review, quirk, receipts, kindParity, targetDecision, capabilityCandidate }),
    evidence_recipe_path: review?.recipe_path ?? "",
    rendered_api_service_evidence: renderedApiService.evidence,
    target_block_route: targetBlock?.route_class ?? "",
    target_block_receipt: targetBlock?.receipt ?? "",
    target_compatibility_decision: targetDecision?.decision ?? "",
    target_compatibility_status: targetDecision?.status ?? "",
    target_compatibility_receipt: targetDecision?.path ?? "",
    capability_candidate_status: capabilityCandidate?.status ?? "",
    capability_candidate_receipt: capabilityCandidate?.path ?? "",
    capability_candidate_next_action: capabilityCandidate?.next_action ?? "",
    next_action: nextActionFor({ ref, hasRecipe, coverageStatus, targetDecision, capabilityCandidate }),
    limitation: "APIService object evidence is not the same as Kubernetes API aggregation availability. Close this with an explicit Available=True or aggregated API query receipt.",
  };
}

function contractFor({ hasRecipe, objectObserved, workloadObserved, runtimeGitOpsEvidence, kindParityEvidence, apiAggregation, targetDecision, capabilityCandidate, renderedApiServiceCount }) {
  const best = runtimeGitOpsEvidence.contract === "pass" ? runtimeGitOpsEvidence : kindParityEvidence.contract === "pass" ? kindParityEvidence : null;
  if (best) {
    return {
      receipt: best.path,
      condition: best.condition,
      query: best.query,
      freshness: best.freshness,
      gaps: "none",
    };
  }
  const gaps = [];
  if (targetDecision) gaps.push(`target compatibility decision: ${targetDecision.status}`);
  if (capabilityCandidate) gaps.push(`capability-profile candidate: ${capabilityCandidate.status}`);
  if (!hasRecipe) gaps.push("no maintained recipe/import row");
  if (hasRecipe && renderedApiServiceCount === 0) gaps.push("source APIService templates not rendered by maintained bases");
  if (!objectObserved) gaps.push("no rendered APIService object observation");
  if (renderedApiServiceCount > 0 && !workloadObserved) gaps.push("no backing workload observation");
  if (renderedApiServiceCount > 0 && !apiAggregation) gaps.push("no APIService Available=True plus aggregated API query receipt");
  return {
    receipt: "",
    condition: "no",
    query: "no",
    freshness: "no",
    gaps: gaps.join("; "),
  };
}

function coverageStatusFor({ hasRecipe, local, objectSet, workload, liveParity, kindParity, runtimeGitOpsAggregation, kindParityAggregation, targetBlock, targetDecision, capabilityCandidate, renderedApiServiceCount }) {
  if (runtimeGitOpsAggregation && hasRecipe && kindParity.length > 0) return "api-aggregation-observed";
  if (kindParityAggregation && hasRecipe && kindParity.length > 0) return "two-cluster-api-aggregation-observed";
  if (local && objectSet && workload && liveParity && kindParity.length > 0) return "object-and-workload-observed";
  if (hasRecipe && kindParity.length > 0) return "two-cluster-parity-only";
  if (hasRecipe && capabilityCandidate?.promoted_base_status === "maintained-base-created") return "compatible-base-created-needs-standard-lanes";
  if (hasRecipe && targetDecision?.status) return targetDecision.status;
  if (hasRecipe && targetBlock?.route_class === "api-version-unsupported") return "target-api-version-blocked";
  if (hasRecipe && renderedApiServiceCount === 0) return "source-signal-not-rendered-in-maintained-bases";
  if (hasRecipe) return "modeled-needs-runtime-observation";
  return "source-detected-needs-recipe";
}

function nextActionFor({ ref, hasRecipe, coverageStatus, targetDecision, capabilityCandidate }) {
  if (ref === "metrics-server/metrics-server@3.13.0") {
    return "keep the runtime/GitOps APIService receipt fresh; use this pattern for the next APIService chart";
  }
  if (ref === "kedacore/keda@2.19.0" && coverageStatus === "api-aggregation-observed") {
    return "decide whether KEDA enters a catalog promotion wave using the two-cluster parity and ConfigHub OCI APIService receipts";
  }
  if (coverageStatus === "two-cluster-parity-only") {
    return "add local/APIService observation and aggregated API availability receipt before catalog promotion or stronger runtime claims";
  }
  if (coverageStatus === "two-cluster-api-aggregation-observed") {
    return "use the two-cluster API aggregation receipt to decide promotion scope, then add ConfigHub OCI/GitOps evidence if promoting";
  }
  if (coverageStatus === "target-api-version-blocked") {
    return "choose a supported chart version, compatibility base, or target Kubernetes profile before rerunning live APIService observation";
  }
  if (coverageStatus === "compatible-base-created-needs-standard-lanes" && capabilityCandidate?.next_action) {
    return capabilityCandidate.next_action;
  }
  if (coverageStatus === "target-api-version-refused" && capabilityCandidate?.next_action) {
    return capabilityCandidate.next_action;
  }
  if (coverageStatus === "target-api-version-refused" && targetDecision?.nextAction) {
    return targetDecision.nextAction;
  }
  if (coverageStatus === "source-signal-not-rendered-in-maintained-bases") {
    return "render path recorded: current maintained bases do not render APIService objects; require runtime aggregation evidence only for a future APIService-enabled base";
  }
  if (hasRecipe) {
    return "add runtime APIService observation route and aggregated API availability receipt for the selected base";
  }
  return "create recipe/import candidate, then model APIService readiness and aggregation observation before catalog claims";
}

function evidenceFor({ review, quirk, receipts, kindParity, targetDecision, capabilityCandidate }) {
  return [
    "data/top500-catalog-analysis/source/source-feature-scan.raw.json",
    quirk ? "data/quirk-work-queue/top100-queue.csv" : "",
    review?.recipe_path,
    targetDecision?.path,
    capabilityCandidate?.path,
    receipts.localObservation,
    receipts.objectSet,
    receipts.workload,
    receipts.liveParity,
    receipts.runtimeGitOps,
    ...kindParity,
  ].filter(Boolean).join(";");
}

function workOrdersFor(rows, maintainedExtraRows) {
  const orders = rows
    .concat(maintainedExtraRows)
    .map((row) => workOrderFor(row))
    .sort((left, right) => Number(left.priority) - Number(right.priority));
  return orders;
}

function renderPathNotesFor(maintainedRows) {
  return maintainedRows
    .filter((row) => row.coverage_status === "source-signal-not-rendered-in-maintained-bases")
    .map((row) => {
      const recipeDir = dirname(row.evidence_recipe_path);
      const dependencyInfo = dependencyRenderPathInfo(recipeDir);
      return {
        chart: row.chart,
        version: row.source_version,
        source_api_service_count: row.api_service_count,
        rendered_api_service_count: row.rendered_api_service_count,
        maintained_bases: maintainedBasesFor(recipeDir),
        conditional_dependencies: dependencyInfo.conditionalDependencies,
        dependency_sources: dependencyInfo.dependencySources,
        conclusion: "source APIService signal is conditional or vendored and is not active in maintained bases",
        next_action: "only require runtime API aggregation evidence after a maintained base intentionally enables one of these render paths",
        evidence: [
          "data/top500-catalog-analysis/source/source-feature-scan.raw.json",
          `${recipeDir}/dependency-lock.yaml`,
          row.rendered_api_service_evidence || `${recipeDir}/revisions`,
        ].join(";"),
      };
    });
}

function dependencyRenderPathInfo(recipeDir) {
  const dependencyLockPath = join(repoRoot, recipeDir, "dependency-lock.yaml");
  if (!existsSync(dependencyLockPath)) {
    return { conditionalDependencies: "", dependencySources: "" };
  }
  const lock = readYaml(dependencyLockPath);
  const dependencies = lock.spec?.dependencies ?? [];
  const conditionalDependencies = dependencies
    .filter((dependency) => dependency.condition)
    .map((dependency) => dependency.condition)
    .sort()
    .join(";");
  const dependencySources = dependencies
    .map((dependency) => `${dependency.name}${dependency.alias ? ` as ${dependency.alias}` : ""}@${dependency.version}${dependency.condition ? ` when ${dependency.condition}` : ""}`)
    .sort()
    .join(";");
  return { conditionalDependencies, dependencySources };
}

function targetCompatibilityDecisionIndex() {
  const result = new Map();
  const decisionRoot = join(outputRoot, "target-compatibility-decisions");
  if (!existsSync(decisionRoot)) return result;
  for (const entry of readdirSync(decisionRoot, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".yaml")) continue;
    const path = join(decisionRoot, entry.name);
    const decision = readYaml(path);
    const spec = decision.spec ?? {};
    check(spec.chart && spec.version, `${relativeRepo(path)} is missing spec.chart or spec.version`);
    result.set(`${spec.chart}@${spec.version}`, {
      ...spec,
      path: relativeRepo(path),
    });
  }
  return result;
}

function capabilityCandidateIndex() {
  const result = new Map();
  if (!existsSync(capabilityCandidateRoot)) return result;
  for (const entry of readdirSync(capabilityCandidateRoot, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".yaml")) continue;
    const path = join(capabilityCandidateRoot, entry.name);
    const receipt = readYaml(path);
    const spec = receipt.spec ?? {};
    check(receipt.kind === "APIServiceCapabilityProfileCandidate", `${relativeRepo(path)} must be APIServiceCapabilityProfileCandidate`);
    check(spec.chart && spec.version, `${relativeRepo(path)} is missing spec.chart or spec.version`);
    check(spec.candidateBase, `${relativeRepo(path)} is missing spec.candidateBase`);
    check(spec.status === "live-aggregation-observed", `${relativeRepo(path)} must be live-aggregation-observed`);
    check(spec.renderEvidence?.result === "pass", `${relativeRepo(path)} render evidence must pass`);
    check(spec.liveRehearsal?.result === "pass", `${relativeRepo(path)} live rehearsal must pass`);
    check(spec.liveRehearsal?.apiService?.status === "True", `${relativeRepo(path)} must observe APIService Available=True`);
    check(spec.liveRehearsal?.aggregatedApiQuery?.result === "pass", `${relativeRepo(path)} must observe an aggregated API query`);
    if (spec.promotedBase) {
      check(spec.promotedBase.status === "maintained-base-created", `${relativeRepo(path)} promoted base status must be maintained-base-created`);
      for (const key of ["variant", "revision", "packageBase"]) {
        check(spec.promotedBase[key] && existsSync(join(repoRoot, spec.promotedBase[key])), `${relativeRepo(path)} promotedBase.${key} path is missing`);
      }
      check(spec.promotedBase.renderedObjectSetSHA256, `${relativeRepo(path)} promotedBase.renderedObjectSetSHA256 is missing`);
    }
    const addedApiVersions = spec.candidateCapabilityProfile?.apiVersions ?? [];
    check(addedApiVersions.length > 0, `${relativeRepo(path)} must list candidate API versions`);
    result.set(`${spec.chart}@${spec.version}`, {
      chart: spec.chart,
      version: String(spec.version),
      candidate_base: spec.candidateBase,
      status: spec.status,
      added_api_versions: addedApiVersions.join(";"),
      baseline_api_version: spec.renderEvidence?.changedObject?.baselineApiVersion ?? "",
      candidate_api_version: spec.renderEvidence?.changedObject?.candidateApiVersion ?? "",
      promoted_base: spec.promotedBase?.name ?? "",
      promoted_base_status: spec.promotedBase?.status ?? "",
      promoted_base_revision: spec.promotedBase?.revision ?? "",
      promoted_base_package: spec.promotedBase?.packageBase ?? "",
      promoted_base_rendered_sha256: spec.promotedBase?.renderedObjectSetSHA256 ?? "",
      render_result: spec.renderEvidence?.result ?? "",
      live_result: spec.liveRehearsal?.result ?? "",
      api_service_available: spec.liveRehearsal?.apiService?.status === "True" ? "yes" : "no",
      aggregated_query: spec.liveRehearsal?.aggregatedApiQuery?.result ?? "",
      observed_at: spec.liveRehearsal?.observedAt ?? "",
      path: relativeRepo(path),
      next_action: spec.nextAction ?? "",
    });
  }
  return result;
}

function verifyCapabilityCandidateReceipts(rows) {
  const expected = new Set(rows.map((row) => row.path));
  if (existsSync(capabilityCandidateRoot)) {
    for (const entry of readdirSync(capabilityCandidateRoot, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".yaml")) {
        const path = relativeRepo(join(capabilityCandidateRoot, entry.name));
        check(expected.has(path), `${path} is not generated into APIService capability candidates`);
      }
    }
  }
  for (const row of rows) {
    check(receiptExists(row.path), `${row.path} is missing`);
    check(row.api_service_available === "yes", `${row.path} did not record APIService Available=True`);
    check(row.aggregated_query === "pass", `${row.path} did not record a passing aggregated API query`);
  }
}

function targetDecisionRowsFor(rows) {
  return rows
    .filter((row) => row.target_compatibility_receipt)
    .map((row) => ({
      chart: row.chart,
      version: row.source_version,
      status: row.target_compatibility_status,
      decision: row.target_compatibility_decision,
      target_block_route: row.target_block_route,
      rendered_api_service_count: row.rendered_api_service_count,
      receipt: row.target_compatibility_receipt,
      blocker_receipt: row.target_block_receipt,
      next_action: row.next_action,
      claims_not_made: "not a global chart refusal; not an APIService runtime success claim; not a silent upstream patch",
    }));
}

function promotionReviewPacketsFor(rows) {
  const keda = rows.find((row) => row.chart === "kedacore/keda" && row.source_version === "2.19.0");
  check(keda, "expected KEDA APIService row before building promotion review packet");
  check(keda.coverage_status === "api-aggregation-observed", `KEDA must have API aggregation observed before promotion review; found ${keda.coverage_status}`);
  check(keda.aggregation_receipt === "data/runtime-gitops/receipts/kedacore-keda/default/latest.yaml", "KEDA promotion packet expected ConfigHub OCI/APIService aggregation receipt");
  const evidence = [
    ["catalog", "recipes/kedacore/keda/2.19.0/CATALOG.md"],
    ["helmPainReport", "recipes/kedacore/keda/2.19.0/helm-pain-report.yaml"],
    ["controlPoints", "recipes/kedacore/keda/2.19.0/control-points.yaml"],
    ["defaultHelmEquivalence", "recipes/kedacore/keda/2.19.0/revisions/default/r001/receipts/helm-equivalence-receipt.yaml"],
    ["defaultScan", "recipes/kedacore/keda/2.19.0/revisions/default/r001/receipts/scan-receipt.yaml"],
    ["defaultInstallGate", "recipes/kedacore/keda/2.19.0/revisions/default/r001/receipts/install-gate.yaml"],
    ["noCrdsHelmEquivalence", "recipes/kedacore/keda/2.19.0/revisions/no-crds/r001/receipts/helm-equivalence-receipt.yaml"],
    ["configHubProof", "runs/keda-confighub-proof/latest/confighub-proof-receipt.yaml"],
    ["twoClusterKindParity", "runs/live-kind-parity/kedacore-keda-default/receipt.yaml"],
    ["liveHelmVsConfigHubParity", "runs/live-helm-confighub-compare/kedacore-keda-default/receipt.yaml"],
    ["runtimeGitOpsApiService", "data/runtime-gitops/receipts/kedacore-keda/default/latest.yaml"],
  ];
  for (const [, path] of evidence) check(receiptExists(path), `KEDA promotion packet references missing evidence ${path}`);
  const path = "data/apiservice-coverage/promotion-reviews/kedacore-keda-2.19.0.yaml";
  const row = {
    chart: "kedacore/keda",
    version: "2.19.0",
    packet: path,
    selected_base_candidate: "default",
    candidate_bases: "default;no-crds",
    decision_state: "review-input-only",
    catalog_support_claim_allowed: "false",
    api_condition: keda.api_condition_observed,
    aggregated_query: keda.aggregated_query_observed,
    gitops_receipt: keda.aggregation_receipt,
    next_action: "choose catalog scope, CRD ownership, webhook readiness policy, scan disposition, and evidence refresh rule before changing catalog status",
  };
  return [{
    chart: row.chart,
    version: row.version,
    path,
    row,
    yaml: kedaPromotionReviewYaml({ row, evidence }),
  }];
}

function kedaPromotionReviewYaml({ row, evidence }) {
  const evidenceBlock = evidence
    .map(([name, path]) => `    ${name}: ${q(path)}`)
    .join("\n");
  return `apiVersion: helm-expt.confighub.com/v1alpha1
kind: APIServicePromotionReview
metadata:
  name: kedacore-keda-2.19.0-default-apiservice-promotion-review
spec:
  chart: ${q(row.chart)}
  version: ${q(row.version)}
  selectedBaseCandidate: ${q(row.selected_base_candidate)}
  candidateBases:
    - default
    - no-crds
  decisionState: review-input-only
  catalogSupportClaimAllowed: false
  targetScopeUnderReview:
    clusterClass: cub-lk-kind-vanilla
    namespace: default
    deliveryPath: confighub-oci
    gitopsController: argo
    apiService: v1beta1.external.metrics.k8s.io
  whyThisIsHighValue:
    - KEDA exercises CRDs, webhooks, cluster RBAC, and Kubernetes API aggregation.
    - Render parity is not enough for this chart; the aggregated API must be observed after apply.
    - The committed receipt shows ConfigHub OCI and Argo reaching a healthy KEDA APIService.
  currentEvidence:
${evidenceBlock}
  provenForSelectedScope:
    - cub installer render is Helm-equivalent for the selected base.
    - ConfigHub proof lane exists for the selected base.
    - two-cluster Helm-vs-cub-installer parity exists for the selected base.
    - live Helm-vs-ConfigHub parity exists for the selected base.
    - ConfigHub OCI through Argo reached Synced and Healthy.
    - APIService Available=True was observed.
    - the aggregated external.metrics.k8s.io API query passed.
  decisionsNeeded:
    - decision: selected-catalog-base
      reason: Decide whether default is the catalog path, whether no-crds is also supported, and which target owns CRDs.
    - decision: crd-lifecycle-policy
      reason: CRD install, ownership, upgrade, and uninstall behavior must be explicit before catalog support.
    - decision: webhook-readiness-policy
      reason: KEDA includes admission webhooks, so readiness and certificate behavior need a target-scoped lifecycle boundary.
    - decision: cluster-rbac-review
      reason: Rendered cluster-scoped RBAC must be accepted, narrowed, or routed to a hardened base.
    - decision: scan-gate-disposition
      reason: The selected base has warn-level scan and install-gate output that must be accepted, patched, or deferred.
    - decision: evidence-refresh-rule
      reason: APIService availability is live evidence and must have a freshness policy before stronger support claims.
  claimsNotMade:
    - catalog-supported KEDA
    - production support for private target profiles
    - provider ScaledObject behavior beyond the aggregated external metrics API discovery endpoint
    - CRD upgrade safety
    - non-vanilla Kubernetes support
  nextAction: ${q(row.next_action)}
`;
}

function promotionReviewMarkdown(packets) {
  return `# APIService Promotion Review Packets

Generated. Do not edit by hand.

These packets are review inputs for APIService charts that have enough runtime
evidence to discuss promotion scope. They are not catalog status changes.

## Current Packets

| Chart | Version | Selected base | Decision state | Catalog support claim allowed | APIService condition | Aggregated query | Packet |
| --- | --- | --- | --- | --- | --- | --- | --- |
${packets.map((packet) => `| \`${packet.chart}\` | ${packet.version} | ${packet.row.selected_base_candidate} | \`${packet.row.decision_state}\` | ${packet.row.catalog_support_claim_allowed} | ${packet.row.api_condition} | ${packet.row.aggregated_query} | [${packet.path.replace(/^data\/apiservice-coverage\/promotion-reviews\//, "")}](./${packet.path.replace(/^data\/apiservice-coverage\/promotion-reviews\//, "")}) |`).join("\n")}

## Rule

An APIService promotion packet means the selected chart/base has enough evidence
to review catalog scope. It does not claim production support. Promotion still
needs selected base scope, CRD ownership, webhook readiness, scan/gate
disposition, and evidence freshness decisions.

Regenerate:

~~~sh
npm run apiservice:coverage
npm run apiservice:coverage:verify
~~~
`;
}

function maintainedBasesFor(recipeDir) {
  const revisionRoot = join(repoRoot, recipeDir, "revisions");
  if (!existsSync(revisionRoot)) return "";
  return readDirNames(revisionRoot).join(";");
}

function workOrderFor(row) {
  const ref = `${row.chart}@${row.source_version}`;
  if (ref === "kedacore/keda@2.19.0") {
    return {
      priority: 1,
      chart: row.chart,
      version: row.source_version,
      current_state: row.coverage_status,
      work_type: "catalog-promotion-decision",
      owner_hint: "catalog-review",
      first_task: "decide whether KEDA enters a catalog promotion wave using the two-cluster parity and ConfigHub OCI APIService receipts",
      receipts_to_add: "production disposition and support decision if selected as catalog-supported",
      done_when: "KEDA has either a target-scoped production/support decision or a named reason to stay proof-grade",
      evidence: row.evidence,
    };
  }
  if (ref === "metrics-server/metrics-server@3.13.0") {
    return {
      priority: 8,
      chart: row.chart,
      version: row.source_version,
      current_state: row.coverage_status,
      work_type: "keep-fresh-pattern",
      owner_hint: "support-lane",
      first_task: "keep the Metrics Server runtime/GitOps aggregation receipt fresh and reuse its checks as the next chart pattern",
      receipts_to_add: "fresh runtime/GitOps receipt when chart, base, cluster profile, or controller changes",
      done_when: "existing api-aggregation-observed row remains fresh and reproducible",
      evidence: row.evidence,
    };
  }
  if (ref === "bitnami/metrics-server@7.4.12") {
    return {
      priority: 5,
      chart: row.chart,
      version: row.source_version,
      current_state: row.coverage_status,
      work_type: "duplicate-chart-decision",
      owner_hint: "catalog-review",
      first_task: "decide whether Bitnami Metrics Server should be imported separately or routed to the existing upstream Metrics Server catalog entry",
      receipts_to_add: "recipe/import candidate if supported separately; otherwise a catalog refusal/routing note",
      done_when: "the row is either modeled with APIService readiness or intentionally refused as a duplicate package route",
      evidence: row.evidence,
    };
  }
  if (ref === "k8s-dashboard/kubernetes-dashboard@7.14.0") {
    return {
      priority: 2,
      chart: row.chart,
      version: row.source_version,
      current_state: row.coverage_status,
      work_type: "recipe-import-plus-runtime-proof",
      owner_hint: "catalog-import",
      first_task: "create the recipe/import candidate, then add APIService readiness and runtime aggregation checks",
      receipts_to_add: "source lock; dependency lock; base render receipt; APIService object/workload receipts; APIService Available=True or dashboard API query receipt",
      done_when: "the chart has a maintained recipe row plus a pass/watch/refused aggregation receipt",
      evidence: row.evidence,
    };
  }
  if (row.coverage_status === "compatible-base-created-needs-standard-lanes") {
    return {
      priority: 2,
      chart: row.chart,
      version: row.source_version,
      current_state: row.coverage_status,
      work_type: "compatible-base-standard-lanes",
      owner_hint: "recipe-base-and-live-lane",
      first_task: "run ConfigHub proof, local live, live Helm-vs-ConfigHub parity, and APIService runtime contract for apiservice-v1-capability",
      receipts_to_add: "ConfigHub proof; local live; live Helm-vs-ConfigHub parity; APIService Available=True plus aggregated API query receipt",
      done_when: "the maintained apiservice-v1-capability base has live aggregation evidence through the standard lanes",
      evidence: row.evidence,
    };
  }
  if (row.coverage_status === "target-api-version-refused") {
    if (row.capability_candidate_status === "live-aggregation-observed") {
      return {
        priority: 2,
        chart: row.chart,
        version: row.source_version,
        current_state: row.coverage_status,
        work_type: "promote-compatibility-base-candidate",
        owner_hint: "recipe-base-and-live-lane",
        first_task: "promote the apiservice-v1 capability-profile candidate into a maintained base, then run the normal proof and live lanes",
        receipts_to_add: "variant revision; installer package base; ConfigHub proof; local live; live Helm-vs-ConfigHub parity; APIService runtime contract",
        done_when: "a maintained base renders apiregistration.k8s.io/v1/APIService and has live aggregation evidence through the standard lanes",
        evidence: row.evidence,
      };
    }
    return {
      priority: 9,
      chart: row.chart,
      version: row.source_version,
      current_state: row.coverage_status,
      work_type: "target-compatibility-recorded",
      owner_hint: "catalog-review",
      first_task: "no rerun is useful for the recorded target profile until the chart or compatibility base renders a supported APIService API version",
      receipts_to_add: "none for the recorded target profile; add a new runtime aggregation receipt only after a compatible render path exists",
      done_when: "target compatibility decision records the refusal and the row stays proof-grade for that target profile",
      evidence: row.evidence,
    };
  }
  if (row.coverage_status === "target-api-version-blocked") {
    return {
      priority: 3,
      chart: row.chart,
      version: row.source_version,
      current_state: row.coverage_status,
      work_type: "target-compatibility-decision",
      owner_hint: "catalog-review",
      first_task: "choose a supported chart version, compatibility base, or target Kubernetes profile before rerunning live APIService observation",
      receipts_to_add: "target compatibility decision; rerun local/APIService observation if a compatible target or base is selected",
      done_when: "the chart has either a compatible live APIService observation or a named unsupported-target decision",
      evidence: row.evidence,
    };
  }
  if (row.coverage_status === "source-signal-not-rendered-in-maintained-bases") {
    return {
      priority: 9,
      chart: row.chart,
      version: row.source_version,
      current_state: row.coverage_status,
      work_type: "render-path-recorded",
      owner_hint: "catalog-review",
      first_task: "no runtime APIService test is owed for the current maintained bases; create an APIService-enabled base only if product chooses to support that path",
      receipts_to_add: "none for current maintained bases; add runtime aggregation receipt if a future base enables the APIService render path",
      done_when: "render-path notes record the conditional dependency path and the current bases remain APIService-free",
      evidence: row.evidence,
    };
  }
  return {
    priority: 4,
    chart: row.chart,
    version: row.source_version,
    current_state: row.coverage_status,
    work_type: "recipe-import-plus-runtime-proof",
    owner_hint: "catalog-import",
    first_task: "create the recipe/import candidate, then add APIService readiness and runtime aggregation checks",
    receipts_to_add: "source lock; dependency lock; base render receipt; APIService object/workload receipts; APIService Available=True or target-specific API query receipt",
    done_when: "the chart has a maintained recipe row plus a pass/watch/refused aggregation receipt",
    evidence: row.evidence,
  };
}

function summaryMarkdown(rows, workOrders, maintainedRows, maintainedExtraRows, capabilityCandidates) {
  const counts = countBy(rows, (row) => row.coverage_status);
  const catalogRows = rows.filter((row) => row.catalog_status === "catalog-supported");
  const sourceOnlyRows = rows.filter((row) => row.coverage_status === "source-detected-needs-recipe");
  const objectWorkloadRows = rows.filter((row) => row.api_object_observed === "yes" && row.workload_observed === "yes");
  const aggregationRows = rows.filter((row) => row.api_aggregation_observed === "yes");
  const maintainedCounts = countBy(maintainedRows, (row) => row.coverage_status);
  const activeWorkOrders = workOrders.filter((row) => !["keep-fresh-pattern", "render-path-recorded", "target-compatibility-recorded"].includes(row.work_type));
  const statusRows = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return `# Top-100 APIService Coverage

This generated report joins the source-scan APIService signal to maintained
recipe/package rows and committed runtime evidence.

APIService objects need a stricter runtime contract than ordinary rendered
objects. The desired object can match while Kubernetes API aggregation, CA
trust, or backing service readiness still fails. This report therefore keeps
four facts separate:

~~~text
rendered APIService object observed
backing workload observed
Helm-vs-ConfigHub live parity observed
aggregated API availability observed
~~~

## Current Reading

~~~text
source top-100 APIService rows:          ${rows.length}
maintained APIService recipe rows:       ${maintainedRows.length}
maintained rows outside source top-100:  ${maintainedExtraRows.length}
catalog-supported APIService rows:       ${catalogRows.length}
rows with API aggregation observation:   ${aggregationRows.length}
rows with object/workload observation:   ${objectWorkloadRows.length}
rows with two-cluster parity only:       ${rows.filter((row) => row.coverage_status === "two-cluster-parity-only").length}
rows still source-detected only:         ${sourceOnlyRows.length}
aggregated API availability receipts:    ${aggregationRows.length}
compatible capability bases created:     ${capabilityCandidates.filter((row) => row.promoted_base_status === "maintained-base-created").length}
capability-profile candidates observed:  ${capabilityCandidates.length}
active proof/import work orders:          ${activeWorkOrders.length}
~~~

Only rows with both an \`Available=True\` APIService condition and a successful
aggregated API query receipt claim aggregated API availability. Today that
evidence exists for Metrics Server and KEDA.

Prometheus Adapter also has a live-tested capability-profile route. Adding
\`apiregistration.k8s.io/v1\` to the render profile changes the chart's
APIService from the refused \`apiregistration.k8s.io/v1beta1\` object to a
target-supported \`apiregistration.k8s.io/v1\` object. That route is now a
maintained proof base, \`apiservice-v1-capability\`; it still needs the normal
ConfigHub, live, GitOps, and APIService runtime proof lanes before catalog
promotion.

## Coverage Status

| Status | Rows |
| --- | ---: |
${statusRows.map(([status, count]) => `| \`${status}\` | ${count} |`).join("\n")}

## Source Top-100 Rows

| Rank | Chart | Source version | Status | Object observed | Workload observed | Live parity | Aggregation observed | Next action |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- |
${rows.map((row) => `| ${row.rank} | \`${row.chart}\` | ${row.source_version} | \`${row.coverage_status}\` | ${row.api_object_observed} | ${row.workload_observed} | ${row.live_parity_observed} | ${row.api_aggregation_observed} | ${escapePipes(row.next_action)} |`).join("\n")}

## Maintained APIService Rows

This appendix includes maintained recipe/package rows with APIService source
signals even when the source chart sits outside the source top-100 slice. It
keeps target compatibility blockers visible without changing the source-top-100
counts above.

| Rank | Chart | Source version | Rendered APIService objects | Status | ConfigHub proof | Target block | Target decision | Next action |
| ---: | --- | --- | ---: | --- | --- | --- | --- | --- |
${maintainedRows.map((row) => `| ${row.rank} | \`${row.chart}\` | ${row.source_version} | ${row.rendered_api_service_count} | \`${row.coverage_status}\` | ${receiptExists(knownReceipts[`${row.chart}@${row.source_version}`]?.configHubProof) ? "yes" : "no"} | ${row.target_block_route ? `\`${row.target_block_route}\`` : "-"} | ${row.target_compatibility_decision ? `\`${row.target_compatibility_decision}\`` : "-"} | ${escapePipes(row.next_action)} |`).join("\n")}

Maintained status counts:

| Status | Rows |
| --- | ---: |
${[...maintainedCounts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([status, count]) => `| \`${status}\` | ${count} |`).join("\n")}

## Capability Profile Candidates

These rows are live-tested routes from a refused current base to a possible
future maintained base. They are not current catalog support claims.

| Chart | Candidate base | Maintained proof base | Added API versions | Render result | Live result | Receipt | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- |
${capabilityCandidates.map((row) => `| \`${row.chart}@${row.version}\` | \`${row.candidate_base}\` | ${row.promoted_base_status ? `\`${row.promoted_base}\` (${row.promoted_base_status})` : "-"} | ${escapePipes(row.added_api_versions)} | ${row.render_result} | ${row.live_result} | [receipt](./${row.path.replace(/^data\/apiservice-coverage\//, "")}) | ${escapePipes(row.next_action)} |`).join("\n")}

## Runtime Contract

APIService rows become trusted runtime evidence only when one committed receipt
records all of these facts for the selected chart/base:

| Fact | Why it matters |
| --- | --- |
| rendered APIService object observed | proves the desired aggregation object is present in the object set |
| backing workload observed | proves the APIService has a real server behind it |
| APIService \`Available=True\` observed | proves Kubernetes API aggregation accepted the route and trust chain |
| aggregated API query observed | proves a client can use the aggregated API, not only read the object |
| freshness timestamp recorded | lets support decide whether the observation is still usable |

Current contract rows:

| Chart | Receipt | Condition | Query | Freshness | Gaps |
| --- | --- | --- | --- | --- | --- |
${rows.map((row) => `| \`${row.chart}@${row.source_version}\` | ${row.aggregation_receipt ? `\`${row.aggregation_receipt}\`` : "-"} | ${row.api_condition_observed} | ${row.aggregated_query_observed} | ${row.freshness_observed} | ${escapePipes(row.contract_gaps)} |`).join("\n")}

## How To Use This

- \`api-aggregation-observed\` means committed runtime evidence records both
  APIService \`Available=True\` and a successful aggregated API query.
- \`object-and-workload-observed\` means the APIService object and backing
  workload were observed in committed receipts. It is still not an aggregated
  API availability claim.
- \`two-cluster-parity-only\` means regular Helm and \`cub installer\` reached
  live semantic parity, but there is no dedicated APIService observation.
- \`modeled-needs-runtime-observation\` means recipe proof exists, but runtime
  APIService evidence is missing.
- \`target-api-version-refused\` means a target-scoped compatibility decision
  records that the rendered APIService API version is unsupported for the tested
  target profile. It is not a global chart refusal.
- \`compatible-base-created-needs-standard-lanes\` means a compatible maintained
  proof base exists, but it still needs ConfigHub proof, live, GitOps, parity,
  and APIService runtime evidence before stronger support claims.
- \`source-signal-not-rendered-in-maintained-bases\` means the source scan found
  APIService templates, but the maintained recipe bases do not render APIService
  objects. Runtime aggregation evidence is not owed until a base enables that
  path.
- \`source-detected-needs-recipe\` means the source scan found an APIService,
  but the chart is not yet a maintained recipe/package row.

## Files

| File | Purpose |
| --- | --- |
| \`top100-apiservice-coverage.csv\` | One row per source top-100 chart that renders APIService objects. |
| \`maintained-apiservice-coverage.csv\` | Maintained recipe/package rows with APIService source signals, including rows outside the source top-100 slice. |
| \`render-path-notes.md\` | Maintained rows where APIService source signals are conditional or vendored but not rendered by current bases. |
| \`render-path-notes.csv\` | Spreadsheet-ready render-path decisions. |
| \`target-compatibility-decisions.md\` | Target-scoped compatibility decisions for maintained rows that render unsupported APIService versions. |
| \`target-compatibility-decisions.csv\` | Spreadsheet-ready target compatibility decisions. |
| \`capability-profile-candidates.md\` | Live-tested capability-profile candidates that can become future maintained bases. |
| \`capability-profile-candidates.csv\` | Spreadsheet-ready capability-profile candidate index. |
| \`capability-profile-candidates/*.yaml\` | Candidate receipts with render and live rehearsal evidence. |
| \`promotion-reviews/README.md\` | APIService promotion-review packets for rows with enough runtime evidence to review catalog scope. |
| \`promotion-reviews/promotion-reviews.csv\` | Spreadsheet-ready APIService promotion-review packet index. |
| \`work-orders.md\` | Human next-proof queue for APIService charts. |
| \`work-orders.csv\` | Spreadsheet-ready next-proof queue for assignment and reruns. |
| \`data/quirk-work-queue/top100-queue.csv\` | Source quirk queue that currently carries the APIService hard gap. |
| \`runs/top20-local-kind/metrics-server-default/observation-receipt.json\` | Metrics Server object/workload observation evidence. |
| \`data/runtime-gitops/receipts/metrics-server-metrics-server/default/latest.yaml\` | Metrics Server APIService Available=True and \`kubectl top nodes\` evidence. |
| \`data/runtime-gitops/receipts/kedacore-keda/default/latest.yaml\` | KEDA ConfigHub OCI/Argo runtime evidence: workloads ready, APIService Available=True, and aggregated API query pass. |
| \`runs/live-kind-parity/*/receipt.yaml\` | Two-cluster Helm-vs-\`cub installer\` parity evidence. |

Regenerate:

~~~sh
npm run apiservice:coverage
npm run apiservice:coverage:verify
~~~
`;
}

function workOrdersMarkdown(rows) {
  return `# APIService Proof Work Orders

This generated queue turns the APIService coverage report into assignable
proof work. APIService rows are high value because a rendered object can match
regular Helm while Kubernetes API aggregation still fails after apply.

## Work Queue

| Priority | Chart | Version | Current state | Work type | First task | Done when |
| ---: | --- | --- | --- | --- | --- | --- |
${rows.map((row) => `| ${row.priority} | \`${row.chart}\` | ${row.version} | \`${row.current_state}\` | \`${row.work_type}\` | ${escapePipes(row.first_task)} | ${escapePipes(row.done_when)} |`).join("\n")}

## Receipt Contract

For a row to become \`api-aggregation-observed\`, it needs committed evidence
for the selected chart/base:

~~~text
rendered APIService object observed
backing workload observed
APIService Available=True observed
aggregated API query or target-specific equivalent observed
freshness timestamp recorded
~~~

KEDA now has both two-cluster parity and ConfigHub OCI/Argo API aggregation
evidence. Its next question is product scope: whether to promote it to a
catalog-supported entry for a named target profile, or keep it proof-grade.
Kubernetes Dashboard, Datadog, and Bitnami Metrics Server need import/catalog
decisions before a runtime aggregation receipt can close the gap. Prometheus
Adapter has a maintained recipe and the old bases render an APIService version
the tested target does not serve. The compatible \`apiservice-v1-capability\`
proof base now exists and has candidate live evidence; the next task is to run
the standard ConfigHub, live, parity, and APIService runtime lanes for that
maintained base. Goldilocks and
VPA have render-path notes: their current maintained bases do not render
APIService objects, so they do not owe runtime aggregation evidence unless a
future base enables that path.

## Files

| File | Purpose |
| --- | --- |
| \`top100-apiservice-coverage.csv\` | Current APIService state per top-100 source row. |
| \`work-orders.csv\` | Same queue in spreadsheet form. |
| \`render-path-notes.md\` | Render-path decisions for maintained rows whose APIService source signals are not active in current bases. |
| \`target-compatibility-decisions.md\` | Target-scoped compatibility decisions for maintained rows that render unsupported APIService versions. |
| \`capability-profile-candidates.md\` | Live-tested candidate bases for target-compatible APIService rendering. |
| \`promotion-reviews/README.md\` | APIService promotion-review packets for rows with enough runtime evidence to discuss catalog scope. |
| \`data/runtime-gitops/receipts/metrics-server-metrics-server/default/latest.yaml\` | Existing Metrics Server pattern receipt. |
| \`data/runtime-gitops/receipts/kedacore-keda/default/latest.yaml\` | KEDA ConfigHub OCI/Argo APIService receipt. |

Regenerate:

~~~sh
npm run apiservice:coverage
npm run apiservice:coverage:verify
~~~
`;
}

function renderPathMarkdown(rows) {
  return `# APIService Render-Path Notes

This generated note covers maintained charts where the source scan finds
APIService-capable templates, but the maintained recipe bases render zero
APIService objects. These rows should not be treated as runtime API aggregation
failures. They are render-path decisions.

## Current Rows

| Chart | Version | Source APIService count | Rendered APIService count | Maintained bases | Conditional dependencies | Conclusion |
| --- | --- | ---: | ---: | --- | --- | --- |
${rows.map((row) => `| \`${row.chart}\` | ${row.version} | ${row.source_api_service_count} | ${row.rendered_api_service_count} | ${escapePipes(row.maintained_bases)} | ${escapePipes(row.conditional_dependencies || "-")} | ${escapePipes(row.conclusion)} |`).join("\n")}

## How To Use This

When a row appears here, the chart still contains APIService-related source
paths, usually inside optional vendored dependencies. The maintained bases do
not render those objects, so live API aggregation evidence is not required for
the current support claim.

If a future base enables one of the listed dependency conditions, that base
must move out of this note and into the runtime APIService contract:

~~~text
rendered APIService object observed
backing workload observed
APIService Available=True observed
aggregated API query observed
freshness timestamp recorded
~~~

## Evidence

| Chart | Dependency sources | Evidence |
| --- | --- | --- |
${rows.map((row) => `| \`${row.chart}@${row.version}\` | ${escapePipes(row.dependency_sources || "-")} | ${escapePipes(row.evidence)} |`).join("\n")}

Regenerate:

~~~sh
npm run apiservice:coverage
npm run apiservice:coverage:verify
~~~
`;
}

function targetDecisionMarkdown(rows) {
  return `# APIService Target Compatibility Decisions

This generated note lists APIService rows where the maintained recipe renders
APIService objects, but the tested target profile does not support the rendered
API version or equivalent prerequisite.

These are target-scoped support decisions. They do not claim that the upstream
chart is unusable everywhere, and they do not silently patch Helm output.

## Current Decisions

| Chart | Version | Status | Decision | Target block | Receipt | Next action |
| --- | --- | --- | --- | --- | --- | --- |
${rows.map((row) => `| \`${row.chart}\` | ${row.version} | \`${row.status}\` | \`${row.decision}\` | ${row.target_block_route ? `\`${row.target_block_route}\`` : "-"} | \`${row.receipt}\` | ${escapePipes(row.next_action)} |`).join("\n")}

## Claim Boundary

| Chart | Not claimed |
| --- | --- |
${rows.map((row) => `| \`${row.chart}@${row.version}\` | ${escapePipes(row.claims_not_made)} |`).join("\n")}

Regenerate:

~~~sh
npm run apiservice:coverage
npm run apiservice:coverage:verify
~~~
`;
}

function capabilityCandidateMarkdown(rows) {
  return `# APIService Capability Profile Candidates

Generated. Do not edit by hand.

These rows record live-tested render-profile routes from a refused current base
to a compatible capability profile. Some may already be maintained proof bases.
They are not catalog support claims, and they do not silently patch upstream
Helm output.

## Current Candidates

| Chart | Candidate base | Maintained proof base | Added API versions | Baseline API version | Candidate API version | Render result | Live result | APIService Available | Aggregated query | Receipt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${rows.map((row) => `| \`${row.chart}@${row.version}\` | \`${row.candidate_base}\` | ${row.promoted_base_status ? `\`${row.promoted_base}\` (${row.promoted_base_status})` : "-"} | ${escapePipes(row.added_api_versions)} | \`${row.baseline_api_version}\` | \`${row.candidate_api_version}\` | ${row.render_result} | ${row.live_result} | ${row.api_service_available} | ${row.aggregated_query} | [receipt](./${row.path.replace(/^data\/apiservice-coverage\//, "")}) |`).join("\n")}

## Rule

A capability-profile candidate means a render-time target fact was tested and
observed live. It does not become part of the supported catalog until a
maintained base exists and the normal ConfigHub proof, local live, live
Helm-vs-ConfigHub parity, and APIService runtime contract all pass for that
base.

| Chart | Next action |
| --- | --- |
${rows.map((row) => `| \`${row.chart}@${row.version}\` | ${escapePipes(row.next_action)} |`).join("\n")}

Regenerate:

~~~sh
npm run apiservice:coverage
npm run apiservice:coverage:verify
~~~
`;
}

function receiptExists(path) {
  return Boolean(path) && existsSync(join(repoRoot, path));
}

function renderedApiServiceEvidence(recipePath) {
  if (!recipePath) return { count: 0, evidence: "" };
  const recipeRoot = join(repoRoot, dirname(recipePath));
  const revisionRoot = join(recipeRoot, "revisions");
  if (!existsSync(revisionRoot)) return { count: 0, evidence: "" };
  const variants = readDirNames(revisionRoot);
  let count = 0;
  const evidence = [];
  for (const variant of variants) {
    const inventoryPath = join(revisionRoot, variant, "r001", "rendered", "object-inventory.yaml");
    if (!existsSync(inventoryPath)) continue;
    const inventory = readYaml(inventoryPath);
    const objects = inventory.spec?.objects ?? inventory.objects ?? [];
    const apiObjects = objects.filter((object) =>
      object.kind === "APIService" ||
      String(object.identity ?? "").includes("|APIService|") ||
      String(object.apiVersion ?? "").startsWith("apiregistration.k8s.io/")
    );
    count += apiObjects.length;
    if (apiObjects.length > 0) evidence.push(relativeRepo(inventoryPath));
  }
  return { count, evidence: evidence.join(";") };
}

function readDirNames(path) {
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function observationHasPassCheck(path, prefix) {
  if (!receiptExists(path)) return false;
  const receipt = JSON.parse(readFileSync(join(repoRoot, path), "utf8"));
  return (receipt.spec?.checks ?? []).some((checkItem) => checkItem.result === "pass" && String(checkItem.name ?? "").startsWith(prefix));
}

function objectSetHasAPIService(path) {
  if (!receiptExists(path)) return false;
  const receipt = JSON.parse(readFileSync(join(repoRoot, path), "utf8"));
  return (receipt.predicate?.evidence?.objectSet?.objects ?? []).some((object) =>
    object.status === "matched" && object.id?.kind === "APIService"
  );
}

function receiptVerdict(path) {
  if (!receiptExists(path)) return "";
  const receipt = JSON.parse(readFileSync(join(repoRoot, path), "utf8"));
  return String(receipt.predicate?.verdict ?? "");
}

function runtimeGitOpsAggregationEvidence(path) {
  if (!receiptExists(path)) return evidenceResult({ path });
  const receipt = readYaml(join(repoRoot, path));
  const apiServiceAvailable = receipt.spec?.runtime?.apiService?.available === true;
  const metricsApiPass = (receipt.spec?.checks ?? []).some((checkItem) => checkItem.name === "metrics-api" && checkItem.result === "pass");
  const aggregatedApiPass = receipt.spec?.runtime?.aggregatedApiQuery?.result === "pass" ||
    (receipt.spec?.checks ?? []).some((checkItem) => checkItem.name === "aggregated-api-query" && checkItem.result === "pass");
  const observedAt = Boolean(receipt.spec?.observedAt);
  const resultPass = receipt.spec?.result === "pass";
  return evidenceResult({
    path,
    condition: apiServiceAvailable,
    query: metricsApiPass || aggregatedApiPass,
    freshness: observedAt,
    workload: runtimeGitOpsHasWorkload(path),
    contract: resultPass && apiServiceAvailable && (metricsApiPass || aggregatedApiPass) && observedAt,
  });
}

function runtimeGitOpsHasWorkload(path) {
  if (!receiptExists(path)) return false;
  const receipt = readYaml(join(repoRoot, path));
  if (receipt.spec?.runtime?.deployment?.ready) return true;
  return (receipt.spec?.runtime?.deployments ?? []).some((deployment) =>
    Number(deployment.readyReplicas ?? 0) > 0 && Number(deployment.replicas ?? 0) > 0
  );
}

function kindParityAggregationEvidence(paths) {
  const usable = paths.filter(receiptExists);
  if (usable.length === 0) return evidenceResult({});
  for (const path of usable) {
    const receipt = readYaml(join(repoRoot, path));
    const helmItems = receipt.spec?.legs?.regularHelm?.runtime?.apiServices?.items ?? [];
    const installerItems = receipt.spec?.legs?.cubInstallerApply?.runtime?.apiServices?.items ?? [];
    const itemsPass = [helmItems, installerItems].every((items) =>
      items.length > 0 && items.every((item) =>
        item.available === true &&
        item.conditionStatus === "True" &&
        item.queryResult === "pass" &&
        /^[a-f0-9]{64}$/.test(item.querySHA256 ?? "")
      )
    );
    const observedAt = Boolean(receipt.spec?.observedAt ?? receipt.spec?.run?.observedAt);
    if (receipt.spec?.result === "pass" && itemsPass && observedAt) {
      return evidenceResult({
        path,
        condition: true,
        query: true,
        freshness: true,
        workload: true,
        contract: true,
      });
    }
  }
  return evidenceResult({ path: usable[0] });
}

function evidenceResult({ path = "", condition = false, query = false, freshness = false, workload = false, contract = false }) {
  return {
    path,
    condition: condition ? "yes" : "no",
    query: query ? "yes" : "no",
    freshness: freshness ? "yes" : "no",
    workload: workload ? "yes" : "no",
    contract: contract ? "pass" : "missing",
  };
}

function parseCsvFile(path) {
  const full = join(repoRoot, path);
  const text = readFileSync(full, "utf8").trim();
  if (!text) return [];
  const rows = parseCsv(text);
  const headers = rows[0] ?? [];
  return rows.slice(1).map((cols) => Object.fromEntries(headers.map((header, index) => [header, cols[index] ?? ""])));
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quote = false;
  for (let index = 0; index < text.length; index += 1) {
    const ch = text[index];
    if (quote) {
      if (ch === "\"" && text[index + 1] === "\"") {
        cell += "\"";
        index += 1;
      } else if (ch === "\"") {
        quote = false;
      } else {
        cell += ch;
      }
    } else if (ch === "\"") {
      quote = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  row.push(cell);
  rows.push(row);
  return rows;
}

function countBy(rows, keyFn) {
  const result = new Map();
  for (const row of rows) {
    const key = keyFn(row);
    result.set(key, (result.get(key) ?? 0) + 1);
  }
  return result;
}

function toCsv(rows) {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  return `${headers.join(",")}\n${rows.map((row) => headers.map((header) => csvCell(row[header])).join(",")).join("\n")}\n`;
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function q(value) {
  return JSON.stringify(String(value ?? ""));
}

function escapePipes(value) {
  return String(value ?? "").replaceAll("|", "\\|");
}
