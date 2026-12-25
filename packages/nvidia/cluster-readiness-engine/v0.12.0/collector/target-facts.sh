#!/bin/sh
set -eu

base="${INSTALLER_BASE:-default}"
check_mode="${TARGET_FACT_CHECK_MODE:-record}"

emit_empty() {
  cat <<YAML
targetFacts:
  requiredSecrets: []
  requiredCRDs: []
  requiredValues: []
  requiredObjectStores: []
  requiredTopology: null
targetFactChecks:
  base: "$base"
  mode: not-required
  result: pass
YAML
}

live_check_secret() {
  namespace="$1"
  name="$2"
  key="$3"
  if ! command -v kubectl >/dev/null 2>&1; then
    echo "kubectl is required for TARGET_FACT_CHECK_MODE=live" >&2
    exit 1
  fi
  if ! kubectl -n "$namespace" get secret "$name" >/dev/null 2>&1; then
    echo "required Secret $namespace/$name was not found" >&2
    exit 1
  fi
  if [ -z "$key" ]; then
    return 0
  fi
  if ! kubectl -n "$namespace" get secret "$name" -o yaml | awk -v key="$key" '$1 == key ":" { found=1 } END { exit found ? 0 : 1 }'; then
    echo "required Secret $namespace/$name is missing key $key" >&2
    exit 1
  fi
}

live_check_crd() {
  name="$1"
  if ! command -v kubectl >/dev/null 2>&1; then
    echo "kubectl is required for TARGET_FACT_CHECK_MODE=live" >&2
    exit 1
  fi
  if ! kubectl get crd "$name" >/dev/null 2>&1; then
    echo "required CRD $name was not found" >&2
    exit 1
  fi
}

live_check_min_schedulable_nodes() {
  required="$1"
  if ! command -v kubectl >/dev/null 2>&1; then
    echo "kubectl is required for TARGET_FACT_CHECK_MODE=live" >&2
    exit 1
  fi
  count="$(kubectl get nodes -o jsonpath='{range .items[*]}{.spec.unschedulable}{"\n"}{end}' | awk '$1 != "true" { c++ } END { print c + 0 }')"
  if [ "$count" -lt "$required" ]; then
    echo "required at least $required schedulable node(s); found $count" >&2
    exit 1
  fi
}

case "$base" in
  'default')
    if [ "$check_mode" = "live" ]; then
      live_check_crd 'bandwidthmeasurements.nvcre.nvidia.com'
      live_check_crd 'certifications.nvcre.nvidia.com'
      live_check_crd 'goodputmeasurements.nvcre.nvidia.com'
      live_check_crd 'jobs.nvcre.nvidia.com'
      live_check_crd 'logprofiles.nvcre.nvidia.com'
      live_check_crd 'workflows.nvcre.nvidia.com'
      live_check_crd 'workloadruns.nvcre.nvidia.com'
      live_check_crd 'servicemonitors.monitoring.coreos.com'
      result="pass"
    else
      result="recorded"
    fi
    cat <<YAML
targetFacts:
  requiredSecrets: []

  requiredCRDs:
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: bandwidthmeasurements.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: default
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: certifications.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: default
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: goodputmeasurements.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: default
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: jobs.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: default
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: logprofiles.nvcre.nvidia.com
    purpose: CRD included in this base; it must be established before Kubernetes accepts
      the four rendered LogProfile objects
    sourceVariant: default
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: workflows.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: default
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: workloadruns.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: default
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: servicemonitors.monitoring.coreos.com
    purpose: Prometheus Operator ServiceMonitor CRD required before Kubernetes accepts
      the rendered ServiceMonitor object; the chart does not ship it
    sourcePath: ../../../prometheus-community/kube-prometheus-stack/88.6.3/revisions/default/r001/rendered/release-objects.yaml
    sourceVariant: prometheus-community/kube-prometheus-stack@88.6.3/default

  requiredValues: []

  requiredObjectStores: []

  requiredTopology: null

targetFactChecks:
  base: "default"
  mode: "$check_mode"
  result: "$result"
YAML
    ;;
  'aicr-eks-training')
    if [ "$check_mode" = "live" ]; then
      live_check_crd 'bandwidthmeasurements.nvcre.nvidia.com'
      live_check_crd 'certifications.nvcre.nvidia.com'
      live_check_crd 'goodputmeasurements.nvcre.nvidia.com'
      live_check_crd 'jobs.nvcre.nvidia.com'
      live_check_crd 'logprofiles.nvcre.nvidia.com'
      live_check_crd 'workflows.nvcre.nvidia.com'
      live_check_crd 'workloadruns.nvcre.nvidia.com'
      result="pass"
    else
      result="recorded"
    fi
    cat <<YAML
targetFacts:
  requiredSecrets: []

  requiredCRDs:
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: bandwidthmeasurements.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: aicr-eks-training
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: certifications.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: aicr-eks-training
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: goodputmeasurements.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: aicr-eks-training
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: jobs.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: aicr-eks-training
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: logprofiles.nvcre.nvidia.com
    purpose: CRD included in this base; it must be established before Kubernetes accepts
      the four rendered LogProfile objects
    sourceVariant: aicr-eks-training
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: workflows.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: aicr-eks-training
  - applyMode: server-side
    deliveryLanes:
    - regularHelm
    - cubInstallerApply
    - configHubKubectlApply
    - configHubOciArgo
    name: workloadruns.nvcre.nvidia.com
    purpose: CRD included in this base and applied before the controller that reconciles
      it
    sourceVariant: aicr-eks-training

  requiredValues: []

  requiredObjectStores: []

  requiredTopology: null

targetFactChecks:
  base: "aicr-eks-training"
  mode: "$check_mode"
  result: "$result"
YAML
    ;;
  *)
    emit_empty
    ;;
esac
