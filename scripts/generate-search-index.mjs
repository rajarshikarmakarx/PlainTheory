import { copyFile, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import GithubSlugger from "github-slugger";
import { parseFrontmatterFile } from "../cms/lib/frontmatter.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const CONTENT_DIR = path.join(ROOT_DIR, "content");
const OUTPUT_PATH = path.join(ROOT_DIR, "public", "search-index.json");
const MERMAID_SRC = path.join(ROOT_DIR, "node_modules", "mermaid", "dist", "mermaid.min.js");
const MERMAID_DEST = path.join(ROOT_DIR, "public", "vendor", "mermaid.min.js");

function normalizeTex(tex) {
  let out = String(tex || "")
    .replace(/\\(?:text|textbf|textit|mathrm|mathbf|mathbb|mathcal|operatorname|underbrace|overbrace)\{([^{}]*)\}/g, "$1")
    .replace(/\\(bar|hat|vec|tilde)\{([^{}]*)\}/g, "$1 $2")
    .replace(/\\([A-Za-z]+)/g, " $1 ")
    .replace(/\s+/g, " ");

  // Collapse nested { ... } inside frac/sqrt cleanly
  for (let pass = 0; pass < 3; pass++) {
    out = out
      .replace(/\bfrac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "($1)/($2)")
      .replace(/\bsqrt\s*\{([^{}]*)\}/g, "sqrt($1)");
  }

  return out
    .replace(/\b(?:left|right|big|Big|bigg|Bigg)\b/g, " ")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractFormulas(markdown) {
  const withoutFences = String(markdown || "").replace(/```[\s\S]*?```/g, " ");
  const seen = new Set();
  const formulas = [];

  const pushFormula = (rawTex) => {
    const cleaned = normalizeTex(rawTex);
    if (!cleaned || cleaned.length < 2) return;
    const clipped = cleaned.length > 120 ? `${cleaned.slice(0, 117)}...` : cleaned;
    const key = clipped.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    formulas.push(clipped);
  };

  for (const match of withoutFences.matchAll(/\$\$([\s\S]+?)\$\$/g)) {
    pushFormula(match[1]);
  }

  const withoutDisplay = withoutFences.replace(/\$\$[\s\S]+?\$\$/g, " ");
  for (const match of withoutDisplay.matchAll(/(?:^|[^\\])\$([^\n$]+?)\$/g)) {
    pushFormula(match[1]);
  }

  return formulas.slice(0, 25);
}

function stripMarkdownBody(markdown) {
  const stripped = String(markdown || "")
    .replace(/\r\n/g, "\n")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => ` ${normalizeTex(tex)} `)
    .replace(/(^|[^\\])\$([^\n$]+?)\$/g, (_, p, tex) => `${p} ${normalizeTex(tex)} `)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/gm, " ")
    .replace(/\|/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return stripped.length > 2500 ? stripped.slice(0, 2500) : stripped;
}

function extractHeadings(markdown) {
  const slugger = new GithubSlugger();
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const headings = [];
  let inCodeBlock = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = line.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (!match) continue;

    const rawText = match[2]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\$([^$]+)\$/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_~]/g, "")
      .trim();

    if (!rawText) continue;
    headings.push({
      id: slugger.slug(rawText),
      text: rawText,
      level: match[1].length,
    });
  }

  return headings;
}

function deriveLessonSlug(fileName) {
  return fileName.replace(/\.(md|mdx)$/i, "").replace(/^\d+-/, "");
}

function compareRank(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function normalizeTrackModules(trackModules) {
  const moduleIndex = new Map();
  const moduleNumberMap = new Map();
  const subsectionIndex = new Map();
  if (!Array.isArray(trackModules)) {
    return { moduleIndex, moduleNumberMap, subsectionIndex };
  }
  trackModules.forEach((entry, idx) => {
    const name = String(typeof entry === "string" ? entry : entry?.name || "").trim();
    if (!name) return;
    if (!moduleIndex.has(name)) {
      moduleIndex.set(name, idx);
    }
    if (
      entry &&
      typeof entry !== "string" &&
      typeof entry.number === "number" &&
      Number.isFinite(entry.number) &&
      entry.number > 0 &&
      !moduleNumberMap.has(name)
    ) {
      moduleNumberMap.set(name, Math.floor(entry.number));
    }
    if (entry && typeof entry !== "string" && Array.isArray(entry.subsections)) {
      const subMap = subsectionIndex.get(name) ?? new Map();
      entry.subsections.forEach((subName, subIdx) => {
        const trimmedSub = String(subName || "").trim();
        if (trimmedSub && !subMap.has(trimmedSub)) {
          subMap.set(trimmedSub, subIdx);
        }
      });
      subsectionIndex.set(name, subMap);
    }
  });
  return { moduleIndex, moduleNumberMap, subsectionIndex };
}

function parseModuleNumber(moduleName, fallbackNumber) {
  const match = String(moduleName || "").match(
    /^(?:Module\s+)?0*(\d+)(?:\s*[.:]\s+|\s+[-–]\s+)/i
  );
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return fallbackNumber;
}

function formatSubsectionLabel(rawSubsection, moduleNumber, subNumber) {
  const trimmed = String(rawSubsection || "").trim();
  if (!trimmed) return undefined;
  const match = trimmed.match(/^(\d+(?:\.\d+)+)(?:\s*[-–:.]\s*|\s+)(.+)$/);
  if (match) {
    return `${match[1]} ${match[2].trim()}`;
  }
  return `${moduleNumber}.${subNumber} ${trimmed}`;
}

async function generateSearchIndex() {
  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await mkdir(CONTENT_DIR, { recursive: true });

  const trackEntries = await readdir(CONTENT_DIR, { withFileTypes: true });
  const tracks = [];
  const items = [];

  for (const entry of trackEntries) {
    if (!entry.isDirectory()) continue;
    const trackDir = path.join(CONTENT_DIR, entry.name);
    let trackMeta = {
      title: entry.name.toUpperCase(),
      slug: entry.name,
      order: 999,
      level: "Core",
      summary: "",
      icon: "book",
    };

    try {
      const rawMeta = await readFile(path.join(trackDir, "_track.json"), "utf8");
      trackMeta = { ...trackMeta, ...JSON.parse(rawMeta) };
    } catch {
      continue;
    }

    tracks.push({
      slug: trackMeta.slug,
      title: trackMeta.title,
      order: Number(trackMeta.order || 999),
      level: trackMeta.level || "Core",
    });

    const trackItems = [];
    const files = await readdir(trackDir, { withFileTypes: true });
    for (const file of files) {
      if (!file.isFile() || !/\.(md|mdx)$/i.test(file.name)) continue;
      const raw = await readFile(path.join(trackDir, file.name), "utf8");
      const { data, content } = parseFrontmatterFile(raw);
      if (data.draft === true) continue;

      const slug = deriveLessonSlug(file.name);
      trackItems.push({
        id: `${trackMeta.slug}/${slug}`,
        title: String(data.title || slug),
        track: trackMeta.slug,
        trackTitle: trackMeta.title,
        trackOrder: Number(trackMeta.order || 999),
        slug,
        url: `/${trackMeta.slug}/${slug}`,
        module: String(data.module || "General"),
        moduleOrder:
          typeof data.moduleOrder === "number" && Number.isFinite(data.moduleOrder) && data.moduleOrder > 0
            ? data.moduleOrder
            : undefined,
        rawSubsection: data.subsection ? String(data.subsection).trim() : "",
        subsectionOrder:
          typeof data.subsectionOrder === "number" && Number.isFinite(data.subsectionOrder) && data.subsectionOrder > 0
            ? data.subsectionOrder
            : undefined,
        order: Number(data.order || 0),
        level: String(data.level || trackMeta.level || "Core"),
        summary: String(data.summary || ""),
        headings: extractHeadings(content),
        formulas: extractFormulas(content),
        body: stripMarkdownBody(content),
      });
    }

    trackItems.sort((a, b) => a.order - b.order);
    const { moduleIndex, moduleNumberMap, subsectionIndex } =
      normalizeTrackModules(trackMeta.modules);

    const modGroups = new Map();
    for (const item of trackItems) {
      const list = modGroups.get(item.module) ?? [];
      list.push(item);
      modGroups.set(item.module, list);
    }

    const orderedModules = Array.from(modGroups.entries())
      .map(([moduleName, modItems]) => {
        const configRank = moduleIndex.get(moduleName) ?? Infinity;
        const configNum = moduleNumberMap.get(moduleName);
        const explicitRanks = modItems
          .map((i) => i.moduleOrder)
          .filter((v) => typeof v === "number" && Number.isFinite(v) && v > 0);
        const explicitModRank =
          explicitRanks.length > 0 ? Math.min(...explicitRanks) : Infinity;
        const effectiveModRank = Number.isFinite(explicitModRank)
          ? Math.floor(explicitModRank)
          : configNum ?? Infinity;
        const minOrder = modItems[0]?.order ?? Infinity;
        return { moduleName, modItems, configRank, effectiveModRank, minOrder };
      })
      .sort(
        (a, b) =>
          compareRank(a.effectiveModRank, b.effectiveModRank) ||
          compareRank(a.configRank, b.configRank) ||
          compareRank(a.minOrder, b.minOrder) ||
          a.moduleName.localeCompare(b.moduleName)
      );

    let trackSequence = 0;
    let nextAutoModNumber = 1;
    orderedModules.forEach(({ moduleName, modItems, effectiveModRank }) => {
      const modNum = Number.isFinite(effectiveModRank)
        ? effectiveModRank
        : parseModuleNumber(moduleName, nextAutoModNumber);
      nextAutoModNumber = Math.max(nextAutoModNumber + 1, modNum + 1);
      const subBuckets = new Map();
      for (const item of modItems) {
        const subKey = item.rawSubsection || "";
        const list = subBuckets.get(subKey) ?? [];
        list.push(item);
        subBuckets.set(subKey, list);
      }

      const modSubIndex = subsectionIndex.get(moduleName);
      const orderedSubs = Array.from(subBuckets.entries())
        .map(([subKey, subItems]) => {
          const configRank = subKey
            ? modSubIndex?.get(subKey) ?? Infinity
            : Infinity;
          const explicitRanks = subItems
            .map((i) => i.subsectionOrder)
            .filter((v) => typeof v === "number" && Number.isFinite(v) && v > 0);
          const explicitSubRank =
            explicitRanks.length > 0 ? Math.min(...explicitRanks) : Infinity;
          const minOrder = subItems[0]?.order ?? Infinity;
          return { subKey, subItems, configRank, explicitSubRank, minOrder };
        })
        .sort(
          (a, b) =>
            compareRank(a.configRank, b.configRank) ||
            compareRank(a.explicitSubRank, b.explicitSubRank) ||
            compareRank(a.minOrder, b.minOrder) ||
            a.subKey.localeCompare(b.subKey)
        );

      let nextAutoSubNumber = 1;
      for (const { subKey, subItems, explicitSubRank } of orderedSubs) {
        let subsectionLabel;
        if (subKey) {
          const subNumber = Number.isFinite(explicitSubRank)
            ? Math.floor(explicitSubRank)
            : nextAutoSubNumber;
          nextAutoSubNumber = Math.max(nextAutoSubNumber + 1, subNumber + 1);
          subsectionLabel = formatSubsectionLabel(subKey, modNum, subNumber);
        }

        for (const item of subItems) {
          const {
            rawSubsection: _r,
            moduleOrder: _mo,
            subsectionOrder: _so,
            ...rest
          } = item;
          items.push({
            ...rest,
            _seq: trackSequence++,
            ...(subsectionLabel ? { subsection: subsectionLabel } : {}),
          });
        }
      }
    });
  }

  tracks.sort((a, b) => a.order - b.order);
  items.sort((a, b) => a.trackOrder - b.trackOrder || a._seq - b._seq);
  for (const item of items) {
    delete item._seq;
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    tracks,
    items,
  };

  await writeFile(OUTPUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Generated public/search-index.json (${items.length} lessons across ${tracks.length} tracks)`);

  try {
    const srcStat = await stat(MERMAID_SRC);
    let needsCopy = true;
    try {
      const destStat = await stat(MERMAID_DEST);
      if (destStat.size === srcStat.size && destStat.mtimeMs >= srcStat.mtimeMs) {
        needsCopy = false;
      }
    } catch {
      needsCopy = true;
    }
    if (needsCopy) {
      await mkdir(path.dirname(MERMAID_DEST), { recursive: true });
      await copyFile(MERMAID_SRC, MERMAID_DEST);
      console.log("Synced public/vendor/mermaid.min.js");
    }
  } catch {
    // mermaid optional if not installed yet
  }
}

generateSearchIndex().catch((err) => {
  console.error("Failed to generate search index:", err);
  process.exit(1);
});
