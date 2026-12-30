const KNOWN_ORDER = [
  "title",
  "module",
  "moduleOrder",
  "subsection",
  "subsectionOrder",
  "order",
  "level",
  "publishedAt",
  "updatedAt",
  "summary",
  "image",
  "draft",
];

function unquoteYamlValue(raw) {
  const trimmed = raw.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (/^-?\d+$/.test(trimmed)) return Number(trimmed);
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    const inner = trimmed.slice(1, -1);
    if (trimmed.startsWith('"')) {
      return inner
        .replace(/\\"/g, '"')
        .replace(/\\n/g, "\n")
        .replace(/\\\\/g, "\\");
    }
    return inner.replace(/''/g, "'");
  }
  return trimmed;
}

function formatYamlValue(value) {
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  const str = String(value ?? "");
  const escaped = str
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, " ");
  return `"${escaped}"`;
}

export function parseFrontmatterFile(rawText) {
  const normalized = rawText.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, content: normalized };
  }

  const [, yamlBlock, body] = match;
  const data = {};

  for (const line of yamlBlock.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const rawVal = line.slice(colonIdx + 1);
    if (!key) continue;
    data[key] = unquoteYamlValue(rawVal);
  }

  return {
    data,
    content: body.replace(/^\n+/, ""),
  };
}

export function serializeFrontmatterFile(data, content) {
  const lines = ["---"];
  const emitted = new Set();

  for (const key of KNOWN_ORDER) {
    const val = data[key];
    if (val === undefined || val === null || val === "") continue;
    if (key === "draft" && val === false) continue;
    lines.push(`${key}: ${formatYamlValue(val)}`);
    emitted.add(key);
  }

  for (const [key, val] of Object.entries(data)) {
    if (emitted.has(key)) continue;
    if (val === undefined || val === null || val === "") continue;
    lines.push(`${key}: ${formatYamlValue(val)}`);
  }

  lines.push("---", "");
  const cleanBody = String(content ?? "").replace(/\r\n/g, "\n").replace(/^\n+/, "");
  return `${lines.join("\n")}${cleanBody}${cleanBody.endsWith("\n") || cleanBody === "" ? "" : "\n"}`;
}
