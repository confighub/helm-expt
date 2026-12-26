# Proof: Outer-Loop Learning — Adding a Policy Rule Across 100 Running Apps

*Empirical run: 3 November 2026 · 3 repeated runs · 100 apps (300 app Spaces + 4 shared/pattern Spaces) on ConfigHub 0.9.0*

## What This Proves

In an **AI Operations Factory**, discovering a lesson is only half the Outer Loop — the harder problem is **proving that a new policy rule actually reaches every affected system** without breaking unaffected ones.

When a team adds a new validation rule (`vet-cel`) after a flawed release is already deployed:
1. Existing Spaces initially still evaluate against the rules snapshot from when they were created — ConfigHub detects and names all `300` unrefreshed Spaces immediately.
2. One bulk refresh (`cub space update --patch --where "Slug LIKE '%'" --refresh-triggers`) propagates the new rule across all `304` Spaces in **`0.6 s`**.
3. The rule blocks further releases of the exact **`10` affected apps** until fixed, while leaving the other **`90` healthy apps completely untouched**.

## Observed Output Sequence

```text
300 Spaces have not read a rule added or taken away since, and are still judged by the rules as they were:
  app-1-base, app-1-live, app-1-staging, app-10-base, ..., and 288 more
  to apply the rules as they are now: cub space update --patch --where "Slug LIKE '%'" --refresh-triggers

Stopped by the rules: each keeps what it last released, and releases nothing new until it is changed to fit.
  pattern-web/release-not-withdrawn/vet-cel, on 30 variants: app-10-base, app-10-live, app-10-staging, app-100-base, ...

Nothing is waiting for you.
```

## Measurements (Identical Across All 3 Runs)

| Metric (100 Apps) | Measured Result |
|---|---|
| Refreshing all `304` Spaces (`--refresh-triggers`) | **`0.6 s`** (every affected app surfaced immediately) |
| Pending-work status check | **`0.3 s`** |
| Affected apps on flawed release vs. apps blocked by rule | **`10` of `10`** |
| Affected apps fixed after next release approved & promoted | **`10` of `10`** (nothing stopped afterwards) |
| Unaffected apps modified or blocked | **`0` of `90`** (`90 / 90` untouched) |

## Architectural Takeaway

Writing a post-mortem bullet in `AGENTS.md` or a wiki does not guarantee existing services obey the lesson on their next deploy. ConfigHub's Outer Loop turns operational lessons into versioned triggers whose **fleet reach is explicitly tracked and verified**.

## Scope & Limits

- Scripted benchmark (a script created, refreshed, fixed, and approved all 100 apps).
- The rule gates each app's **next** release; currently running workloads keep running until the deployer rolls them forward or takes them down.
- Single-team Hub where one owner refreshed all Spaces; in multi-team organizations, each team refreshes its own Spaces.

← Back to [Capabilities & Authority Boundary](../capabilities.md) · [Developer Intro](../intro.md)
