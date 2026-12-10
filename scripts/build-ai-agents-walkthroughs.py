#!/usr/bin/env python3
"""Idempotent builder for /ai-agents/ navigation, fonts, anchors, and all 54 walkthroughs."""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "ai-agents"
WT_DIR = ROOT / "docs" / "examples" / "walkthroughs"
VERSION = "v0.99.61"
UNIFIED_FONTS = (
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
    'family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700'
    '&amp;family=IBM+Plex+Mono:wght@400;500;600'
    '&amp;family=Space+Grotesk:wght@500;600;700&amp;display=swap">'
)

# Bespoke per-walkthrough video overrides (Tasks #24, #27)
BESPOKE_VIDEOS = {
    "story-26-staging-in-your-own-app": (
        "story-26-staging-demo.mp4",
        "story-26-staging-poster.png",
        "16s",
        "Dedicated walkthrough clip · Local staging vs. gated prod",
        "Walkthrough recording: connect with /confighub:staging, test BANNER=autumn in staging preview, hold prod BANNER=winter until owner approves once.",
    ),
    "starter-openai": (
        "starter-openai-demo.mp4",
        "starter-openai-poster.png",
        "16s",
        "Dedicated starter clip · Model lock + capped OpenAI proxy",
        "Walkthrough recording: lock OPENAI_MODEL=gpt-4o-mini, catch an agent model-swap pre-write, and share a 50-request expiring OpenAI test proxy with zero raw keys.",
    ),
    "starter-rails-fly": (
        "starter-rails-fly-demo.mp4",
        "starter-rails-fly-poster.png",
        "16s",
        "Dedicated starter clip · Fly secrets hold + 1:1 rollback",
        "Walkthrough recording: hold direct fly secrets set before production, approve once with cub variant approve, deliver 1:1 to Fly Machines, and roll back with a reason.",
    ),
    "story-31-oci-config-bundles": (
        "starter-oci-bundles-demo.mp4",
        "starter-oci-bundles-poster.png",
        "16s",
        "Dedicated walkthrough clip · K8s 1.36+ OCI Config Bundles",
        "Walkthrough recording: fail-closed secret scan, deterministic OCI layout build past etcd's 1 MiB ConfigMap cap, SHA-256 inspect, and PSS-hardened volumes[].image PodSpec.",
    ),
    "starter-parameter-store": (
        "starter-parameter-store-demo.mp4",
        "starter-parameter-store-poster.png",
        "16s",
        "Dedicated starter clip · AWS SSM approval + 1:1 read-back",
        "Walkthrough recording: map AWS SSM staging/prod paths, hold prod writes in a ChangeOrder, approve in TUI/Web GUI, and verify 0 drift on read-back.",
    ),
}

GOOD_OUTCOME_OVERRIDES = {
    "story-30-yaml-configmap": "Structured YAML at /etc/<app>/<app>.yaml validates cleanly on every edit and scales unchanged from laptop to ConfigMap to K8s 1.36+ OCI bundles.",
    "story-31-oci-config-bundles": "Fail-closed validation blocks accidental secrets, packs deterministic OCI config bundles past etcd's 1 MiB limit, and emits PSS-hardened volumes[].image PodSpecs.",
    "story-32-grafana-dashboards-oci": "Grafana dashboards pack into immutable, secret-free OCI bundles mounted read-only via K8s 1.36+ volumes[].image without brittle sidecars.",
    "story-33-c3agent-durable-config": "Autonomous c3agent sandboxes pull approved staging config with scoped ServiceAccounts, stamp session_id on every edit, and never hold production approval rights.",
    "story-34-google-ax-durable-config": "Ephemeral google/ax tasks pull staging config on boot, capture scrubbed tuning diffs before teardown, and propose production changes through a human gate.",
    "story-35-cross-console-swarms": "Claude Code, Codex CLI, and Antigravity share one recorded config ledger across worktrees and sandboxes with automatic agent_id/session_id attribution.",
}


def build_7link_nav(rel_to_ai: str, active: str, style: str) -> str:
    site_rel = rel_to_ai + "../site/"
    items = [
        ("Home", f"{rel_to_ai}index.html", active == "home"),
        ("Brief", f"{rel_to_ai}brief/index.html", active == "brief"),
        ("Guides", f"{rel_to_ai}brief/with/index.html", active == "guides"),
        ("Starters", f"{rel_to_ai}brief/starters.html", active == "starters"),
        ("Stories", f"{rel_to_ai}brief/stories.html", active == "stories"),
        ("Trust", f"{rel_to_ai}brief/trust.html", active == "trust"),
        ("Docs", f"{rel_to_ai}brief/reference.html", active == "docs"),
    ]
    links = []
    for label, href, is_cur in items:
        cur = ' aria-current="page"' if is_cur else ""
        links.append(f'    <a href="{href}"{cur}>{label}</a>')
    if style == "pager":
        links.append(f'    <a class="pager-back" href="{site_rel}">K8s Workshop ↗</a>')
        return "\n".join(links)
    links.append(f'    <a href="{site_rel}">K8s Workshop ↗</a>')
    return "\n".join(links)


def classify_active(rel_path: str) -> str:
    if rel_path == "index.html":
        return "home"
    if rel_path.startswith("brief/with/") or rel_path == "brief/agent-orchestration.html":
        return "guides"
    if rel_path in ("brief/index.html", "brief/problem.html", "brief/ownership.html", "brief/layers.html", "brief/demos.html", "brief/factory-deck.html"):
        return "brief"
    if rel_path == "brief/starters.html" or "/starter-" in rel_path:
        return "starters"
    if rel_path == "brief/stories.html" or "/story-" in rel_path or rel_path == "storyboards.html":
        return "stories"
    if rel_path == "brief/trust.html":
        return "trust"
    return "docs"


def is_redirect(text: str) -> bool:
    return 'http-equiv="refresh"' in text


def detect_stage(text: str, stem: str) -> str:
    # Accurate Zero Hub vs Hub badge (Task #9)
    hub_markers = (
        "cub changeorder",
        "cub variant approve",
        "cub repo adopt",
        "cub local start",
        "/confighub:staging",
        "cub env preview",
        "local hub",
        "Local Hub",
        "Cloud Hub",
    )
    has_hub = any(m in text for m in hub_markers)
    zero_only_stems = ("tool-inventory", "tool-plugin", "story-01", "story-02", "story-06", "story-29", "story-31", "story-32")
    if any(stem.startswith(z) for z in zero_only_stems) and "cub variant approve" not in text:
        return "Plugin (Zero Hub)"
    if has_hub:
        return "Requires Local or Cloud Hub"
    return "Plugin (Zero Hub)"


def strip_copy_on_outputs(text: str) -> str:
    # Remove Copy button from <div class="snip"> blocks that look like command output rather than runnable commands
    cmd_prefixes = (
        "cub ", "claude ", "codex ", "fly ", "vercel ", "heroku ", "git ", "npm ", "npx ",
        "mkdir ", "cd ", "export ", "printf ", "cat ", "echo ", "curl ", "kubectl ", "helm ",
        "bash ", "sh ", "nono ", "docker ", "podman ", "cp ", "chmod ", "unset ", "sleep ",
        "python", "go ", "make ", "eval ", "source ", "set ", "CUB_", "MINI=", "URL=",
        "ORDER=", "REV=", "READER=", "PROJECT=", "LOCAL_HUB=", "#", '"$MINI', '"$HOME',
        "starter:", "apiVersion:", "name:", "NONO_", "OPENAI_", "RAILS_",
    )
    snip_re = re.compile(r'<div class="snip"><button type="button" class="copy-btn" data-copy>Copy</button><pre><code>(.*?)</code></pre></div>', re.DOTALL)

    def repl(m):
        code = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))).strip()
        first = next((ln.strip() for ln in code.splitlines() if ln.strip()), "")
        if any(first.startswith(p) for p in cmd_prefixes):
            return m.group(0)
        return f'<div class="snip snip-output"><pre><code>{m.group(1)}</code></pre></div>'

    return snip_re.sub(repl, text)


def main():
    all_html = sorted(ROOT.rglob("*.html"))
    pager_re = re.compile(r'(<nav class="pager-top[^"]*" aria-label="Primary navigation">)(.*?)(</nav>)', re.DOTALL)
    topnav_re = re.compile(r'(<nav class="topnav" aria-label="Primary navigation">)(.*?)(<span class="themesw"|</nav>)', re.DOTALL)
    sb_nav_re = re.compile(r'(<nav class="top-links"[^>]*>)(.*?)(</nav>)', re.DOTALL)
    subnav_guides_re = re.compile(r'(<nav class="subnav" aria-label="Walkthrough guides">)(.*?)(</nav>)', re.DOTALL)
    font_link_re = re.compile(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?[^"]+">')

    nav_slimmed = 0
    fonts_fixed = 0
    wt_polished = 0
    versions_swept = 0

    for p in all_html:
        if p.name == "factory-deck-internal.html":
            continue
        text = p.read_text(encoding="utf-8")
        if is_redirect(text):
            continue
        orig = text
        rel = p.relative_to(ROOT).as_posix()
        depth = len(p.relative_to(ROOT).parts) - 1
        rel_to_ai = "../" * depth
        active = classify_active(rel)

        # 1. Slim primary nav to 7 links + K8s Workshop ↗ + guarantee aria-current (Tasks #11, #13)
        if pager_re.search(text):
            nav_body = build_7link_nav(rel_to_ai, active, "pager")
            text = pager_re.sub(lambda m: f"{m.group(1)}\n{nav_body}\n  {m.group(3)}", text, count=1)
            nav_slimmed += 1
        elif topnav_re.search(text):
            nav_body = build_7link_nav(rel_to_ai, active, "topnav")
            text = topnav_re.sub(lambda m: f"{m.group(1)}\n{nav_body}\n    {m.group(3)}", text, count=1)
            nav_slimmed += 1
        elif sb_nav_re.search(text):
            nav_body = build_7link_nav(rel_to_ai, active, "topnav")
            text = sb_nav_re.sub(lambda m: f"{m.group(1)}\n{nav_body}\n  {m.group(3)}", text, count=1)
            nav_slimmed += 1

        # Update Guides subnav across brief/with/*.html to reflect mainstream-first order + 07 Managed + Orchestration
        if rel.startswith("brief/with/") and subnav_guides_re.search(text):
            stem = p.stem
            md_name = f"{stem}.md"
            sub_items = [
                ("index.html", "All (7)"),
                ("vercel-stripe.html", "01 Vercel"),
                ("rex.html", "02 Rex"),
                ("multi-agent.html", "03 Multi"),
                ("nono.html", "04 nono"),
                ("env-share.html", "05 Env Share"),
                ("helm-fleet.html", "06 Helm"),
                ("managed-agents.html", "07 Managed"),
            ]
            sub_lines = ['    <span class="subnav-label">Guides</span>']
            for href, lbl in sub_items:
                cur = ' aria-current="page"' if p.name == href else ""
                sub_lines.append(f'    <a href="{href}"{cur}>{lbl}</a>')
            sub_lines.append('    <a href="../agent-orchestration.html">Orchestration</a>')
            sub_lines.append(f'    <a class="subnav-right" href="{md_name}">{md_name} ↗</a>')
            text = subnav_guides_re.sub(
                lambda m: f"{m.group(1)}\n" + "\n".join(sub_lines) + f"\n  {m.group(3)}",
                text,
                count=1,
            )

        # 2. Unify non-blocking Google Fonts <link> with Space Grotesk + IBM Plex Mono:600 (Task #16)
        if font_link_re.search(text) and "Space+Grotesk" not in font_link_re.search(text).group(0):
            text = font_link_re.sub(UNIFIED_FONTS, text, count=1)
            fonts_fixed += 1

        # 3. Shorten legacy eyebrow on first-look.html and learn.html (Task #17)
        if p.name in ("first-look.html", "learn.html"):
            text = text.replace(">ConfigHub · Durable config for coding agents</a>", ">CONFIGHUB</a>")
            text = text.replace(">ConfigHub · durable config for coding agents</a>", ">CONFIGHUB</a>")

        # 4. Wrap bare <table class="tbl-clean"> in <div class="table-scroll"> (Task #18)
        if '<table class="tbl-clean">' in text and '<div class="table-scroll">' not in text:
            text = re.sub(
                r'(<table class="tbl-clean">.*?</table>)',
                r'<div class="table-scroll">\n\1\n  </div>',
                text,
                flags=re.DOTALL,
            )

        # 5. Add legacy #fragment anchor IDs on brief/starters.html, brief/stories.html, walkthroughs/README.html (Task #14)
        if rel == "brief/starters.html":
            if 'id="shipped"' not in text:
                text = text.replace('<ul class="starter-grid"', '<div id="shipped"></div><div id="starter-stripe"></div><ul class="starter-grid"', 1)
            if 'id="gitops-ai-starters"' not in text:
                text = text.replace('<h2 class="section-hd">GitOps &amp; Fleet AI starter packs</h2>', '<h2 class="section-hd" id="gitops-ai-starters">GitOps &amp; Fleet AI starter packs</h2>', 1)
        if rel == "brief/stories.html":
            if 'id="first-experiences"' not in text:
                text = text.replace('<h1', '<div id="first-experiences"></div><div id="gallery"></div><div id="share-what-worked"></div><h1', 1)
        if rel == "docs/examples/walkthroughs/README.html":
            if 'id="start-here-starters"' not in text:
                text = text.replace('<div class="wt-dir-grid">', '<div id="start-here-starters"></div><div class="wt-dir-grid">', 1)

        # 6. Walkthrough-specific upgrades across all 54 pages (Tasks #9, #19, #21, #22, #23, #24, #27)
        if p.parent == WT_DIR and p.name != "README.html":
            stem = p.stem
            # Accurate Stage badge (#9)
            stage = detect_stage(text, stem)
            text = re.sub(r'<span class="wt-badge wt-stage">[^<]*</span>', f'<span class="wt-badge wt-stage">{stage}</span>', text, count=1)

            # Bespoke video swap (#24, #27)
            if stem in BESPOKE_VIDEOS:
                vfile, pfile, dur, tag, cap = BESPOKE_VIDEOS[stem]
                text = re.sub(
                    r'Watch Companion Video \([^)]+\)</button>',
                    f'Watch Walkthrough Video ({dur})</button>',
                    text,
                )
                text = re.sub(
                    r'<div class="wt-panel" role="tabpanel" id="panel-video" aria-labelledby="tab-video" hidden>.*?</div>\s*</div>',
                    (
                        '<div class="wt-panel" role="tabpanel" id="panel-video" aria-labelledby="tab-video" hidden>\n'
                        '    <div class="demo-meta">\n'
                        f'      <h2>Walkthrough recording ({dur})</h2>\n'
                        f'      <span class="demo-tag">{html.escape(tag)}</span>\n'
                        '    </div>\n'
                        f'    <p class="demo-caption">{html.escape(cap)}</p>\n'
                        f'    <video class="demo-video" autoplay loop muted playsinline controls preload="metadata" poster="../../../assets/{pfile}?v=1">\n'
                        f'      <source src="../../../assets/{vfile}?v=1" type="video/mp4">\n'
                        '    </video>\n'
                        '  </div>\n</div>'
                    ),
                    text,
                    count=1,
                    flags=re.DOTALL,
                )

            # Fix wt-card-good overrides (#22)
            if stem in GOOD_OUTCOME_OVERRIDES:
                text = re.sub(
                    r'(<div class="wt-card wt-card-good">\s*<span class="wt-card-k">With ConfigHub</span>\s*<span class="wt-card-v">)(.*?)(</span>)',
                    lambda m: m.group(1) + html.escape(GOOD_OUTCOME_OVERRIDES[stem]) + m.group(3),
                    text,
                    count=1,
                    flags=re.DOTALL,
                )

            # Split placeholder ORDER chains in interactive step JSON (#19)
            m_js = re.search(r'(<script type="application/json" data-wt-steps>)(.*?)(</script>)', text, re.DOTALL)
            if m_js:
                steps = json.loads(m_js.group(2))
                changed_steps = False
                for st in steps:
                    if len(st.get("lines", [])) >= 2 and any("ORDER" in ln for ln in st["lines"][1:]):
                        st["cmd"] = st["lines"][0]
                        st["note"] = "Run line 1 first to inspect waiting ORDER IDs, then approve the exact ID."
                        changed_steps = True
                if changed_steps:
                    new_json = json.dumps(steps, ensure_ascii=False).replace("</", "<\\/")
                    text = text[: m_js.start(2)] + new_json + text[m_js.end(2) :]

            # Collapse duplicate static Quick Start table below interactive widget (#21)
            if '<summary>Quick-start table (reference)</summary>' not in text:
                text = re.sub(
                    r'(<h2 id="quick-start">Quick start</h2>\s*(?:<p>.*?</p>\s*)?)(<div class="tablewrap"><table>.*?</table></div>)',
                    r'\1<details class="wt-qs-ref"><summary>Quick-start table (reference)</summary>\n\2\n</details>',
                    text,
                    count=1,
                    flags=re.DOTALL,
                )

            # Modern install note above legacy 0.11.1-mini.* tarball transcripts (#23)
            if "0.11.1-mini." in text and "vo-modern-install-note" not in text:
                text = text.replace(
                    "<summary>Show the full walkthrough</summary>",
                    '<summary>Show the full walkthrough</summary>\n<!-- vo-modern-install-note -->\n<p class="small" style="padding:.6rem .85rem;background:var(--surface);border-left:3px solid var(--link)"><strong>v0.99.61 quick note:</strong> On current releases you no longer need to unpack older <code>0.11.1-mini.*</code> tarballs — install once with <code>claude plugin marketplace add confighubai/confighub-mini-plugin &amp;&amp; claude plugin install confighub@confighub</code> and run <code>/confighub:staging</code> or <code>cub local start</code>.</p>',
                    1,
                )

            # Strip Copy buttons from output <pre> blocks (#19)
            text = strip_copy_on_outputs(text)
            wt_polished += 1

        # 7. Sweep stale current-release versions v0.99.55-v0.99.60 -> v0.99.61 (#20)
        new_t = re.sub(r'v0\.99\.(5[5-9]|60)\b', VERSION, text)
        if new_t != text:
            versions_swept += 1
            text = new_t

        if text != orig:
            assert len(text) > 200 and "</html>" in text
            p.write_text(text, encoding="utf-8")

    # Also sweep stale versions in Markdown/TXT/JSON companions under ai-agents/ (#20)
    for ext in ("*.md", "*.txt", "*.json"):
        for p in sorted(ROOT.rglob(ext)):
            s = p.read_text(encoding="utf-8")
            s2 = re.sub(r'v0\.99\.(5[5-9]|60)\b', VERSION, s)
            if s2 != s:
                p.write_text(s2, encoding="utf-8")
                versions_swept += 1

    # Sync brief/with/index.md with Guide 07 + mainstream ordering
    idx_md = ROOT / "brief" / "with" / "index.md"
    if idx_md.exists():
        s = idx_md.read_text(encoding="utf-8")
        if "managed-agents.md" not in s:
            s = s.replace("## Available Runbooks (6)", "## Available Runbooks (7)")
            s = s.replace(
                "| 06 | Month 1 → Q1 (Fleet) | **Helm CVEs, 50-Cluster Rightsizing & AI Ops Factory** | Kubernetes manifests, Helm charts, Argo CD / Flux, multi-cluster Spaces | `https://confighub.github.io/helm-expt/ai-agents/brief/with/helm-fleet.md` | `../docs/examples/walkthroughs/starter-argocd-ai.html` |",
                "| 06 | Month 1 → Q1 (Fleet) | **Helm CVEs, 50-Cluster Rightsizing & AI Ops Factory** | Kubernetes manifests, Helm charts, Argo CD / Flux, multi-cluster Spaces | `https://confighub.github.io/helm-expt/ai-agents/brief/with/helm-fleet.md` | `../docs/examples/walkthroughs/starter-argocd-ai.html` |\n| 07 | Preview Blueprint | **Cloud Managed Agents (Anthropic WAG / OIDC → ServiceAccount)** | Cloud coding-agent runners, OIDC/SPIFFE, zero static prod creds | `https://confighub.github.io/helm-expt/ai-agents/brief/with/managed-agents.md` | `brief/with/managed-agents.html` |",
            )
            idx_md.write_text(s, encoding="utf-8")

    # Add brief/spec.md link into llms.txt if missing
    llms = ROOT / "llms.txt"
    if llms.exists():
        s = llms.read_text(encoding="utf-8")
        if "brief/spec.md" not in s:
            s = s.replace(
                "- `brief/stories.md` —",
                "- `brief/spec.md` — Vendor-neutral Agent Config Intent Record & OTel Open Spec (v1, MIT)\n- `brief/stories.md` —",
            )
            llms.write_text(s, encoding="utf-8")

    print(f"Builder complete: nav_slimmed={nav_slimmed}, fonts_fixed={fonts_fixed}, wt_polished={wt_polished}, versions_swept={versions_swept}")


if __name__ == "__main__":
    main()
