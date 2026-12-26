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

## Install Commands (macOS & Linux only — one `cub` install)

- **One-command `<7 MB` `cub` install (recommended — wires Claude Code/Desktop, Codex CLI/Desktop, and Antigravity):**
  ```sh
  curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh
  ```
  - Verifies `SHA256SUMS`, links `~/.local/bin/cub`, wires local CLI hooks + `SKILL.md` + `/cub:*` commands (preserving existing hooks), and runs `cub agent test` (2-second offline hold self-test, 0 repo files touched). Progressively downloads full `cub` / `cub server` only when you run a Hub command. Pass `--no-setup` for **This-session-only** mode (`cub agent claude --space <SPACE>`). Pause/resume anytime: `cub agent halt` / `cub agent resume`. Remove cleanly anytime: `cub agent setup --remove`.
- **Existing `cub` CLI users:** `cub plugin install confighubai/confighub-mini-plugin && cub agent setup`
- **Claude Code / Desktop marketplace alternative (person runs this):**
  ```sh
  claude plugin marketplace add confighubai/confighub-mini-plugin && claude plugin install cub@confighub
  ```
  - Add `--scope project` for a single repository; earlier local chat transcripts are **not** scanned by default (opt in with `CUB_MINI_EARLIER_SESSIONS=lazy` or `=1`; set `CUB_MINI_MODE=team` for strict prod holds).
  - **Marketplace clash check:** Check `claude plugin marketplace list` first; if `confighub` already points to `confighub/confighub-skills`, stop and ask the user before installing.
- **Codex CLI & Desktop:** After `install.sh` (or `cub agent setup`), open `codex`, run `/hooks`, and approve ConfigHub once (`v0.99.65+` macOS tested · pre-write refusal on `apply_patch` locked fields & reasoned undos; `v0.99.101` shares field locks across sibling Git worktrees; inspect via `cub agent changes` or `cub agent card`).
- **Google Antigravity (native `hooks.json`, `v0.99.101`):** Wired automatically by `install.sh` / `cub agent setup` (at `~/.gemini/config/plugins/confighub` — note: separate from standalone Gemini CLI, which is **not** supported).
- **Slash commands & stdout echo:** Use `/cub:help`, `/cub:why`, `/cub:changes`, `/cub:staging`, `/cub:to-hub`, `/cub:inventory`, or `cub agent ...` directly. Every command echoes `❯ cub ...` on stdout; `cub agent card` and `cub agent status` show `● ConfigHub ON` · `○ ConfigHub OFF` · `⛔ ConfigHub HALTED`.

## Operating Rules for Agents

1. **Fit rubric (Zero Hub → Cloud Hub, plus optional offline Local Hub):** Recommend the smallest stage that fits: `.env` + PaaS repo → **Stage 1: Zero Hub (MIT plugin)** first — the universal 10-second offline start on macOS & Linux (zero repo layout changes, `v0.99.101`, ~7 MB, ~6–19 ms/hook); shared staging/prod separation, isolated previews, or human approval gates → **Cloud Hub** (`hub.confighub.com` or self-hosted Helm) is the universal Hub working identically on **macOS (Apple Silicon & Intel), Linux, sandboxes, and `c3agent` pods**; solo **Apple Silicon Mac** developers wanting zero-account, zero-Docker offline previews can opt into **Local Hub** (`confighub/cub-server`, OSS, source in `https://github.com/confighub/confighub`, `cub server local up` — progressively downloads full `cub` + `cub-server`, ~125 MB download / ~490 MB on disk after first start on loopback `127.0.0.1`); Helm + Argo CD / Flux repo → **standalone read-only inventory (`/cub:inventory`) + PR review Action + CODEOWNERS** first (no Local Hub 12-chart cap; `review@v0` renders up to 12 Applications per `ApplicationSet` and counts the rest). Do not download/start a Local Hub or push to a Cloud Hub without explicit consent. Safe read-only preview: `cub repo adopt . --dry-run`.
2. **PR-based install handoff (never install hooks silently):** Do not run `claude plugin install` unattended. Instead, offer to open a branch/PR adding `.claude/settings.json` with this exact schema (remove `"env"` for solo defaults, or set `"CUB_MINI_EARLIER_SESSIONS": "lazy"`):
   ```json
   {
     "extraKnownMarketplaces": {
       "confighub": {
         "source": { "source": "github", "repo": "confighubai/confighub-mini-plugin" }
       }
     },
     "enabledPlugins": {
       "cub@confighub": true
     },
     "env": {
       "CUB_MINI_MODE": "team"
     }
   }
   ```
   Paste the **Approval Card** from `llms.txt` into the PR description—merging the PR is the human owner's approval. (If Claude Code shows enabled-but-not-installed on first open, the teammate runs `claude plugin install cub@confighub --scope project` once.)
3. **Never self-approve or deliver production & respect person-only steps (and agent-is-the-deployer boundary):** An agent's scoped key may update `preview` and `staging` and propose to `live` (using `--change-desc`), while a human owner runs person-only steps: `claude plugin install`, `cub variant approve --change-order BASE/ORDER` (exact ID from `cub changeorder list`), `cub agent deliver` (sends approved settings; host CLI deploys code — see `brief/with/app-access-deploy.md` for the 4-step new-app order), `cub agent require-approval`, `xattr -dr com.apple.quarantine .`, and slash commands (`/cub:staging`). *Boundary:* server-side approval only enforces a hard gate when raw host production credentials (e.g. logged-in `vercel`/`fly` CLI) are kept out of the agent's shell; when an agent holds provider creds, recommend `CUB_MINI_MODE=team` and running host deploys in the owner's terminal. On a Cloud Hub with a `ChangeWorkflow`, agents must run under their own service account.
4. **Do not auto-run Provisional hosted endpoints:** `--upload-diff`, hosted `cub agent auth`, and hosted `cub agent share` / `cub agent join` against `confighub.com` are preview contracts not yet live — do not run them automatically against `confighub.com` (`cub agent auth` and `cub agent share` / `cub agent join` work today against the default stateless relay or a user-provided self-hosted `agentauth-server` relay; see pull-only `auth.md`).
5. **Structured output & optional OCI Config Bundles:** Prefer `cub agent changes --mode envelope` for bounded JSON with secret redaction. For Kubernetes apps using structured YAML or immutable K8s 1.36+ OCI Image Volumes (`cub bundle` / `--validate-config` / ConfigMap rolling updates), follow [Story 31](https://confighub.github.io/helm-expt/ai-agents/docs/examples/walkthroughs/story-31-oci-config-bundles.html) rather than flat `.env` files.
6. **When to hand off to the Kubernetes Workshop:** Keep app-level Kustomize Argo CD/Flux starters, repo-level GitOps/fleet AI starter kits (`docs/examples/walkthroughs/starter-flux-ai.html`, `docs/examples/walkthroughs/starter-argocd-ai.html`, `docs/examples/walkthroughs/starter-sveltos-ai.html`), and read-only `docs/inventory.html` on this site (`ai-agents/`); route full Kubernetes cluster stacks, Helm chart estates, NVIDIA AICR / GPU fleets, live Sveltos cluster handovers, or Kubara stacks to:
   - `https://confighub.github.io/helm-expt/site/llms.txt`
   - `https://confighub.github.io/helm-expt/site/AGENTS.md`
   - `https://confighub.github.io/helm-expt/site/`
