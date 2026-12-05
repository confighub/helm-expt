#!/usr/bin/env node
/**
 * Render human-facing Markdown docs from confighubai/confighub-mini-plugin
 * into static on-site HTML pages under ai-agents/docs/ using assets/site.css
 * and assets/site.js, and rewrite outbound GitHub doc links in ai-agents/*.html
 * (and assets/site.js) to those on-site routes.
 *
 * Zero external npm dependencies (Node ESM only).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "..");
const SITE_DIR = path.join(REPO_ROOT, "ai-agents");
const DOCS_OUT_DIR = path.join(SITE_DIR, "docs");
const PLUGIN_REPO =
  process.env.PLUGIN_REPO || path.resolve(REPO_ROOT, "..", "confighub-mini-plugin");
const GITHUB_REPO_URL = "https://github.com/confighubai/confighub-mini-plugin";

const TOP_HTML_FILES = fs
  .readdirSync(SITE_DIR)
  .filter((name) => name.endsWith(".html"))
  .sort()
  .map((name) => path.join(SITE_DIR, name));

const SITE_JS_PATH = path.join(SITE_DIR, "assets", "site.js");

const GITHUB_DOC_URL_RE =
  /https:\/\/github\.com\/confighubai\/confighub-mini-plugin\/(?:blob|tree)\/main\/([^"'\s#<>)]+)(#[^"'\s<>)]*)?/g;
const LOCAL_DOC_URL_RE =
  /(?<![a-zA-Z0-9_/-])docs\/([^"'\s#<>)]+\.html)(#[^"'\s<>)]*)?/g;

/** Map a repo-relative .md path to its output path relative to ai-agents/docs/. */
function repoMdToOutRel(repoRel) {
  const norm = path.posix.normalize(repoRel).replace(/^\/+/, "");
  if (norm === "README.md") return "plugin-readme.html";
  if (norm === "AGENTS.md") return "AGENTS.html";
  if (norm === "CONTRIBUTING.md") return "CONTRIBUTING.html";
  if (norm === "ci/README.md") return "ci-readme.html";
  if (norm === "evaluate/README.md") return "evaluate-readme.html";
  if (norm === "review/README.md") return "review-readme.html";
  if (norm.startsWith("docs/")) return norm.slice("docs/".length).replace(/\.md$/i, ".html");
  return norm.replace(/\.md$/i, ".html");
}

/** Reverse-map an on-site docs/<outRel> path back to its repo-relative .md path. */
function outRelToRepoMd(outRel) {
  const norm = path.posix.normalize(outRel).replace(/^\/+/, "");
  if (norm === "plugin-readme.html") return "README.md";
  if (norm === "AGENTS.html") return "AGENTS.md";
  if (norm === "CONTRIBUTING.html") return "CONTRIBUTING.md";
  if (norm === "ci-readme.html") return "ci/README.md";
  if (norm === "evaluate-readme.html") return "evaluate/README.md";
  if (norm === "review-readme.html") return "review/README.md";
  const asMd = norm.replace(/\.html$/i, ".md");
  if (fs.existsSync(path.join(PLUGIN_REPO, asMd))) return asMd;
  if (fs.existsSync(path.join(PLUGIN_REPO, "docs", asMd))) return `docs/${asMd}`;
  return null;
}

/** Resolve a repo-relative or GitHub blob/tree link against curRepoRel to a repo file or dir. */
function resolveRepoTarget(curRepoRel, rawTarget) {
  const cleaned = rawTarget.split("#")[0].split("?")[0].trim();
  if (!cleaned) return null;

  let rel;
  if (/^https?:\/\//i.test(cleaned)) {
    const m = /^https:\/\/github\.com\/confighubai\/confighub-mini-plugin\/(?:blob|tree)\/main\/(.+)$/.exec(
      cleaned
    );
    if (!m) return null;
    rel = m[1];
  } else {
    const baseDir = curRepoRel ? path.posix.dirname(curRepoRel) : "";
    rel = path.posix.normalize(path.posix.join(baseDir, cleaned));
  }

  rel = rel.replace(/\/+$/, "").replace(/^\.\//, "");
  if (rel === ".") rel = "";
  if (rel.startsWith("..")) return null;

  const fullPath = path.join(PLUGIN_REPO, rel);
  if (fs.existsSync(fullPath)) {
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      const readme = rel ? `${rel}/README.md` : "README.md";
      if (fs.existsSync(path.join(PLUGIN_REPO, readme))) {
        return { repoRel: readme, isMd: true, isDir: true };
      }
      return { repoRel: rel, isMd: false, isDir: true };
    }
    if (stat.isFile()) {
      return { repoRel: rel, isMd: rel.toLowerCase().endsWith(".md"), isDir: false };
    }
  }
  return null;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** GitHub-compatible heading slugger with per-document deduplication. */
function createSlugger() {
  const counts = new Map();
  return function slugify(rawHeading) {
    let text = rawHeading
      .replace(/`([^`]*)`/g, "$1")
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/<\/?[a-zA-Z][^>]*>/g, "")
      .replace(/[*_~]/g, "")
      .trim()
      .toLowerCase();

    // Strip punctuation except letters, numbers, space, underscore, hyphen.
    // Do not collapse consecutive hyphens so "Git + CLAUDE.md" -> "git--claudemd".
    text = text.replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-");
    if (!text) text = "section";

    if (!counts.has(text)) {
      counts.set(text, 1);
      return text;
    }
    let idx = counts.get(text);
    let candidate = `${text}-${idx}`;
    while (counts.has(candidate)) {
      idx += 1;
      candidate = `${text}-${idx}`;
    }
    counts.set(text, idx + 1);
    counts.set(candidate, 1);
    return candidate;
  };
}

/** Strip YAML frontmatter and HTML comments outside code fences. */
function preprocessMarkdown(raw) {
  let text = raw.replace(/\r\n?/g, "\n");
  if (text.startsWith("---\n")) {
    const end = text.indexOf("\n---\n", 4);
    if (end !== -1) {
      text = text.slice(end + 5);
    }
  }

  // Strip HTML comments only outside fenced code blocks
  const lines = text.split("\n");
  const out = [];
  let fence = null;
  let inComment = false;

  for (const line of lines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (!inComment && fenceMatch) {
      const marker = fenceMatch[1];
      if (!fence) fence = { ch: marker[0], len: marker.length };
      else if (marker[0] === fence.ch && marker.length >= fence.len && /^\s*(`{3,}|~{3,})\s*$/.test(line)) {
        fence = null;
      }
      out.push(line);
      continue;
    }
    if (fence) {
      out.push(line);
      continue;
    }

    let cur = line;
    if (inComment) {
      const closeIdx = cur.indexOf("-->");
      if (closeIdx === -1) continue;
      cur = cur.slice(closeIdx + 3);
      inComment = false;
      if (!cur.trim()) continue;
    }

    // Remove inline comments on this line
    cur = cur.replace(/<!--[\s\S]*?-->/g, "");
    const openIdx = cur.indexOf("<!--");
    if (openIdx !== -1) {
      const before = cur.slice(0, openIdx);
      inComment = true;
      if (before.trim()) out.push(before);
      continue;
    }

    out.push(cur);
  }
  return out.join("\n");
}

/** Resolve a markdown link target to either an on-site relative .html path or a GitHub URL. */
function rewriteMarkdownHref(rawHref, ctx) {
  const href = rawHref.trim();
  if (!href || href.startsWith("#") || href.startsWith("mailto:")) return href;

  const hashIdx = href.indexOf("#");
  const pathPart = hashIdx === -1 ? href : href.slice(0, hashIdx);
  const fragment = hashIdx === -1 ? "" : href.slice(hashIdx);

  if (/^https?:\/\//i.test(pathPart) && !pathPart.startsWith(`${GITHUB_REPO_URL}/`)) {
    return href;
  }

  const resolved = resolveRepoTarget(ctx.repoRel, pathPart);
  if (resolved && resolved.isMd && ctx.renderedSet.has(resolved.repoRel)) {
    const targetOutRel = repoMdToOutRel(resolved.repoRel);
    const relHtml = path.posix.relative(path.posix.dirname(ctx.outRel), targetOutRel);
    return (relHtml || path.posix.basename(targetOutRel)) + fragment;
  }
  if (resolved) {
    const kind = resolved.isDir ? "tree" : "blob";
    return `${GITHUB_REPO_URL}/${kind}/main/${resolved.repoRel}${fragment}`;
  }
  if (!/^https?:\/\//i.test(pathPart)) {
    const joined = path.posix
      .normalize(path.posix.join(path.posix.dirname(ctx.repoRel), pathPart))
      .replace(/^\.\//, "");
    return `${GITHUB_REPO_URL}/blob/main/${joined}${fragment}`;
  }
  return href;
}

/** Find matching closing ')' for a markdown link URL starting right after '('. */
function extractParenTarget(str, openIdx) {
  let depth = 1;
  let i = openIdx + 1;
  while (i < str.length && depth > 0) {
    const ch = str[i];
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    i += 1;
  }
  if (depth !== 0) return null;
  const rawInside = str.slice(openIdx + 1, i - 1).trim();
  // Strip optional title: url "title" or url 'title'
  const urlMatch = /^<([^>]+)>|^([^\s]+)/.exec(rawInside);
  const url = urlMatch ? urlMatch[1] || urlMatch[2] : rawInside;
  return { url, endIdx: i };
}

/** Render inline Markdown (code spans, links, bold, italic, safe inline HTML tags). */
function renderInline(text, ctx) {
  const placeholders = [];
  const stash = (html) => {
    const token = `\u0000P${placeholders.length}\u0000`;
    placeholders.push(html);
    return token;
  };

  // 1. Protect inline code spans (`...` or ``...``)
  let s = text.replace(/(`+)([\s\S]*?)\1/g, (_m, _ticks, code) => {
    const trimmed = code.startsWith(" ") && code.endsWith(" ") && code.length > 1 ? code.slice(1, -1) : code;
    return stash(`<code>${escapeHtml(trimmed)}</code>`);
  });

  // 2. Protect safe inline HTML tags (`<code>`, `<strong>`, `<em>`, `<sup>`, `<br>`)
  s = s.replace(/<(\/?)(code|strong|em|sup|br)\s*(\/?)>/gi, (_m, slash, tag, selfClose) => {
    const t = tag.toLowerCase();
    if (t === "br") return stash("<br>");
    return stash(`<${slash ? "/" : ""}${t}>`);
  });

  // 3. Protect autolinks like <https://...>
  s = s.replace(/<(https?:\/\/[^\s>]+)>/g, (_m, url) => {
    const safeUrl = escapeHtml(url);
    return stash(`<a href="${safeUrl}">${safeUrl}</a>`);
  });

  // 4. Parse Markdown links [label](url) iteratively so balanced parens and nested code work
  let out = "";
  let i = 0;
  while (i < s.length) {
    if (s[i] === "[" && (i === 0 || s[i - 1] !== "\\")) {
      // Find matching ]
      let j = i + 1;
      let bracketDepth = 1;
      while (j < s.length && bracketDepth > 0) {
        if (s[j] === "\\") {
          j += 2;
          continue;
        }
        if (s[j] === "[") bracketDepth += 1;
        else if (s[j] === "]") bracketDepth -= 1;
        j += 1;
      }
      if (bracketDepth === 0 && s[j] === "(") {
        const labelRaw = s.slice(i + 1, j - 1);
        const target = extractParenTarget(s, j);
        if (target) {
          const rewritten = rewriteMarkdownHref(target.url, ctx);
          const labelHtml = renderInlineWithoutLinks(labelRaw, placeholders);
          out += stash(`<a href="${escapeHtml(rewritten)}">${labelHtml}</a>`);
          i = target.endIdx;
          continue;
        }
      }
    }
    out += s[i];
    i += 1;
  }

  return restorePlaceholders(formatEmphasisAndEscape(out), placeholders);
}

function renderInlineWithoutLinks(text, placeholders) {
  return formatEmphasisAndEscape(text);
}

function formatEmphasisAndEscape(str) {
  let s = escapeHtml(str);
  // Restore escaped markdown punctuation like \* \_ \[ \]
  s = s.replace(/\\([\\`*_{}[\]()#+\-.!|])/g, "$1");
  // Bold (**...** or __...__)
  s = s.replace(/\*\*([^\s*](?:[\s\S]*?[^\s*])?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[\s(])__([^\s_](?:[\s\S]*?[^\s_])?)__(?=$|[\s).,;:!?])/g, "$1<strong>$2</strong>");
  // Italic (*...* or _..._)
  s = s.replace(/(^|[\s(])\*([^\s*](?:[^*]*?[^\s*])?)\*(?=$|[\s).,;:!?])/g, "$1<em>$2</em>");
  s = s.replace(/(^|[\s(])_([^\s_](?:[^_]*?[^\s_])?)_(?=$|[\s).,;:!?])/g, "$1<em>$2</em>");
  return s;
}

function restorePlaceholders(str, placeholders) {
  let cur = str;
  // Restore repeatedly in case a placeholder contained another placeholder
  let guard = 0;
  while (cur.includes("\u0000P") && guard < 10) {
    cur = cur.replace(/\u0000P(\d+)\u0000/g, (_m, idx) => placeholders[Number(idx)] ?? "");
    guard += 1;
  }
  return cur;
}

/** Split a Markdown pipe table row while ignoring pipes inside backticks or escaped \|. */
function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|") && !trimmed.endsWith("\\|")) trimmed = trimmed.slice(0, -1);

  const cells = [];
  let cur = "";
  let inCode = false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === "\\" && trimmed[i + 1] === "|") {
      cur += "|";
      i += 1;
      continue;
    }
    if (ch === "`") {
      inCode = !inCode;
      cur += ch;
      continue;
    }
    if (ch === "|" && !inCode) {
      cells.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function isTableSeparator(line) {
  const trimmed = line.trim();
  if (!trimmed.includes("-")) return false;
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(trimmed);
}

function isFenceStart(line) {
  const m = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
  if (!m) return null;
  const marker = m[1];
  // Backtick info strings cannot contain backticks
  if (marker[0] === "`" && m[2].includes("`")) return null;
  return { ch: marker[0], len: marker.length, info: m[2].trim() };
}

function isFenceEnd(line, fence) {
  const m = /^\s*(`{3,}|~{3,})\s*$/.exec(line);
  if (!m) return false;
  return m[1][0] === fence.ch && m[1].length >= fence.len;
}

function isBlockStart(lines, idx) {
  const line = lines[idx];
  if (!line.trim()) return true;
  if (/^\s*#{1,6}\s+/.test(line)) return true;
  if (isFenceStart(line)) return true;
  if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) return true;
  if (/^\s*>/.test(line)) return true;
  if (/^\s*<details(?:\s|>|$)/i.test(line) || /^\s*<\/details>/i.test(line)) return true;
  if (/^\s*(?:[-*+]|\d+\.)\s+/.test(line)) return true;
  if (idx + 1 < lines.length && line.includes("|") && isTableSeparator(lines[idx + 1])) return true;
  return false;
}

/** Parse a <details>...</details> block starting at lines[startIdx] with balanced nesting. */
function parseDetailsBlock(lines, startIdx, ctx) {
  let depth = 0;
  let i = startIdx;
  const collected = [];

  while (i < lines.length) {
    const line = lines[i];
    const opens = (line.match(/<details\b[^>]*>/gi) || []).length;
    const closes = (line.match(/<\/details>/gi) || []).length;
    depth += opens;
    depth -= closes;
    collected.push(line);
    i += 1;
    if (depth <= 0) break;
  }

  // Strip outer <details...> and </details>
  let inner = collected.join("\n");
  inner = inner.replace(/^\s*<details\b[^>]*>/i, "");
  inner = inner.replace(/<\/details>\s*$/i, "");

  let summaryHtml = "Details";
  const summaryMatch = /^\s*<summary\b[^>]*>([\s\S]*?)<\/summary>/i.exec(inner);
  if (summaryMatch) {
    // Decode pre-encoded &amp; in raw HTML <summary> before renderInline() re-escapes entities.
    summaryHtml = renderInline(summaryMatch[1].trim().replace(/&amp;/g, "&"), ctx);
    inner = inner.slice(summaryMatch[0].length);
  }

  // Dedent common indentation if <details> was indented inside a list item
  const innerLines = dedentLines(inner.split("\n"));
  const bodyHtml = renderBlocks(innerLines, ctx);
  return {
    html: `<details>\n<summary>${summaryHtml}</summary>\n${bodyHtml}\n</details>`,
    nextIdx: i,
  };
}

function dedentLines(lines) {
  const nonEmpty = lines.filter((l) => l.trim().length > 0);
  if (!nonEmpty.length) return lines;
  const minIndent = Math.min(...nonEmpty.map((l) => l.match(/^ */)[0].length));
  if (minIndent === 0) return lines;
  return lines.map((l) => (l.length >= minIndent ? l.slice(minIndent) : l.trimStart()));
}

/** Parse a bullet or numbered list starting at lines[startIdx]. */
function parseListBlock(lines, startIdx, ctx) {
  const firstMatch = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(lines[startIdx]);
  const baseIndent = firstMatch[1].length;
  const ordered = /^\d+\./.test(firstMatch[2]);
  const tag = ordered ? "ol" : "ul";
  const items = [];
  let i = startIdx;

  while (i < lines.length) {
    const curMatch = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(lines[i]);
    if (!curMatch) break;
    const indent = curMatch[1].length;
    const isOrd = /^\d+\./.test(curMatch[2]);
    if (indent !== baseIndent || isOrd !== ordered) break;

    const itemContentIndent = indent + curMatch[2].length + 1;
    const itemLines = [curMatch[3]];
    i += 1;
    let fence = null;
    let detailsDepth = 0;

    while (i < lines.length) {
      const line = lines[i];
      if (fence) {
        itemLines.push(stripIndent(line, itemContentIndent));
        if (isFenceEnd(line, fence)) fence = null;
        i += 1;
        continue;
      }
      if (detailsDepth > 0) {
        detailsDepth += (line.match(/<details\b[^>]*>/gi) || []).length;
        detailsDepth -= (line.match(/<\/details>/gi) || []).length;
        itemLines.push(stripIndent(line, itemContentIndent));
        i += 1;
        continue;
      }
      if (!line.trim()) {
        // Look ahead: if next non-empty line is indented beyond baseIndent, keep it in this item
        let look = i + 1;
        while (look < lines.length && !lines[look].trim()) look += 1;
        if (look < lines.length) {
          const nextIndent = lines[look].match(/^ */)[0].length;
          if (nextIndent > baseIndent) {
            itemLines.push("");
            i += 1;
            continue;
          }
        }
        i += 1;
        break;
      }

      const siblingMatch = /^(\s*)([-*+]|\d+\.)\s+/.exec(line);
      if (siblingMatch && siblingMatch[1].length <= baseIndent) break;

      const lineIndent = line.match(/^ */)[0].length;
      if (lineIndent > baseIndent || !isBlockStart(lines, i)) {
        const stripped = stripIndent(line, Math.min(lineIndent, itemContentIndent));
        const fStart = isFenceStart(stripped);
        if (fStart) fence = fStart;
        const dOpens = (stripped.match(/<details\b[^>]*>/gi) || []).length;
        const dCloses = (stripped.match(/<\/details>/gi) || []).length;
        if (dOpens > dCloses) detailsDepth += dOpens - dCloses;
        itemLines.push(stripped);
        i += 1;
        continue;
      }
      break;
    }

    const innerHtml = renderBlocks(itemLines, ctx, { unwrapSingleParagraph: true });
    items.push(`<li>${innerHtml}</li>`);
  }

  return {
    html: `<${tag} class="tight">\n${items.join("\n")}\n</${tag}>`,
    nextIdx: i,
  };
}

function stripIndent(line, n) {
  let count = 0;
  while (count < n && count < line.length && line[count] === " ") count += 1;
  return line.slice(count);
}

/** Render an array of Markdown lines into HTML blocks. */
function renderBlocks(lines, ctx, opts = {}) {
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // 1. Fenced code block
    const fence = isFenceStart(line);
    if (fence) {
      i += 1;
      const codeLines = [];
      while (i < lines.length && !isFenceEnd(lines[i], fence)) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(
        `<div class="snip"><button type="button" class="copy-btn" data-copy>Copy</button><pre><code>${escapeHtml(
          codeLines.join("\n")
        )}</code></pre></div>`
      );
      continue;
    }

    // 2. <details> block
    if (/^\s*<details\b/i.test(line)) {
      const res = parseDetailsBlock(lines, i, ctx);
      blocks.push(res.html);
      i = res.nextIdx;
      continue;
    }

    // 3. ATX heading (#..####, cap at h4 or support h1..h6)
    const hMatch = /^\s*(#{1,6})\s+(.+?)\s*#*$/.exec(line);
    if (hMatch) {
      const level = Math.min(hMatch[1].length, 4);
      const rawText = hMatch[2].trim();
      const id = ctx.slugify(rawText);
      if (level === 1 && !ctx.firstH1) ctx.firstH1 = rawText.replace(/`([^`]*)`/g, "$1");
      blocks.push(`<h${level} id="${escapeHtml(id)}">${renderInline(rawText, ctx)}</h${level}>`);
      i += 1;
      continue;
    }

    // 4. Horizontal rule
    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blocks.push("<hr>");
      i += 1;
      continue;
    }

    // 5. Blockquote
    if (/^\s*>/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && (/^\s*>/.test(lines[i]) || (lines[i].trim() && !isBlockStart(lines, i)))) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      blocks.push(`<blockquote class="callout">\n${renderBlocks(quoteLines, ctx)}\n</blockquote>`);
      continue;
    }

    // 6. Pipe table
    if (i + 1 < lines.length && line.includes("|") && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h, ctx)}</th>`).join("")}</tr></thead>`;
      const tbody = rows.length
        ? `<tbody>\n${rows
            .map((r) => `<tr>${headers.map((_h, idx) => `<td>${renderInline(r[idx] ?? "", ctx)}</td>`).join("")}</tr>`)
            .join("\n")}\n</tbody>`
        : "";
      blocks.push(`<div class="tablewrap"><table>\n${thead}\n${tbody}\n</table></div>`);
      continue;
    }

    // 7. List
    if (/^\s*(?:[-*+]|\d+\.)\s+/.test(line)) {
      const res = parseListBlock(lines, i, ctx);
      blocks.push(res.html);
      i = res.nextIdx;
      continue;
    }

    // 8. Paragraph
    const paraLines = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines, i)) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (!paraLines.length) {
      // Fallback for stray line that triggered isBlockStart (e.g. stray </details>)
      paraLines.push(lines[i].trim());
      i += 1;
    }
    const paraInner = renderInline(paraLines.join(" "), ctx);
    blocks.push(opts.unwrapSingleParagraph && blocks.length === 0 && (i >= lines.length || !lines[i]?.trim()) ? paraInner : `<p>${paraInner}</p>`);
  }

  if (opts.unwrapSingleParagraph && blocks.length === 1 && blocks[0].startsWith("<p>") && blocks[0].endsWith("</p>")) {
    return blocks[0].slice(3, -4);
  }
  return blocks.join("\n");
}

function renderDocPage({ repoRel, outRel, markdown, renderedSet }) {
  const depth = outRel.split("/").length; // inside ai-agents/docs/<outRel>, depth >= 1 -> prefix is "../".repeat(depth)
  const prefix = "../".repeat(depth);
  const githubSourceUrl = `${GITHUB_REPO_URL}/blob/main/${repoRel}`;

  const ctx = {
    repoRel,
    outRel,
    renderedSet,
    slugify: createSlugger(),
    firstH1: "",
  };

  const cleaned = preprocessMarkdown(markdown);
  const bodyHtml = renderBlocks(cleaned.split("\n"), ctx);
  const titleText = ctx.firstH1 || path.posix.basename(repoRel, ".md");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${escapeHtml(titleText)} — ConfigHub for coding agents documentation (${escapeHtml(repoRel)}).">
<title>${escapeHtml(titleText)} · ConfigHub for coding agents</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none'%3E%3Crect x='2' y='3' width='16' height='3' rx='1' fill='%23b83b04' opacity='0.45'/%3E%3Crect x='2' y='8.5' width='16' height='3' rx='1' fill='%23b83b04' opacity='0.72'/%3E%3Crect x='2' y='14' width='16' height='3' rx='1' fill='%23b83b04'/%3E%3C/svg%3E">
<script src="${prefix}assets/init.js"></script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="${prefix}assets/site.css">
</head>
<body>
<div class="wrap">
<header class="topbar">
  <a class="eyebrow" href="${prefix}index.html">ConfigHub · Durable config for coding agents</a>
  <nav class="topnav" aria-label="Primary navigation">
    <a href="${prefix}learn.html">Learn</a>
    <a href="${prefix}stories.html">Stories</a>
    <a href="${prefix}starters.html">Starters</a>
    <a href="${prefix}reference.html" aria-current="page">Docs</a>
    <a href="${prefix}../site/">K8s Workshop</a>
    <span class="themesw" role="group" aria-label="Color theme" data-theme-switch>
      <button type="button" data-th="light" aria-pressed="false">Light</button>
      <button type="button" data-th="system" aria-pressed="true">Auto</button>
      <button type="button" data-th="dark" aria-pressed="false">Dark</button>
    </span>
  </nav>
</header>

<section class="doc-body">
  <div class="doc-meta">
    <span class="small muted"><a href="${prefix}reference.html">Docs</a> / <code>${escapeHtml(repoRel)}</code></span>
    <a class="small" href="${escapeHtml(githubSourceUrl)}">Source on GitHub →</a>
  </div>
${bodyHtml}
</section>

<footer>
  <p>ConfigHub for coding agents · <a href="${prefix}index.html">Overview</a> · <a href="${prefix}learn.html">Learn</a> · <a href="${prefix}stories.html">Stories</a> · <a href="${prefix}agentic-ops.html">Agentic Ops</a> · <a href="${prefix}swarms.html">Swarms deck</a> · <a href="${prefix}starters.html">Starters</a> · <a href="${prefix}reference.html">Docs</a> · <a href="${prefix}trust.html">Proof &amp; limits</a> · <a href="${prefix}../site/">K8s Workshop</a> · <a href="${prefix}mini.md">mini.md</a> · <a href="${prefix}auth.md">auth.md</a> · <a href="https://confighub.com">confighub.com</a> · <a href="https://confighub.com/security">Security</a> · <a href="https://confighub.com/enterprise">Enterprise</a> · <a href="${escapeHtml(githubSourceUrl)}">Source on GitHub</a></p>
</footer>
</div>
<script src="${prefix}assets/site.js"></script>
</body>
</html>
`;
}

/** Recursively discover all .md files reachable from ai-agents/*.html and assets/site.js. */
function discoverAllMarkdownFiles() {
  const seeds = [];
  const filesToScan = [...TOP_HTML_FILES, SITE_JS_PATH];

  for (const file of filesToScan) {
    const content = fs.readFileSync(file, "utf8");
    for (const m of content.matchAll(GITHUB_DOC_URL_RE)) {
      const resolved = resolveRepoTarget("", m[1]);
      if (resolved && resolved.isMd) seeds.push(resolved.repoRel);
    }
    for (const m of content.matchAll(LOCAL_DOC_URL_RE)) {
      const repoRel = outRelToRepoMd(m[1]);
      if (repoRel) seeds.push(repoRel);
    }
  }

  const discovered = new Set();
  const queue = [];
  for (const s of seeds) {
    if (!discovered.has(s)) {
      discovered.add(s);
      queue.push(s);
    }
  }

  let idx = 0;
  while (idx < queue.length) {
    const cur = queue[idx++];
    const mdText = fs.readFileSync(path.join(PLUGIN_REPO, cur), "utf8");
    // Strip fenced code blocks when scanning for links
    const withoutFences = mdText.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "");
    for (const m of withoutFences.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const targetRaw = m[1].trim().split(/\s+/)[0].replace(/^<|>$/g, "");
      if (!targetRaw || targetRaw.startsWith("#") || targetRaw.startsWith("mailto:")) continue;
      if (/^https?:\/\//i.test(targetRaw) && !targetRaw.startsWith(`${GITHUB_REPO_URL}/`)) continue;
      const resolved = resolveRepoTarget(cur, targetRaw);
      if (resolved && resolved.isMd && !discovered.has(resolved.repoRel)) {
        discovered.add(resolved.repoRel);
        queue.push(resolved.repoRel);
      }
    }
  }

  return discovered;
}

/** Rewrite GitHub human doc links in the 11 top-level HTML files and assets/site.js. */
function rewriteSiteLinks(renderedSet) {
  let totalRewritten = 0;
  let filesModified = 0;

  for (const htmlFile of TOP_HTML_FILES) {
    const original = fs.readFileSync(htmlFile, "utf8");
    let countInFile = 0;

    // Rewrite <a ... href="https://github.com/confighubai/confighub-mini-plugin/(blob|tree)/main/...">...</a>
    const updated = original.replace(
      /<a\b([^>]*?)href=(["'])(https:\/\/github\.com\/confighubai\/confighub-mini-plugin\/(?:blob|tree)\/main\/([^"'#]+)(#[^"']*)?)\2([^>]*)>([\s\S]*?)<\/a>/g,
      (full, pre, quote, _url, rawPath, frag = "", post, label) => {
        const plainLabel = label.replace(/<[^>]+>/g, "").trim();
        // Preserve explicit raw links or bare "GitHub" links if any
        if (/^Open raw\b/i.test(plainLabel) || plainLabel === "GitHub") return full;
        const resolved = resolveRepoTarget("", rawPath);
        if (!resolved || !resolved.isMd || !renderedSet.has(resolved.repoRel)) return full;
        const onSite = `docs/${repoMdToOutRel(resolved.repoRel)}${frag}`;
        countInFile += 1;
        return `<a${pre}href=${quote}${onSite}${quote}${post}>${label}</a>`;
      }
    );

    if (updated !== original) {
      fs.writeFileSync(htmlFile, updated, "utf8");
      filesModified += 1;
      totalRewritten += countInFile;
    }
  }

  // Also rewrite STARTERS URLs in assets/site.js so the recipe picker stays on-site
  const origJs = fs.readFileSync(SITE_JS_PATH, "utf8");
  let jsCount = 0;
  const updatedJs = origJs.replace(
    /https:\/\/github\.com\/confighubai\/confighub-mini-plugin\/(?:blob|tree)\/main\/([^"'\s#]+)(#[^"'\s]*)?/g,
    (full, rawPath, frag = "") => {
      const resolved = resolveRepoTarget("", rawPath);
      if (!resolved || !resolved.isMd || !renderedSet.has(resolved.repoRel)) return full;
      jsCount += 1;
      return `docs/${repoMdToOutRel(resolved.repoRel)}${frag}`;
    }
  );
  if (updatedJs !== origJs) {
    fs.writeFileSync(SITE_JS_PATH, updatedJs, "utf8");
    filesModified += 1;
    totalRewritten += jsCount;
  }

  return { totalRewritten, filesModified };
}

function main() {
  const discovered = discoverAllMarkdownFiles();

  // Clean and recreate ai-agents/docs/ for deterministic output
  fs.rmSync(DOCS_OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(DOCS_OUT_DIR, { recursive: true });

  const sortedDocs = [...discovered].sort();
  for (const repoRel of sortedDocs) {
    const outRel = repoMdToOutRel(repoRel);
    const outAbs = path.join(DOCS_OUT_DIR, outRel);
    fs.mkdirSync(path.dirname(outAbs), { recursive: true });
    const rawMarkdown = fs.readFileSync(path.join(PLUGIN_REPO, repoRel), "utf8");
    const markdown = rawMarkdown
      .replace(/\/home\/[a-z][a-z0-9._-]*/g, "$HOME")
      .replace(/loginctl enable-linger [a-z][a-z0-9._-]*/g, "loginctl enable-linger $USER");
    const html = renderDocPage({ repoRel, outRel, markdown, renderedSet: discovered });
    fs.writeFileSync(outAbs, html, "utf8");
  }

  const { totalRewritten, filesModified } = rewriteSiteLinks(discovered);
  console.log(
    `generated ${sortedDocs.length} doc pages in ${path.relative(process.cwd(), DOCS_OUT_DIR) || DOCS_OUT_DIR}; rewrote ${totalRewritten} links across ${filesModified} files`
  );
}

main();
