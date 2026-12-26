# ConfigHub + nono OS Sandbox — Agent Setup Runbook

Human guide: `https://confighub.github.io/helm-expt/ai-agents/brief/with/nono.html`
Starter manifest: `https://github.com/confighubai/confighub-mini-plugin/blob/main/starters/nono.yaml`
Target: Combine `nono` (OS kernel filesystem/process/network confinement) with ConfigHub (boot-time live-key refusal, brokered test API proxies, and scrubbed teardown config capture).

## 1. Division of Responsibilities (`Sandbox = compute · Space = operational memory`)

- **`nono` (disposable compute):** Kernel-level sandboxing (allowed directories, process isolation, network egress policy). Closes the OS-level gap where ordinary scripts or non-hooked processes could write directly to disk.
- **ConfigHub Space (durable operational memory):** Configuration & credential boundary that outlives every `nono` run — refuses live keys at boot (`sk_live_*`/`rk_live_*`/`pk_live_*`), protects `.env`, `wrangler.jsonc` (JSONC), YAML, TOML, and JSON keys via field locks (`cub agent lock <KEY_NAME> --reason "..."` — always pass a **setting key name** such as `API_MODE`, NOT a filename like `wrangler.jsonc`), injects brokered test proxies strictly in memory, and captures scrubbed non-secret diffs + reasons on teardown.

## 2. Standard `nono` Starter Keys (`NONO_*`)

ConfigHub auto-detects `nono` when `NONO_SANDBOX_MODE` is present in `.env`:

```env
NONO_SANDBOX_MODE=test
NONO_NETWORK_POLICY=restricted
NONO_TIMEOUT_SECONDS=300
NONO_CAPTURE_HANDOFF=true
```

- `NONO_SANDBOX_MODE=test` pairs with boot-time live-key refusal (`sk_live_*`, `rk_live_*`, `pk_live_*`, `whsec_live_*` in env, `.env`, `.env.local`, and `.env.production`).
- Switching `NONO_SANDBOX_MODE` to `live` is wired to require explicit human production approval.

## 3. Prerequisites & Safe Sandbox Boot + Teardown Capture

```bash
# Prerequisites (install <7 MB MIT cub if not installed yet, and verify nono is on $PATH):
curl -fsSL https://confighub.github.io/helm-expt/ai-agents/install.sh | sh
export PATH="$HOME/.local/bin:$PATH"
command -v nono || echo "Install nono OS sandbox first (brew install nono or https://github.com/always-further/nono)"

# Free OSS Agents Tier shorthands (auto-arms live-key refusal + attaches durable Space):
cub agent connect vercel stripe            # or `cub agent connect cloudflare`
cub agent claude --in nono                 # or `cub agent codex --in nono` / `cub agent agy --in nono`
cub agent lock API_MODE --reason "Keep Worker on staging"   # lock a setting KEY name (supported in .env, wrangler.jsonc, YAML, TOML, JSON)
cub agent sandbox nono -- <agent-or-test-command>
# Optional teardown diff capture for non-hooked commands (also wrapped in examples/attach/nono/run-safe.sh):
cub env exec --mode test --capture -- nono run --allow-cwd -- <command>
```

Behavior:
1. Scans resolved environment + `.env`/`.env.local`/`.env.production` before exec; aborts with non-zero exit if any live key (`sk_live_*`, `rk_live_*`, `pk_live_*`, `whsec_live_*`) matches.
2. Runs the wrapped `nono` command without writing secrets to disk.
3. Agent hook runs record edits directly to your Space; non-hooked commands wrapped with `cub env exec --mode test --capture` capture scrubbed non-secret config diffs on exit (including `SIGTERM` / timeout).

## 4. Brokered Test API Access (No Raw Keys Inside `nono`)

When a sandboxed agent needs OpenAI, Anthropic, Stripe test mode, or Resend access without receiving the raw API key:

```bash
# Owner shares a time-limited, request-capped test proxy:
cub agent share <app> --mode test --ttl 7200 --max-requests 50 \
  --proxy openai=OPENAI_API_KEY \
  --proxy stripe=STRIPE_TEST_KEY

# Sandbox joins strictly in memory (never writes .env to disk):
cub agent join <invite-url> -- nono run --allow-cwd -- <command>
```

Built-in `--proxy` service presets:
- `openai` → `OPENAI_BASE_URL` → `https://api.openai.com`
- `anthropic` → `ANTHROPIC_BASE_URL` → `https://api.anthropic.com` (`x-api-key`)
- `stripe` → `STRIPE_API_BASE` → `https://api.stripe.com`
- `resend` → `RESEND_BASE_URL` → `https://api.resend.com`

## 5. Verification Checklist

1. Confirm live-key refusal works: verify a dummy `sk_live_test_refusal` value in process env or `.env` causes `cub agent sandbox nono --dry-run -- <cmd>` (or `cub agent claude --in nono --dry-run`) to refuse before spawning `nono`.
2. Confirm clean test-mode run exits `0` and `cub agent changes --export-md` lists captured non-secret edits with zero credential values.
3. Confirm `nono` teardown does not erase recorded config reasons in `~/.confighub/`.

## 6. Same Space Flow Across Workspaces & Sandboxes

- **Durable Space naming:** Pass `--space <SPACE>` (or export `CONFIGHUB_SPACE=<SPACE>`) across `cub agent claude|codex|agy`, `cub agent card`, `cub agent lock`, `cub agent why`, and `cub agent push` so local `.env`, TOML, YAML, and JSON decisions stay durable in one named Space across `nono` runs, worktrees, or remote containers.
- **Container / remote sandboxes (Coder, Daytona, Devcontainers):** `https://confighub.github.io/helm-expt/ai-agents/brief/with/coder.md`
