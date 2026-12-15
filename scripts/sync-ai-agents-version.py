#!/usr/bin/env python3
"""Sync or verify current plugin release version across ai-agents/ from ai-agents/VERSION.

Preserves historical benchmark/receipt version citations (e.g. `v0.99.51+`,
`v0.99.53`, `v0.99.54`, `codex-v0.99.65`, `v0.99.65+`, `benchmarked on ...`).

Usage:
  python3 scripts/sync-ai-agents-version.py          # apply sync from ai-agents/VERSION
  python3 scripts/sync-ai-agents-version.py --check  # exit 1 if any managed file is stale
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
AI_AGENTS = ROOT / "ai-agents"
VERSION_FILE = AI_AGENTS / "VERSION"

# Files whose current-release version mentions must stay synced with ai-agents/VERSION.
# Historical lines (e.g. benchmarked/verified receipts or `v0.99.xx+` min-version notes)
# are explicitly preserved.
MANAGED_FILES = [
    "AGENTS.md",
    "SKILL.md",
    "agentic-ops.html",
    "auth.md",
    "brief/agent-orchestration.html",
    "brief/agent-orchestration.md",
    "brief/reference.md",
    "brief/spec.html",
    "brief/starters.md",
    "brief/trust.html",
    "brief/trust.md",
    "brief/with/app-access-deploy.md",
    "brief/with/env-share.html",
    "brief/with/env-share.md",
    "brief/with/index.html",
    "brief/with/index.md",
    "brief/with/managed-agents.md",
    "brief/with/multi-agent.html",
    "brief/with/multi-agent.md",
    "brief/with/vercel-stripe.html",
    "catalog.json",
    "docs/AGENTS.html",
    "docs/how-it-works.html",
    "docs/install-mini.html",
    "docs/plugin-readme.html",
    "docs/security.html",
    "first-look.html",
    "how-it-works.html",
    "index.html",
    "learn.html",
    "llms.txt",
    "mini.html",
    "mini.md",
    "plugin.html",
]

# Lines matching any of these patterns are historical citations and stay untouched.
HISTORICAL_LINE_RE = re.compile(
    r"(codex-v0\.99\.65|benchmarked on|verified on (?:the )?distributed|Starting in|docs/runs/)",
    re.IGNORECASE,
)

# Matches standalone current-version tokens `0.99.60`–`0.99.99` (including `v0.99.69`, NOT followed by `+` like `v0.99.65+`).
CURRENT_VER_RE = re.compile(r"(?<![\d.])0\.99\.[6-9]\d(?!\+)")


def sync_text(text: str, version: str) -> str:
    out_lines = []
    for line in text.splitlines(keepends=True):
        if HISTORICAL_LINE_RE.search(line):
            out_lines.append(line)
        else:
            out_lines.append(CURRENT_VER_RE.sub(version, line))
    return "".join(out_lines)


def main() -> int:
    check_only = "--check" in sys.argv[1:]
    version = VERSION_FILE.read_text().strip()
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        print(f"ERROR: invalid version in {VERSION_FILE}: {version!r}", file=sys.stderr)
        return 2

    stale: list[str] = []
    for rel in MANAGED_FILES:
        p = AI_AGENTS / rel
        if not p.exists():
            print(f"ERROR: managed file missing: {rel}", file=sys.stderr)
            return 2
        before = p.read_text()
        after = sync_text(before, version)
        if rel == "catalog.json":
            data = json.loads(after)
            if data.get("plugin_version") != version or data.get("current_release") != f"v{version}":
                print(f"ERROR: catalog.json version fields do not match {version}", file=sys.stderr)
                return 2
        if before != after:
            stale.append(rel)
            if not check_only:
                p.write_text(after)

    if check_only:
        if stale:
            print(f"STALE version references (expected {version}):", file=sys.stderr)
            for rel in stale:
                print(f"  - ai-agents/{rel}", file=sys.stderr)
            return 1
        print(f"VERSION_SYNC_OK: all {len(MANAGED_FILES)} managed files match ai-agents/VERSION ({version})")
        return 0

    print(f"Synced {len(stale)} file(s) to {version} (out of {len(MANAGED_FILES)} managed files):")
    for rel in stale:
        print(f"  - ai-agents/{rel}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
