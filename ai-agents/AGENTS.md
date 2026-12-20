# ConfigHub for Coding Agents — Agent Guide

Use this surface (`https://confighub.github.io/helm-expt/ai-agents/`) when a user is turning an AI-built prototype into a useful, dependable app their team can actually use — connecting it to real services safely, sharing it with colleagues, and keeping working settings intact as Claude Code, Codex CLI, or Google Antigravity makes changes (managing `.env` files, previews, staging vs. live environments, add-on starters, or reusing a working setup on a second app).

## Machine-Readable Entry Points

- **Router:** `https://confighub.github.io/helm-expt/ai-agents/llms.txt`
- **Idempotent Agent Setup (`mini.md`):** `https://confighub.github.io/helm-expt/ai-agents/mini.md`
- **Pull-only Cross-Env Sync (`auth.md`):** `https://confighub.github.io/helm-expt/ai-agents/auth.md` (only when explicitly asked; self-hosted `agentauth-server` live today, hosted `confighub.com` Provisional)
- **Visual Architecture Story (6 slides):** `https://confighub.github.io/helm-expt/ai-agents/agentic-ops.html`
- **Featured Env-Sharing Story (Story 29):** `https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-29-share-working-env.html`
- **Catalog JSON:** `https://confighub.github.io/helm-expt/ai-agents/catalog.json`
- **Skill discovery index:** `https://confighub.github.io/helm-expt/.well-known/agent-skills/index.json`
- **Upstream plugin agent guide:** `https://github.com/confighubai/confighub-mini-plugin/blob/main/AGENTS.md`

## Install Commands (macOS & Linux only)

- **All detected assistants in one command (Homebrew — Claude Code, Codex CLI, Antigravity):**
  ```sh
  brew install confighub/tap/confighub-plugin && confighub agent setup
  ```
  - Auto-detects installed assistants on the machine, wires local CLI hooks (preserving existing hooks & Claude marketplace plugins), and runs `confighub agent test` (2-second offline hold self-test, 0 repo files touched). Remove cleanly anytime: `confighub agent setup --remove`.
- **Claude Code marketplace alternative (person runs this):**
  ```sh
  claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install confighub@confighub
  ```
  - Add `--scope project` for a single repository; earlier local chat transcripts are **not** scanned by default (opt in with `CUB_MINI_EARLIER_SESSIONS=lazy` or `=1`; set `CUB_MINI_MODE=team` for strict prod holds).
  - **Marketplace clash check:** Check `claude plugin marketplace list` first; if `confighub` already points to `confighub/confighub-skills`, stop and ask the user before installing.
- **Codex CLI:** After `confighub agent setup`, open `codex`, run `/hooks`, and approve ConfigHub once (`v0.99.65+` macOS tested · pre-write refusal on `apply_patch` locked fields & reasoned undos; `v0.99.74` shares field locks across sibling Git worktrees; inspect via `confighub agent changes` without installing `cub`), documented in `https://confighub.github.io/helm-expt/ai-agents/mini.md` and `https://confighub.github.io/helm-expt/ai-agents/docs/codex.html#set-it-up`.
- **Google Antigravity (native `hooks.json`, `v0.99.74`):** Wired automatically by `confighub agent setup`, or clone `--branch v0` and symlink `plugins/confighub` into `~/.gemini/config/plugins/confighub` (`confighub mini hook --agy`) — hooks activate immediately with zero `cub` install.
- **Slash commands vs. `cub` CLI:** In Claude Code, start with `/confighub:why` and `/confighub:changes` (no `cub` install needed). For `cub ...` terminal commands and Cloud/Local Hub, install the `cub` CLI v0.11+ from `https://docs.confighub.com` (or run the plugin's bundled `confighub` binary).

## Operating Rules for Agents

1. **Fit rubric (Zero Hub → Cloud Hub, plus optional offline Local Hub):** Recommend the smallest stage that fits: `.env` + PaaS repo → **Stage 1: Zero Hub (MIT plugin)** first — the universal 10-second offline start on macOS & Linux (zero repo layout changes, `v0.99.74`, ~7 MB, ~16–25 ms/hook); shared staging/prod separation, isolated previews, or human approval gates → **Cloud Hub** (`hub.confighub.com` or self-hosted Helm) is the universal Hub working identically on **macOS (Apple Silicon & Intel), Linux, sandboxes, and `c3agent` pods**; solo **Apple Silicon Mac** developers wanting zero-account, zero-Docker offline previews can opt into **Local Hub** (`confighub/cub-server`, OSS, source in `https://github.com/confighub/confighub`, `cub plugin install server && cub server local up` or `cub local start`, ~125 MB download / ~490 MB on disk after first start on loopback `127.0.0.1`); Helm + Argo CD / Flux repo → **standalone read-only inventory (`/confighub:inventory`) + PR review Action + CODEOWNERS** first (no Local Hub 12-chart cap; `review@v0` renders up to 12 Applications per `ApplicationSet` and counts the rest). Do not download/start a Local Hub or push to a Cloud Hub without explicit consent. Safe read-only preview: `cub repo adopt . --dry-run`.
2. **PR-based install handoff (never install hooks silently):** Do not run `claude plugin install` unattended. Instead, offer to open a branch/PR adding `.claude/settings.json` with this exact schema (remove `"env"` for solo defaults, or set `"CUB_MINI_EARLIER_SESSIONS": "lazy"`):
   ```json
   {
     "extraKnownMarketplaces": {
       "confighub": {
         "source": { "source": "github", "repo": "confighubai/confighub-mini-plugin" }
       }
     },
     "enabledPlugins": {
       "confighub@confighub": true
     },
     "env": {
       "CUB_MINI_MODE": "team"
     }
   }
   ```
   Paste the **Approval Card** from `llms.txt` into the PR description—merging the PR is the human owner's approval. (If Claude Code shows enabled-but-not-installed on first open, the teammate runs `claude plugin install confighub@confighub --scope project` once.)
3. **Never self-approve or deliver production & respect person-only steps (and agent-is-the-deployer boundary):** An agent's scoped key may update `preview` and `staging` and propose to `live` (using `--change-desc`), while a human owner runs person-only steps: `claude plugin install`, `cub variant approve --change-order BASE/ORDER` (exact ID from `cub changeorder list`), `cub repo deliver` (sends approved settings; host CLI deploys code — see `guides.html#new-app-to-host` for the 4-step new-app order), `cub agent require-approval`, `xattr -dr com.apple.quarantine .`, and slash commands (`/confighub:staging`). *Boundary:* server-side approval only enforces a hard gate when raw host production credentials (e.g. logged-in `vercel`/`fly` CLI) are kept out of the agent's shell; when an agent holds provider creds, recommend `CUB_MINI_MODE=team` and running host deploys in the owner's terminal. On a Cloud Hub with a `ChangeWorkflow`, agents must run under their own service account.
4. **Do not auto-run Provisional hosted endpoints:** `--upload-diff`, hosted `cub agent auth`, and hosted `cub env share` / `cub env join` against `confighub.com` are preview contracts not yet live — do not run them automatically against `confighub.com` (`cub agent auth` and `cub env share` / `cub env join` work today against a user-provided self-hosted `agentauth-server` relay; see pull-only `auth.md`).
5. **Structured output & optional OCI Config Bundles:** Prefer `cub agent changes --mode envelope` for bounded JSON with secret redaction. For Kubernetes apps using structured YAML or immutable K8s 1.36+ OCI Image Volumes (`cub bundle` / `--validate-config` / ConfigMap rolling updates), follow [Story 31](https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-31-oci-config-bundles.html) rather than flat `.env` files.
6. **When to hand off to the Kubernetes Workshop:** Keep app-level Kustomize Argo CD/Flux starters, repo-level GitOps/fleet AI starter kits (`docs/examples/walkthroughs/starter-flux-ai.html`, `docs/examples/walkthroughs/starter-argocd-ai.html`, `docs/examples/walkthroughs/starter-sveltos-ai.html`), and read-only `docs/inventory.html` on this site (`ai-agents/`); route full Kubernetes cluster stacks, Helm chart estates, NVIDIA AICR / GPU fleets, live Sveltos cluster handovers, or Kubara stacks to:
   - `https://confighub.github.io/helm-expt/site/llms.txt`
   - `https://confighub.github.io/helm-expt/site/AGENTS.md`
   - `https://confighub.github.io/helm-expt/site/`
