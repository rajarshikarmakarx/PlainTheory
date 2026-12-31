function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeUrl(url) {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "#";
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|#)/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return "#";
}

function renderKatexSafe(tex, displayMode) {
  if (typeof window !== "undefined" && window.katex && typeof window.katex.renderToString === "function") {
    try {
      return window.katex.renderToString(tex.trim(), {
        displayMode,
        throwOnError: false,
      });
    } catch {
      // fall through to fallback
    }
  }
  return displayMode
    ? `<div class="md-math-fallback"><code>$$${escapeHtml(tex.trim())}$$</code></div>`
    : `<code class="md-math-inline">$${escapeHtml(tex.trim())}$</code>`;
}

function renderInline(raw) {
  const codeSpans = [];
  let text = String(raw).replace(/`([^`]+)`/g, (_, code) => {
    const token = `\u0000CODE${codeSpans.length}\u0000`;
    codeSpans.push(`<code>${escapeHtml(code)}</code>`);
    return token;
  });

  const mathSpans = [];
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
    const token = `\u0000MATH${mathSpans.length}\u0000`;
    mathSpans.push(renderKatexSafe(tex, true));
    return token;
  });

  text = text.replace(/(^|[^\\])\$([^\n$]+?)\$/g, (full, prefix, tex) => {
    if (!tex.trim() || /^\d/.test(tex.trim()) && /\s/.test(tex) && !/[=\\^_{}+*/-]/.test(tex)) {
      return full;
    }
    const token = `${prefix}\u0000MATH${mathSpans.length}\u0000`;
    mathSpans.push(renderKatexSafe(tex, false));
    return token;
  });

  const markSpans = [];
  text = text.replace(/<mark>([\s\S]*?)<\/mark>/gi, (_, inner) => {
    const token = `\u0000MARK${markSpans.length}\u0000`;
    markSpans.push(`<mark>${escapeHtml(inner)}</mark>`);
    return token;
  });

  text = escapeHtml(text);

  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    return `<img src="${sanitizeUrl(src)}" alt="${alt}" loading="lazy" />`;
  });

  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const safe = sanitizeUrl(href);
    const isExt = /^https?:\/\//i.test(safe);
    const attrs = isExt ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${safe}"${attrs}>${label}</a>`;
  });

  text = text.replace(/~~([\s\S]+?)~~/g, "<del>$1</del>");
  text = text.replace(/\*\*\*([\s\S]+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  text = text.replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/__([\s\S]+?)__/g, "<strong>$1</strong>");
  text = text.replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>");
  text = text.replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>");

  text = text.replace(/\u0000MARK(\d+)\u0000/g, (_, i) => markSpans[Number(i)] || "");
  text = text.replace(/\u0000MATH(\d+)\u0000/g, (_, i) => mathSpans[Number(i)] || "");
  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codeSpans[Number(i)] || "");

  return text;
}

function isTableSeparator(line) {
  return /^\s*\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(line);
}

function parseTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

export function renderMarkdown(markdown) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code blocks
    const fenceMatch = line.match(/^```([a-zA-Z0-9_-]*)(.*)$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "text";
      const meta = fenceMatch[2] || "";
      const titleMatch = meta.match(/title=["']([^"']+)["']/);
      const headerLabel = titleMatch ? titleMatch[1] : lang;
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const rawCode = codeLines.join("\n");
      if (lang.toLowerCase() === "mermaid") {
        out.push(
          `<div class="md-mermaid-block"><div class="md-code-lang">mermaid</div><div class="mermaid-render" data-mermaid="${escapeHtml(rawCode)}"><pre class="mermaid-fallback">${escapeHtml(rawCode)}</pre></div></div>`
        );
        continue;
      }
      out.push(
        `<div class="md-code-block"><div class="md-code-lang">${escapeHtml(headerLabel)}</div><pre class="shiki" data-lang="${escapeHtml(lang)}"><code>${escapeHtml(rawCode)}</code></pre></div>`
      );
      continue;
    }

    // Block Display Math ($$ ... $$)
    if (/^\s*\$\$/.test(line)) {
      const trimmed = line.trim();
      if (trimmed.length > 4 && trimmed.endsWith("$$")) {
        const tex = trimmed.slice(2, -2);
        out.push(`<div class="md-math-block">${renderKatexSafe(tex, true)}</div>`);
        i++;
        continue;
      }
      const mathLines = [];
      const firstRest = trimmed.slice(2);
      if (firstRest) mathLines.push(firstRest);
      i++;
      while (i < lines.length && !lines[i].trim().endsWith("$$")) {
        mathLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        const lastLine = lines[i].trim();
        const beforeClose = lastLine.slice(0, -2);
        if (beforeClose) mathLines.push(beforeClose);
        i++;
      }
      out.push(`<div class="md-math-block">${renderKatexSafe(mathLines.join("\n"), true)}</div>`);
      continue;
    }

    // MDX <MediaContainer ... /> tag support
    if (/^\s*<MediaContainer\b/i.test(line)) {
      const blockLines = [line];
      while (i + 1 < lines.length && !/\/>\s*$/.test(blockLines[blockLines.length - 1])) {
        i++;
        blockLines.push(lines[i]);
      }
      i++;
      const block = blockLines.join(" ");
      const srcMatch = block.match(/src=["']([^"']+)["']/);
      const altMatch = block.match(/alt=["']([^"']*)["']/);
      if (srcMatch) {
        out.push(
          `<figure class="md-media" style="text-align:center"><img src="${sanitizeUrl(srcMatch[1])}" alt="${escapeHtml(altMatch ? altMatch[1] : "")}" /></figure>`
        );
      }
      continue;
    }

    // MDX <Center>...</Center> block support
    if (/^\s*<Center>\s*$/i.test(line)) {
      const innerLines = [];
      i++;
      while (i < lines.length && !/^\s*<\/Center>\s*$/i.test(lines[i])) {
        innerLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out.push(`<div style="text-align:center">${renderMarkdown(innerLines.join("\n"))}</div>`);
      continue;
    }

    // HTML / MDX <iframe ... /> or <iframe ...></iframe> embed support
    if (/^\s*<iframe\b/i.test(line)) {
      const blockLines = [line];
      while (
        i + 1 < lines.length &&
        !/(?:\/>|<\/iframe>)\s*$/i.test(blockLines[blockLines.length - 1])
      ) {
        i++;
        blockLines.push(lines[i]);
      }
      i++;
      const block = blockLines.join("\n");
      const srcMatch = block.match(/\bsrc=["']([^"']+)["']/i);
      const titleMatch = block.match(/\btitle=["']([^"']*)["']/i);
      const widthMatch = block.match(/\bwidth=["']?([0-9]+%|[0-9]+(?:px)?)["']?/i);
      const heightMatch = block.match(/\bheight=["']?([0-9]+%|[0-9]+(?:px)?)["']?/i);
      const loadingMatch = block.match(/\bloading=["'](lazy|eager)["']/i);

      if (srcMatch) {
        const safeSrc = sanitizeUrl(srcMatch[1]);
        const safeTitle = escapeHtml(titleMatch ? titleMatch[1] : "Embedded simulation");
        const safeWidth = escapeHtml(widthMatch ? widthMatch[1] : "100%");
        const safeHeight = escapeHtml(heightMatch ? heightMatch[1] : "1400");
        const safeLoading = loadingMatch ? loadingMatch[1].toLowerCase() : "lazy";
        out.push(
          `<div class="md-embed"><iframe src="${safeSrc}" title="${safeTitle}" width="${safeWidth}" height="${safeHeight}" loading="${safeLoading}" style="border: 1px solid #252923; border-radius: 12px; background: #111311; display: block; width: 100%; margin: 1.5rem 0;"></iframe></div>`
        );
      } else {
        out.push(`<pre><code>${escapeHtml(block)}</code></pre>`);
      }
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push("<hr />");
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${renderInline(headingMatch[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // Blockquotes
    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${renderMarkdown(quoteLines.join("\n"))}</blockquote>`);
      continue;
    }

    // GFM Tables
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map(
          (row) =>
            `<tr>${headers.map((_, colIdx) => `<td>${renderInline(row[colIdx] || "")}</td>`).join("")}</tr>`
        )
        .join("")}</tbody>`;
      out.push(`<div class="md-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Lists (unordered & ordered)
    const ulMatch = line.match(/^\s*[-*+]\s+(.*)$/);
    const olMatch = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ulMatch || olMatch) {
      const isOrdered = Boolean(olMatch);
      const tag = isOrdered ? "ol" : "ul";
      const items = [];
      while (i < lines.length) {
        const cur = lines[i];
        const m = isOrdered
          ? cur.match(/^\s*\d+\.\s+(.*)$/)
          : cur.match(/^\s*[-*+]\s+(.*)$/);
        if (!m) break;
        const itemContent = m[1];
        const taskMatch = !isOrdered && itemContent.match(/^\[( |x|X)\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === "x" ? " checked" : "";
          items.push(
            `<li class="md-task"><input type="checkbox" disabled${checked} /> <span>${renderInline(taskMatch[2])}</span></li>`
          );
        } else {
          items.push(`<li>${renderInline(itemContent)}</li>`);
        }
        i++;
      }
      out.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    // Paragraphs
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^```/.test(lines[i]) &&
      !/^\s*\$\$/.test(lines[i]) &&
      !/^#{1,6}\s/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i]) &&
      !/^\s*<MediaContainer\b/i.test(lines[i]) &&
      !/^\s*<iframe\b/i.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    out.push(`<p>${renderInline(paraLines.join(" "))}</p>`);
  }

  return out.join("\n");
}
