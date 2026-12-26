# ConfigHub Field Stories — Agent Reference (36 Walkthroughs + Playable AI-Led Journeys)

> Human page: https://confighub.github.io/helm-expt/ai-agents/brief/stories.html
> Base walkthrough URL: `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/`
> Companion stack guides: `https://confighub.github.io/helm-expt/ai-agents/brief/with/index.md`

## Play Any Story Live (60–90s · Original Repo Is NEVER Modified)

Two safe isolated `/tmp` modes — works from CLI **or** in plain English inside Claude, Codex, or Antigravity:
1. **Synthetic sample app in `/tmp` (default):** runs on a tiny sample repo (`checkout-api`), never reads or copies your real repo.
2. **Secret-free rehearsal copy of *your* repo (`--from-repo .`):** copies only non-secret config files into `/tmp` (`.env*`, keys, and secrets are excluded & redacted), locks one real setting from your repo, and tests live `PreToolUse` holds before you touch your real workspace.

```bash
cub agent story                                  # list 9 flagship journeys (--all shows all 36 + 5 tools)
cub agent story 3-agents                         # David's 3-worktree story on synthetic sample app in /tmp
cub agent story 3-agents --from-repo .           # rehearse on a secret-free /tmp copy of YOUR repo
cub agent story cold-handoff                     # AI Ops Factory: kill agent mid-upgrade + mutate prod + cold handoff
cub agent story 3-agents --setup-only            # create 3 real worktrees + print 3-pane commands
cub agent claude --story prod-hold --with vercel --in nono
cub agent story 28 --cli                         # deterministic real-hook terminal proof (no AI CLI needed)
```

**3-step path from 60s trial to Enterprise:**
1. **Try safely (60s):** `cub agent story 3-agents` (sample app) or `--from-repo .` (secret-free copy of your repo).
2. **Use on your real repo (Zero Hub · MIT · offline):** `cub agent setup` — Space lives outside Git at `~/.confighub/agent-changes/` (covers `.env` & uncommitted edits, zero repo clutter).
3. **Team, sandboxes & Enterprise:** `cub agent push --cloud` (or optional Apple Silicon offline `cub server local up`) → scoped agent keys (HTTP `403` on prod), 1-tap approvals, and fleet GitOps/SSO.

- **Inside Claude / Codex / Antigravity chat (Terminal or Desktop):** type `/cub:story 3-agents` or plain English — *"Walk me through David's 3-agent story live in a scratch repo"* / *"Play the prod-hold story with Vercel"*.
- **9 Flagship Slugs:** `3-agents` (David's 3-worktree + Story 28), `cold-handoff` (AI Operations Factory: kill agent mid-upgrade + mutate prod + cold handoff + Outer Loop), `rds-lock` (Story 23), `prod-hold` (Story 27), `share-env` (Story 29), `sandbox` (`nono`/Daytona/Coder), `approval-gate` (Stories 13 & 11), `gitops-fleet` (Inventory + Argo/Flux), `app-config` (Structured YAML + OCI preview).

## Stage 1 · Plugin (Zero Hub mode — MIT, offline, 10-second install)
1. **Story 23 — Theo's first app** (`story-23-theo-first-app.html`): Records prompt + reason on every config edit from file #1 (`cub agent why`).
2. **Story 27 — Production waits** (`story-27-production-waits.html`): `PreToolUse` prod hold stops agents running `fly`/`vercel`/`heroku` prod commands until approved.
3. **Tool — GitOps Inventory** (`tool-inventory.html`): Maps Helm/Kustomize/Argo/Flux deployments read-only with no cluster or hub (`/cub:inventory`).
4. **Story 29 — Share working env** (`story-29-share-working-env.html`, Vo guide `with/env-share.md`): `cub agent share --proxy` / `cub agent join` delivers non-secret staging settings + capped proxy/X25519 keys into process memory with zero `.env` on disk or in Slack.
5. **Story 35 — Cross-console swarms** (`story-35-cross-console-swarms.html`, Vo guide `with/multi-agent.md`): Antigravity, Claude Code, and Codex share worktree reasons via `--git-common-dir`, block silent undos, and halt together (`cub agent halt`).
6. **Tool — nono, Daytona & AX sandboxes** (`tool-nono-daytona.html`, Vo guide `with/nono.md`): Blocks live keys before boot (`--mode test`) and captures tuned diffs + reasons on `SIGTERM` (`cub env exec --capture`).
7. **Story 31 — New 12-Factor + OCI Config Bundles** (`story-31-oci-config-bundles.html`): Validates structured YAML on every edit and packs immutable OCI bundles (`cub bundle build` / `podspec`) for Kubernetes 1.36+ `volumes[].image`.
8. **Story 32 — 20 Grafana Dashboards OCI** (`story-32-grafana-dashboards-oci.html`): Beats etcd's 1 MiB `ConfigMap` limit by packing ~1.6 MiB of dashboards into one OCI Image Volume.

## Stage 2 · Local Hub (laptop server: previews, Friday replay, approval gates)
9. **Story 13 — Sam's first hour** (`story-13-first-hour.html`): Starts a laptop hub with staging vs. prod and proves an agent cannot self-approve prod (`cub variant approve --change-order`).
10. **Story 26 — Staging in your own app** (`story-26-staging-in-your-own-app.html`): Adopts an existing repo as-is (`cub repo adopt`) without rewriting app files.
11. **Story 20 — Noor's staging** (`story-20-noors-staging.html`): Agent tunes staging memory freely while production waits for approval.
12. **Story 30 — Structured YAML -> ConfigMap** (`story-30-yaml-configmap.html`): Graduates past `.env` to typed `AppConfig/YAML` mounted at `/etc/<app>/` with rolling updates.
13. **Stories 3 & 4 — Hub per run & Preview branch** (`story-03-a-hub-per-agent-run.html`, `story-04-preview-a-change.html`): Forks disposable prod previews (`cub agent preview`), verifies live in Argo CD, deletes cleanly.
14. **Stories 2 & 7 — Keep changes & Next version** (`story-02-keep-your-changes.html`, `story-07-next-version.html`): Takes ~100 upstream updates months later while keeping every intentional local override and reason via 3-way base merge.
15. **Stories 18 & 21 — Fits pattern & Sized by load** (`story-18-dev-intent.html`, `story-21-ana-sized.html`): Measures CPU/memory under load, proposes new limits with evidence, enforces policy triggers.
16. **Stories 25 & 8 — Alice ships, Bob hardens & Agent config** (`story-25-alice-bob-hardened.html`, `story-08-agent-config.html`): Turns reviewer fixes or shared AI prompt/model settings into a versioned base every linked app inherits.
17. **Stories 1, 9 & 15 — Find fault, Git vs hub & The telling** (`story-01-find-the-fault.html`, `story-09-git-hub-and-running.html`, `story-15-the-telling.html`): Compares Git vs. hub vs. live cluster (`cub repo drift`) and exports plain Git files cleanly.
18. **Stories 5, 14 & 16 — Temporal, Sam's VM & App platform** (`starter-temporal-worker.html#testing`, `story-14-sam-vm.html`, `story-16-app-platform.html`): Delivers approved config to VMs, Temporal, Vercel, Fly, Heroku, or Unikraft with 1-command rollback (`cub agent deliver`).
19. **Story 19 — Sam's bad afternoon** (`story-19-recovery.html`): Emergency stop across all agent sessions (`cub agent halt`), key revoke, full audit, and clean rollback.

## Stage 3 · Cloud / VPC Hub (multi-machine swarms, SSO approvals, 50-cluster fleets)
20. **Story 12 — Laptop connects out** (`story-12-laptop-connects-out.html`): Keeps laptop hub private (0 inbound ports) and pushes finished config + reasons to Cloud Hub (`cub local connect`).
21. **Story 28 — Three agents, 0 shared chat** (`story-28-multi-agent-handoff.html`): Claude Code, Codex, and Antigravity use scoped service accounts to ship, harden, and recover `fx-api`.
22. **Stories 10 & 11 — A key each & Propose, not approve** (`story-10-a-key-each.html`, `story-11-propose-not-approve.html`): Per-actor scoped keys; server rejects out-of-scope writes and self-approval.
23. **Story 22 & Tool — Priya approves in Slack & PRs behind SSO** (`story-22-priya-slack.html`, `tool-record-pr-hub.html`): Alerts owners in Slack without letting chat text approve prod; records signed GitHub PR approvals under SSO.
24. **Story 33 — c3agent workstreams** (`story-33-c3agent-durable-config.html`, deck `../swarms.html`): Stops Thursday's swarm pod from silently reverting Monday's config fix using `.claude/settings.json` + optional `cub variant approve --change-order`.
25. **Story 34 — Google AX + Gateway** (`story-34-google-ax-durable-config.html`, deck `../swarms.html`): Pre-warms hooks across `suspend`/`resume`, injects Hub tokens via `Gateway`, and governs AX YAML as a ConfigHub Component.
26. **Stories 6, 17 & 24 — Fleet audit, Portal is agent & 1 base, 10 apps** (`story-06-what-runs-and-why.html`, `story-17-the-portal.html`, `story-24-company-base.html`, Vo guide `with/helm-fleet.md`): Queries every cluster/customer in one command, replaces Backstage portals, and rolls one base update across fleets.

## Hosted Platform Live Transcripts
- **Vercel (`starter-vercel.html`):** Preview `max-age=30`, prod `max-age=60`, prod push refused until approved.
- **Daytona (`starter-daytona.html`):** 360 jobs at 120 vs 240 batch, sandbox deleted, winning setting + reason preserved in staging.
- **Unikraft (`starter-unikraft.html`):** Incident banner on staging vs normal copy on prod using the exact same image digest.
- **Fly.io (`../docs/rails-on-fly.html#testing`):** Two Rails apps inherit daily support hours while preserving per-app coral/indigo themes.
