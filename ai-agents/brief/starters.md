# ConfigHub Starters — Agent Reference

> Human page: https://confighub.github.io/helm-expt/ai-agents/brief/starters.html
> Shipped YAML directory: https://github.com/confighubai/confighub-mini-plugin/tree/main/starters
> Plugin version: `v0.99.107` (MIT, works offline in Plugin Zero Hub mode)

## What a Starter Is
A starter is a single versioned YAML file of safe default settings, guardrails, and plain-English reasons — zero application code or copy-once templates. Apps created from a starter stay linked to it so shared fixes propagate while per-app overrides remain untouched.

## Fast Path for Coding Agents (Stage Zero — Offline, Secret-Free)
All 19 curated YAML starters are embedded directly inside the `<7 MB` `cub` binary and work offline in Stage Zero from any repository:
```bash
# 1. Browse or inspect any built-in starter (read-only)
cub agent starter list
cub agent starter inspect vercel

# 2. Apply starters & save a shareable confighub.starter.yaml for teammates/forks (never touches .env secrets)
cub agent starter vercel --space shop-staging
cub agent starter stripe --space shop-staging --save  # writes confighub.starter.yaml with defaults + lock reasons

# 3. Teammate cloning the repo gets the exact same defaults + locks in one command:
cub agent starter apply

# 4. Run an agent inside a sandbox with your starter guards + connected stacks
cub agent claude --in nono --space shop-staging

# 5. Promote starter defaults & locks to Cloud Hub (or optional offline Local Hub) anytime
cub agent push                                                                # interactive Cloud / Local Hub bridge
cub agent push --cloud --space shop-staging --apply-guards --guard-space shop-staging --guard-unit app-config --yes

# Or export an existing working app into a secret-free starter YAML for teammates/forks
cub agent starter --save . --out confighub.starter.yaml
```
*Runnable attach packs also ship in [`examples/attach/`](https://github.com/confighubai/confighub-mini-plugin/tree/main/examples/attach) for **Coder**, **Daytona**, **Dev Containers / Codespaces / DevPod**, **nono**, **Rex**, and **Vercel + Stripe**.*

## All 19 Shipped YAML Starters

### Web & Hosting (4)
| Starter | What it guards | Raw YAML | Walkthrough |
|---|---|---|---|
| `web` | Node/Python/Go `.env` or JSON apps (preview/staging/prod variants) | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/web.yaml` | `../docs/examples/walkthroughs/starter-web.html` |
| `nextjs-vercel` | Next.js on Vercel (preview 30s cache vs prod 60s, prod push gated) | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/nextjs-vercel.yaml` | `with/vercel-stripe.md` |
| `vercel` | Framework-agnostic Vercel project env guards + delivery receipts | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/vercel.yaml` | `../docs/examples/walkthroughs/starter-vercel.html` |
| `rails-fly` | Multi-app Rails on Fly Machines with live shared inheritance | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/rails-fly.yaml` | `../docs/rails-on-fly.html` |

### APIs & Cloud (6)
| Starter | What it guards | Raw YAML | Walkthrough |
|---|---|---|---|
| `stripe` | `STRIPE_MODE=test`, webhook tolerance, refuses `sk_live_*` in test | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/stripe.yaml` | `with/vercel-stripe.md` |
| `supabase` | `SUPABASE_POOL_MAX`, `SUPABASE_SSL_MODE=require`, statement timeouts | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/supabase.yaml` | `../docs/examples/walkthroughs/starter-addons-stripe-supabase-resend.html` |
| `openai` | `OPENAI_MODEL=gpt-4o-mini`, retry/timeout caps, refuses live keys in test | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/openai.yaml` | `with/env-share.md` |
| `resend-mail` | `MAIL_DELIVERY_MODE=sandbox` and rate caps so tests never email real users | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/resend-mail.yaml` | `../docs/examples/walkthroughs/starter-addons-stripe-supabase-resend.html` |
| `parameter-store` | Owner-approved delivery to AWS SSM Parameter Store (+ local stand-in) | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/parameter-store.yaml` | `../docs/examples/walkthroughs/starter-parameter-store.html` |
| `temporal-worker` | Gate Temporal retry limits, concurrency, timeouts before worker rollout | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/temporal-worker.yaml` | `../docs/examples/walkthroughs/starter-temporal-worker.html` |

### Sandboxes, Terminals & VMs (6)
| Starter | What it guards | Raw YAML | Walkthrough |
|---|---|---|---|
| `coder` | `CODER_SANDBOX_MODE=test`, `CODER_SPACE_SYNC=true`, teardown handoff capture for Coder workspaces | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/coder.yaml` | `with/coder.md` |
| `rex` | Rex multi-pane parallel agents: native OSC 7501 hold alerts, shared sibling worktree Space, prod gate | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/rex.yaml` | `with/rex.md` |
| `nono` | Kernel sandbox + boot live-key refusal + `NONO_CAPTURE_HANDOFF=true` | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/nono.yaml` | `with/nono.md` |
| `daytona` | Ephemeral Daytona batch experiments captured before sandbox deletion | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/daytona.yaml` | `../docs/examples/walkthroughs/starter-daytona.html` |
| `google-ax` | `GOOGLE_AX_MAX_STEPS=50`, `TIMEOUT=300`, boot-pull + `SIGTERM` capture | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/google-ax.yaml` | `../docs/examples/walkthroughs/story-34-google-ax-durable-config.html` |
| `unikraft` | MicroVM staging incident rehearsal on exact production image digest | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/unikraft.yaml` | `../docs/examples/walkthroughs/starter-unikraft.html` |

### Kubernetes & GitOps (3)
| Starter | What it guards | Raw YAML | Walkthrough |
|---|---|---|---|
| `yaml-configmap` | Structured `/etc/<app>/<app>.yaml` -> `ConfigMap` -> K8s 1.36+ OCI bundles (`cub bundle`) | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/yaml-configmap.yaml` | `../docs/examples/walkthroughs/story-31-oci-config-bundles.html` |
| `kustomize-argocd` | Gated Kustomize/Helm OCI releases for Argo CD 3.1+ | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/kustomize-argocd.yaml` | `../docs/examples/walkthroughs/starter-kustomize-argocd.html` |
| `kustomize-flux` | Gated Kustomize/`HelmRelease` OCI releases for Flux | `https://raw.githubusercontent.com/confighubai/confighub-mini-plugin/main/starters/kustomize-flux.yaml` | `../docs/examples/walkthroughs/starter-kustomize-flux.html` |

## 3 GitOps & Fleet AI Starter Packs
- **Flux AI:** drops `.claude/settings.json`, `AGENTS.md`, `flux-with-confighub` skill, and optional `flux-operator-mcp` wiring (`../docs/examples/walkthroughs/starter-flux-ai.html`).
- **Argo CD AI:** drops `.claude/settings.json`, `AGENTS.md`, `argocd-with-confighub` skill, and optional `argocd-mcp` wiring (`../docs/examples/walkthroughs/starter-argocd-ai.html`).
- **Sveltos AI:** opt-in `sveltos-ai-setup.sh` (`--dry-run` / `--undo`) pairing `sveltosctl` with offline `cub sveltos plan` (`../docs/examples/walkthroughs/starter-sveltos-ai.html`).

## Minimal Custom Starter Schema (13 Lines)
```yaml
starter: team-api
version: 1
about: A Node API that reads its settings from .env.
after: [web]
looks_for:
  files: [package.json, .env]
owns: [API_]
defaults:
  - key: API_TIMEOUT_SECONDS
    value: "10"
    reason: Bound an API call so a slow dependency frees the worker after ten seconds.
wires:
  approval: live
```
