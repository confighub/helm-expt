# Proof: Temporal + ConfigHub Rollout Authority (17 / 17 Checks)

*Empirical run: 14 November 2026 · Published checksum-verified macOS arm64 ConfigHub Hub + Temporal delivery add-on · Local Temporal dev service*

## What This Proves

**Execution context** (*where did the rollout stop?*) and **operational memory** (*is this proposed change still permissible?*) solve orthogonal failure modes and reinforce each other:
- **Temporal** provides durable execution: if a rollout worker crashes or is killed mid-workflow while waiting for human approval, a replacement worker resumes the exact workflow state automatically.
- **ConfigHub** provides revision-specific authority: approvals bind to an exact configuration revision and digest. If production's live head advances before delivery, the delivery adapter **refuses** to apply an older approval to a newer revision.

## Setup

- A real local Temporal development service running the Temporal worker starter.
- Separate `dev` and `production` live probes plus a disposable loopback ConfigHub server.
- An owner ConfigHub context holding approval rights, and a scoped read-only rollout worker key (no Temporal approval signal required).

## Observed Results (`17 / 17` Passing Checks)

| Stage | Observed Result |
|---|---|
| **Starter selected** | Approved Hub catalog `revision 2`, with a newer candidate pending. |
| **Before production approval** | `dev` ran `staging revision 3` and failed on attempt 1. `production` continued running `live revision 2` and succeeded on attempt 3. |
| **Rollout worker killed offline** | While the worker process was dead, the owner approved the pending ChangeOrder. `production` remained untouched on `live revision 2`. |
| **Replacement worker started** | The replacement worker resumed the existing Temporal workflow, finished in **`2.141 seconds`**, and delivered approved `live revision 3`. The production probe verified the delivered revision, policy values, digest, and behavior. |
| **Live head mutated before delivery** | A newer ChangeOrder overtook the two-attempt revision. The delivery adapter rejected the requested revision and refused to reuse the older approval for the newer head. Production remained safely on its previously delivered policy. |

*Unit tests also verified that long approval waits start a new workflow history referencing the same ChangeOrder and skip redundant `dev` setup on resume. An optional notification variant passed `19 / 19` checks.*

## Architectural Takeaway

When a fleet rollout breaks halfway through:
- **Temporal** knows where execution stopped.
- **ConfigHub** knows whether the proposed change is still permissible.
- **Live systems** report what actually happened.

You can rehearse the cold-handoff equivalent offline in 60 seconds with Zero Hub: `cub agent story cold-handoff`.

## Scope & Limits

- Scripted local integration test against a local Temporal development service (not a hosted production workload or Temporal cluster outage).
- Plain-tools agent comparison and external-user trials remain open.

← Back to [Capabilities & Authority Boundary](../capabilities.md) · [Developer Intro](../intro.md)
