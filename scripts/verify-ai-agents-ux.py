#!/usr/bin/env python3
"""Automated UX & contract verifier for /ai-agents/ (Task #29)."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "ai-agents"
WT_DIR = ROOT / "docs" / "examples" / "walkthroughs"

errors = []

# 1. Zero auto-dark flash in site.css and vo-inline-skin.css
for css_rel in ("assets/site.css", "assets/vo-inline-skin.css"):
    s = (ROOT / css_rel).read_text(encoding="utf-8")
    if "prefers-color-scheme: dark" in s:
        errors.append(f"{css_rel}: contains auto prefers-color-scheme: dark (causes light/dark flash)")
    if "@import url(" in s:
        errors.append(f"{css_rel}: contains render-blocking @import")

# 2. Check all 54 walkthroughs
wts = sorted(p for p in WT_DIR.glob("*.html") if p.name != "README.html")
if len(wts) != 54:
    errors.append(f"Expected 54 walkthrough HTML files, found {len(wts)}")

for p in wts:
    s = p.read_text(encoding="utf-8")
    if s.count('class="warm-box"') != 1:
        errors.append(f"{p.name}: expected 1 warm-box, found {s.count('class=\"warm-box\"')}")
    opens = len(re.findall(r'<section\b', s))
    closes = len(re.findall(r'</section>', s))
    if opens != closes:
        errors.append(f"{p.name}: unbalanced <section> ({opens} open vs {closes} close)")
    if "cub inbox" in s:
        errors.append(f"{p.name}: contains unreleased cub inbox")
    for asset in re.findall(r'(?:poster|src)="([^"]+\.(?:mp4|png))(?:\?[^"]*)?"', s):
        if not (p.parent / asset).resolve().exists():
            errors.append(f"{p.name}: broken media asset {asset}")
    m = re.search(r'<script type="application/json" data-wt-steps>(.*?)</script>', s, re.DOTALL)
    if not m or len(json.loads(m.group(1))) < 2:
        errors.append(f"{p.name}: fewer than 2 interactive steps")

# 3. Check bespoke videos exist and are wired
for stem, mp4 in [
    ("story-26-staging-in-your-own-app", "story-26-staging-demo.mp4"),
    ("starter-openai", "starter-openai-demo.mp4"),
    ("starter-rails-fly", "starter-rails-fly-demo.mp4"),
    ("story-31-oci-config-bundles", "starter-oci-bundles-demo.mp4"),
    ("starter-parameter-store", "starter-parameter-store-demo.mp4"),
]:
    if mp4 not in (WT_DIR / f"{stem}.html").read_text(encoding="utf-8"):
        errors.append(f"{stem}.html: missing bespoke video {mp4}")

# 4. Check zero cub inbox across all HTML/MD/TXT in ai-agents/
for p in sorted(ROOT.rglob("*")):
    if not p.is_file() or p.suffix not in (".html", ".md", ".txt") or p.name == "factory-deck-internal.html":
        continue
    s = p.read_text(encoding="utf-8")
    if "cub inbox" in s:
        errors.append(f"{p.relative_to(ROOT)}: still mentions cub inbox")

# 5. Check zero internal hubx5 leaks in public factory-deck.html
pub_deck = (ROOT / "brief/factory-deck.html").read_text(encoding="utf-8")
if "hubx5" in pub_deck or "Stop debating architecture in Slack" in pub_deck:
    errors.append("brief/factory-deck.html still contains internal roadmap text")

# 6. Check Guide 07 and Open Spec exist
for req in ("brief/with/managed-agents.html", "brief/with/managed-agents.md", "brief/spec.html", "brief/spec.md"):
    if not (ROOT / req).exists():
        errors.append(f"Missing required page {req}")

# 7. Check aria-current on all non-redirect nav pages
missing_cur = []
for p in sorted(ROOT.rglob("*.html")):
    if p.name in ("factory-deck.html", "factory-deck-internal.html"):
        continue
    s = p.read_text(encoding="utf-8")
    if 'http-equiv="refresh"' in s:
        continue
    if 'aria-label="Primary navigation"' in s and 'aria-current="page"' not in s:
        missing_cur.append(str(p.relative_to(ROOT)))
if missing_cur:
    errors.append(f"Pages missing aria-current='page': {missing_cur[:10]}")

# 8. Check stale v0.99.55-60 strings in key public surfaces
stale = []
for rel in ("index.html", "llms.txt", "brief/trust.html", "brief/reference.html", "brief/reference.md", "brief/with/index.html"):
    s = (ROOT / rel).read_text(encoding="utf-8")
    if re.search(r'v0\.99\.(5[5-9]|60)\b', s):
        stale.append(rel)
if stale:
    errors.append(f"Stale version strings remain in: {stale}")

print(f"Verified /ai-agents/ UX contract: walkthroughs={len(wts)}, errors={len(errors)}")
for e in errors[:20]:
    print("  FAIL:", e)
sys.exit(1 if errors else 0)
