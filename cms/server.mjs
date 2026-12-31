import { execFile } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  createSessionToken,
  getEnvFilePath,
  loadCmsConfig,
  parseCookies,
  saveCmsConfig,
  SESSION_COOKIE_NAME,
  updateCmsEnvValues,
  verifyPassword,
  verifySessionToken,
} from "./lib/auth.mjs";
import {
  parseFrontmatterFile,
  serializeFrontmatterFile,
} from "./lib/frontmatter.mjs";
import {
  DEFAULT_CACHE_CONTROL,
  DEFAULT_R2_BUCKET,
  headR2Bucket,
  isR2DevPublicUrl,
  loadR2Config,
  maskSecret,
  uploadBufferToR2,
} from "./lib/r2.mjs";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const CONTENT_DIR = path.join(ROOT_DIR, "content");
const CMS_PUBLIC_DIR = path.join(__dirname, "public");
const SITE_PUBLIC_DIR = path.join(ROOT_DIR, "public");
const SITE_FONTS_DIR = path.join(ROOT_DIR, "src", "app", "fonts");
const KATEX_DIST_DIR = path.join(ROOT_DIR, "node_modules", "katex", "dist");
const MERMAID_DIST_DIR = path.join(ROOT_DIR, "node_modules", "mermaid", "dist");

const HOST = "127.0.0.1";
const PORT = Number(process.env.CMS_PORT || 4000);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

const ALLOWED_IMAGE_MIMES = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

let shikiCodeToHtmlPromise = null;
const highlightCache = new Map();

async function getShikiCodeToHtml() {
  if (!shikiCodeToHtmlPromise) {
    shikiCodeToHtmlPromise = import("shiki")
      .then((mod) => mod.codeToHtml)
      .catch(() => null);
  }
  return shikiCodeToHtmlPromise;
}

function escapeHtmlBasic(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function highlightCodeBlock(lang, code) {
  const safeLang =
    String(lang || "plaintext")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "") || "plaintext";
  const cacheKey = `${safeLang}\0${code}`;
  if (highlightCache.has(cacheKey)) {
    return highlightCache.get(cacheKey);
  }

  const codeToHtml = await getShikiCodeToHtml();
  let innerHtml = escapeHtmlBasic(code);

  if (codeToHtml) {
    try {
      let rendered;
      try {
        rendered = await codeToHtml(code, {
          lang: safeLang,
          themes: { light: "github-light", dark: "github-dark" },
          defaultColor: false,
        });
      } catch {
        rendered = await codeToHtml(code, {
          lang: "plaintext",
          themes: { light: "github-light", dark: "github-dark" },
          defaultColor: false,
        });
      }
      const match = rendered.match(/<code[^>]*>([\s\S]*?)<\/code>/);
      if (match) {
        innerHtml = match[1];
      }
    } catch {
      innerHtml = escapeHtmlBasic(code);
    }
  }

  if (highlightCache.size >= 250) {
    const firstKey = highlightCache.keys().next().value;
    highlightCache.delete(firstKey);
  }
  highlightCache.set(cacheKey, innerHtml);
  return innerHtml;
}

async function optimizeRasterImage(buffer, ext) {
  if (ext === ".svg" || ext === ".gif") {
    return { buffer, ext, optimized: false };
  }

  const tmpDir = await mkdtemp(path.join(os.tmpdir(), "cms-img-"));
  const inputPath = path.join(tmpDir, `input${ext}`);
  const outputPath = path.join(tmpDir, "output.webp");

  try {
    await writeFile(inputPath, buffer);
    await execFileAsync("magick", [
      inputPath,
      "-auto-orient",
      "-resize",
      "1600x1600>",
      "-strip",
      "-quality",
      "84",
      outputPath,
    ]);
    const webpBuffer = await readFile(outputPath);
    if (
      webpBuffer.length > 0 &&
      (ext !== ".webp" || webpBuffer.length < buffer.length)
    ) {
      return { buffer: webpBuffer, ext: ".webp", optimized: true };
    }
  } catch {
    // Fall back to original buffer if ImageMagick isn't installed or fails
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }

  return { buffer, ext, optimized: false };
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(body);
}

function makeCookieHeader(token, maxAgeSeconds) {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

async function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error("Invalid JSON body"), { statusCode: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function deriveLessonSlug(fileName) {
  return fileName.replace(/\.(md|mdx)$/i, "").replace(/^\d+-/, "");
}

function resolveInside(baseDir, ...segments) {
  const resolved = path.resolve(baseDir, ...segments);
  if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
    return null;
  }
  return resolved;
}

async function listTracks() {
  await mkdir(CONTENT_DIR, { recursive: true });
  const entries = await readdir(CONTENT_DIR, { withFileTypes: true });
  const tracks = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || !SLUG_RE.test(entry.name)) continue;
    const trackDir = path.join(CONTENT_DIR, entry.name);
    const metaPath = path.join(trackDir, "_track.json");
    try {
      const raw = await readFile(metaPath, "utf8");
      const meta = JSON.parse(raw);
      const files = await readdir(trackDir, { withFileTypes: true });
      const lessonCount = files.filter(
        (f) => f.isFile() && /\.(md|mdx)$/i.test(f.name)
      ).length;

      tracks.push({
        slug: String(meta.slug || entry.name),
        title: String(meta.title || entry.name),
        order: Number(meta.order || 999),
        level: String(meta.level || "Core"),
        summary: String(meta.summary || ""),
        icon: String(meta.icon || "book"),
        image: meta.image ? String(meta.image) : undefined,
        ...(Array.isArray(meta.modules) ? { modules: meta.modules } : {}),
        lessonCount,
      });
    } catch {
      // ignore folders without valid _track.json
    }
  }

  tracks.sort((a, b) => a.order - b.order);
  return tracks;
}

async function findLessonFile(trackSlug, lessonSlug) {
  const trackDir = resolveInside(CONTENT_DIR, trackSlug);
  if (!trackDir) return null;

  try {
    const entries = await readdir(trackDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const match = entry.name.match(/^(.+)\.(md|mdx)$/i);
      if (!match) continue;
      if (deriveLessonSlug(entry.name) === lessonSlug) {
        return {
          filePath: path.join(trackDir, entry.name),
          filename: entry.name,
          ext: match[2].toLowerCase(),
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function listLessons(trackFilter = "") {
  const tracks = await listTracks();
  const trackMap = new Map(tracks.map((t) => [t.slug, t]));
  const targetTracks =
    trackFilter && SLUG_RE.test(trackFilter)
      ? tracks.filter((t) => t.slug === trackFilter)
      : tracks;

  const posts = [];
  for (const track of targetTracks) {
    const trackDir = path.join(CONTENT_DIR, track.slug);
    const entries = await readdir(trackDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const match = entry.name.match(/^(.+)\.(md|mdx)$/i);
      if (!match) continue;
      const ext = match[2].toLowerCase();
      const slug = deriveLessonSlug(entry.name);
      const raw = await readFile(path.join(trackDir, entry.name), "utf8");
      const { data } = parseFrontmatterFile(raw);

      posts.push({
        track: track.slug,
        trackTitle: track.title,
        trackOrder: track.order,
        slug,
        ext,
        filename: entry.name,
        title: String(data.title || slug),
        module: String(data.module || "General"),
        moduleOrder:
          typeof data.moduleOrder === "number" && data.moduleOrder > 0
            ? data.moduleOrder
            : undefined,
        subsection: data.subsection ? String(data.subsection).trim() : "",
        subsectionOrder:
          typeof data.subsectionOrder === "number" && data.subsectionOrder > 0
            ? data.subsectionOrder
            : undefined,
        order: Number(data.order ?? 999),
        level: String(data.level || track.level || "Core"),
        publishedAt: String(data.publishedAt || ""),
        updatedAt: data.updatedAt ? String(data.updatedAt) : undefined,
        summary: String(data.summary || ""),
        image: data.image ? String(data.image) : undefined,
        draft: Boolean(data.draft),
      });
    }
  }

  posts.sort((a, b) => {
    const trackA = trackMap.get(a.track)?.order ?? 999;
    const trackB = trackMap.get(b.track)?.order ?? 999;
    return trackA - trackB || a.order - b.order || a.title.localeCompare(b.title);
  });

  return posts;
}

async function getAuthenticatedUser(req, config) {
  if (!config.configured) return null;
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  return verifySessionToken(token, config.sessionSecret);
}

async function serveStaticFile(res, baseDir, relPath) {
  const cleanRel = relPath.replace(/^\/+/, "");
  const resolved = resolveInside(baseDir, cleanRel);
  if (!resolved) {
    sendJson(res, 403, { error: "Forbidden" });
    return true;
  }

  try {
    const info = await stat(resolved);
    if (!info.isFile()) return false;
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const data = await readFile(resolved);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    });
    res.end(data);
    return true;
  } catch {
    return false;
  }
}

async function handleApi(req, res, url) {
  const pathname = url.pathname;
  let config = await loadCmsConfig(ROOT_DIR);

  if (pathname === "/api/auth/status" && req.method === "GET") {
    const user = await getAuthenticatedUser(req, config);
    sendJson(res, 200, {
      configured: config.configured,
      authenticated: Boolean(user),
      username: user?.username ?? null,
    });
    return;
  }

  if (pathname === "/api/auth/setup" && req.method === "POST") {
    if (config.configured) {
      sendJson(res, 409, { error: "CMS credentials are already configured." });
      return;
    }
    const body = await readJsonBody(req);
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    if (username.length < 2 || password.length < 6) {
      sendJson(res, 400, {
        error: "Username must be at least 2 characters and password at least 6 characters.",
      });
      return;
    }
    config = await saveCmsConfig(ROOT_DIR, { username, password });
    const token = createSessionToken(username, config.sessionSecret);
    sendJson(
      res,
      201,
      { configured: true, authenticated: true, username },
      { "Set-Cookie": makeCookieHeader(token, 7 * 24 * 60 * 60) }
    );
    return;
  }

  if (pathname === "/api/auth/login" && req.method === "POST") {
    if (!config.configured) {
      sendJson(res, 400, { error: "CMS is not configured yet." });
      return;
    }
    const body = await readJsonBody(req);
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    if (
      username !== config.username ||
      !verifyPassword(password, config.passwordHash)
    ) {
      sendJson(res, 401, { error: "Invalid username or password." });
      return;
    }
    const token = createSessionToken(username, config.sessionSecret);
    sendJson(
      res,
      200,
      { configured: true, authenticated: true, username },
      { "Set-Cookie": makeCookieHeader(token, 7 * 24 * 60 * 60) }
    );
    return;
  }

  if (pathname === "/api/auth/logout" && req.method === "POST") {
    sendJson(
      res,
      200,
      { authenticated: false },
      { "Set-Cookie": makeCookieHeader("", 0) }
    );
    return;
  }

  const user = await getAuthenticatedUser(req, config);
  if (!user) {
    sendJson(res, 401, { error: "Unauthorized" });
    return;
  }

  if (pathname === "/api/tracks" && req.method === "GET") {
    const tracks = await listTracks();
    sendJson(res, 200, { tracks });
    return;
  }

  if (pathname === "/api/tracks" && req.method === "POST") {
    const body = await readJsonBody(req);
    const title = String(body.title || "").trim();
    const slug = String(body.slug || "").trim().toLowerCase();
    const order = Number(body.order || 1);
    const level = String(body.level || "Core").trim() || "Core";
    const summary = String(body.summary || "").trim();
    const icon = String(body.icon || "book").trim() || "book";
    const image = String(body.image || "").trim();

    if (!title || !summary) {
      sendJson(res, 400, { error: "Track title and summary are required." });
      return;
    }
    if (!SLUG_RE.test(slug)) {
      sendJson(res, 400, {
        error: "Track slug must be lowercase letters, numbers, and hyphens only.",
      });
      return;
    }

    const trackDir = resolveInside(CONTENT_DIR, slug);
    if (!trackDir) {
      sendJson(res, 400, { error: "Invalid track path." });
      return;
    }

    const metaPath = path.join(trackDir, "_track.json");
    try {
      await stat(metaPath);
      sendJson(res, 409, { error: `Track "${slug}" already exists.` });
      return;
    } catch {
      // does not exist yet
    }

    await mkdir(trackDir, { recursive: true });
    const trackData = {
      title,
      slug,
      order: Number.isFinite(order) && order > 0 ? Math.floor(order) : 1,
      level,
      summary,
      icon,
      ...(image ? { image } : {}),
    };
    await writeFile(metaPath, JSON.stringify(trackData, null, 2) + "\n", "utf8");
    sendJson(res, 201, { created: true, track: { ...trackData, lessonCount: 0 } });
    return;
  }

  if (pathname.startsWith("/api/tracks/") && req.method === "PUT") {
    const rest = pathname.slice("/api/tracks/".length);
    const parts = rest.split("/").filter(Boolean);
    const rawSlug = decodeURIComponent(parts[0] || "").trim().toLowerCase();
    const isModulesSubroute = parts.length === 2 && parts[1] === "modules";

    if ((parts.length !== 1 && !isModulesSubroute) || !SLUG_RE.test(rawSlug)) {
      sendJson(res, 400, {
        error: "Track slug must be lowercase letters, numbers, and hyphens only.",
      });
      return;
    }

    const trackDir = resolveInside(CONTENT_DIR, rawSlug);
    if (!trackDir) {
      sendJson(res, 400, { error: "Invalid track path." });
      return;
    }

    const metaPath = path.join(trackDir, "_track.json");
    let existingMeta;
    try {
      const rawExisting = await readFile(metaPath, "utf8");
      existingMeta = JSON.parse(rawExisting);
    } catch {
      sendJson(res, 404, { error: `Track "${rawSlug}" not found.` });
      return;
    }

    const body = await readJsonBody(req);

    if (isModulesSubroute) {
      const incoming = Array.isArray(body.modules) ? body.modules : [];
      const normalizedModules = [];
      const moduleNumberByName = new Map();
      for (const entry of incoming) {
        const name = String(
          typeof entry === "string" ? entry : entry?.name || ""
        ).trim();
        if (!name) continue;
        const rawNum = Number(typeof entry === "object" && entry ? entry.number : undefined);
        const modNum =
          Number.isFinite(rawNum) && rawNum > 0 ? Math.floor(rawNum) : undefined;
        if (modNum !== undefined) {
          moduleNumberByName.set(name, modNum);
        }
        const subs = Array.isArray(entry?.subsections)
          ? entry.subsections.map((s) => String(s || "").trim()).filter(Boolean)
          : [];
        if (modNum !== undefined || subs.length > 0) {
          normalizedModules.push({
            name,
            ...(modNum !== undefined ? { number: modNum } : {}),
            ...(subs.length > 0 ? { subsections: subs } : {}),
          });
        } else {
          normalizedModules.push(name);
        }
      }

      const trackData = {
        ...existingMeta,
        ...(normalizedModules.length > 0 ? { modules: normalizedModules } : {}),
      };
      if (normalizedModules.length === 0) {
        delete trackData.modules;
      }

      await writeFile(metaPath, JSON.stringify(trackData, null, 2) + "\n", "utf8");

      // Keep lesson-level moduleOrder consistent with saved module order/numbers
      const trackFiles = await readdir(trackDir, { withFileTypes: true });
      for (const entry of trackFiles) {
        if (!entry.isFile() || !/\.(md|mdx)$/i.test(entry.name)) continue;
        const filePath = path.join(trackDir, entry.name);
        const raw = await readFile(filePath, "utf8");
        const { data, content } = parseFrontmatterFile(raw);
        const modName = String(data.module || "").trim();
        if (!modName) continue;
        const targetNum = moduleNumberByName.get(modName);
        const currentNum =
          typeof data.moduleOrder === "number" && data.moduleOrder > 0
            ? data.moduleOrder
            : undefined;
        if (currentNum !== undefined && currentNum !== targetNum) {
          const nextData = { ...data };
          if (targetNum !== undefined) {
            nextData.moduleOrder = targetNum;
          } else {
            delete nextData.moduleOrder;
          }
          await writeFile(filePath, serializeFrontmatterFile(nextData, content), "utf8");
        }
      }

      sendJson(res, 200, { updated: true, modules: normalizedModules });
      return;
    }

    const title = String(body.title || "").trim();
    const order = Number(body.order || 1);
    const level = String(body.level || "Core").trim() || "Core";
    const summary = String(body.summary || "").trim();
    const icon = String(body.icon || "book").trim() || "book";
    const image = String(body.image || "").trim();

    if (!title || !summary) {
      sendJson(res, 400, { error: "Track title and summary are required." });
      return;
    }

    const files = await readdir(trackDir, { withFileTypes: true });
    const lessonCount = files.filter(
      (f) => f.isFile() && /\.(md|mdx)$/i.test(f.name)
    ).length;

    const trackData = {
      title,
      slug: rawSlug,
      order: Number.isFinite(order) && order > 0 ? Math.floor(order) : 1,
      level,
      summary,
      icon,
      ...(image ? { image } : {}),
      ...(Array.isArray(existingMeta.modules) && existingMeta.modules.length > 0
        ? { modules: existingMeta.modules }
        : {}),
    };
    await writeFile(metaPath, JSON.stringify(trackData, null, 2) + "\n", "utf8");
    sendJson(res, 200, { updated: true, track: { ...trackData, lessonCount } });
    return;
  }

  if (pathname === "/api/posts" && req.method === "GET") {
    const trackFilter = String(url.searchParams.get("track") || "").trim();
    const posts = await listLessons(trackFilter);
    sendJson(res, 200, { posts });
    return;
  }

  if (pathname.startsWith("/api/posts/")) {
    const rest = pathname.slice("/api/posts/".length);
    const parts = rest.split("/").filter(Boolean);
    if (parts.length !== 2) {
      sendJson(res, 400, {
        error: "Expected /api/posts/:track/:slug",
      });
      return;
    }

    const rawTrack = decodeURIComponent(parts[0]);
    const rawSlug = decodeURIComponent(parts[1]);

    if (!SLUG_RE.test(rawTrack) || !SLUG_RE.test(rawSlug)) {
      sendJson(res, 400, {
        error: "Invalid track or slug. Use lowercase letters, numbers, and hyphens only.",
      });
      return;
    }

    if (req.method === "GET") {
      const found = await findLessonFile(rawTrack, rawSlug);
      if (!found) {
        sendJson(res, 404, { error: "Lesson not found" });
        return;
      }
      const raw = await readFile(found.filePath, "utf8");
      const { data, content } = parseFrontmatterFile(raw);
      sendJson(res, 200, {
        post: {
          track: rawTrack,
          slug: rawSlug,
          ext: found.ext,
          filename: found.filename,
          title: String(data.title || ""),
          module: String(data.module || ""),
          moduleOrder:
            typeof data.moduleOrder === "number" && data.moduleOrder > 0
              ? data.moduleOrder
              : "",
          subsection: data.subsection ? String(data.subsection).trim() : "",
          subsectionOrder:
            typeof data.subsectionOrder === "number" && data.subsectionOrder > 0
              ? data.subsectionOrder
              : "",
          order: Number(data.order ?? 1),
          level: String(data.level || "Core"),
          publishedAt: String(data.publishedAt || ""),
          updatedAt: data.updatedAt ? String(data.updatedAt) : "",
          summary: String(data.summary || ""),
          image: data.image ? String(data.image) : "",
          draft: Boolean(data.draft),
          content,
        },
      });
      return;
    }

    if (req.method === "PUT") {
      const trackDir = resolveInside(CONTENT_DIR, rawTrack);
      if (!trackDir) {
        sendJson(res, 400, { error: "Invalid track directory" });
        return;
      }
      try {
        await stat(path.join(trackDir, "_track.json"));
      } catch {
        sendJson(res, 404, { error: `Track "${rawTrack}" does not exist.` });
        return;
      }

      const body = await readJsonBody(req, 2 * 1024 * 1024);
      const ext = body.ext === "mdx" ? "mdx" : "md";
      const title = String(body.title || "").trim();
      const moduleName = String(body.module || "").trim();
      const rawModuleOrder = Number(body.moduleOrder);
      const moduleOrder =
        body.moduleOrder !== "" &&
        body.moduleOrder !== undefined &&
        body.moduleOrder !== null &&
        Number.isFinite(rawModuleOrder) &&
        rawModuleOrder > 0
          ? Math.floor(rawModuleOrder)
          : undefined;
      const subsection = String(body.subsection || "").trim();
      const rawSubOrder = Number(body.subsectionOrder);
      const subsectionOrder =
        subsection &&
        body.subsectionOrder !== "" &&
        body.subsectionOrder !== undefined &&
        body.subsectionOrder !== null &&
        Number.isFinite(rawSubOrder) &&
        rawSubOrder > 0
          ? Math.floor(rawSubOrder)
          : undefined;
      const orderNum = Number(body.order ?? 1);
      const level = String(body.level || "").trim();
      const summary = String(body.summary || "").trim();
      const publishedAt = String(body.publishedAt || "").trim();
      const updatedAt = String(body.updatedAt || "").trim() || publishedAt;
      const image = String(body.image || "").trim();
      const draft = Boolean(body.draft);
      const content = String(body.content ?? "");
      const previousTrack = body.previousTrack
        ? String(body.previousTrack).trim()
        : rawTrack;
      const previousSlug = body.previousSlug
        ? String(body.previousSlug).trim()
        : "";

      if (!title || !moduleName || !summary || !publishedAt) {
        sendJson(res, 400, {
          error: "Title, module, summary, and publishedAt are required.",
        });
        return;
      }

      let targetFilename = `${rawSlug}.${ext}`;
      const existingSameTarget = await findLessonFile(rawTrack, rawSlug);

      if (
        previousSlug &&
        SLUG_RE.test(previousTrack) &&
        SLUG_RE.test(previousSlug) &&
        (previousTrack !== rawTrack || previousSlug !== rawSlug)
      ) {
        const oldFile = await findLessonFile(previousTrack, previousSlug);
        if (oldFile) {
          await rm(oldFile.filePath, { force: true });
        }
      } else if (existingSameTarget) {
        if (existingSameTarget.ext === ext) {
          targetFilename = existingSameTarget.filename;
        } else {
          await rm(existingSameTarget.filePath, { force: true });
        }
      }

      const frontmatterData = {
        title,
        module: moduleName,
        ...(moduleOrder ? { moduleOrder } : {}),
        ...(subsection ? { subsection } : {}),
        ...(subsectionOrder ? { subsectionOrder } : {}),
        order: Number.isFinite(orderNum) && orderNum > 0 ? Math.floor(orderNum) : 1,
        ...(level ? { level } : {}),
        publishedAt,
        updatedAt,
        summary,
        ...(image ? { image } : {}),
        ...(draft ? { draft: true } : {}),
      };

      const fileContent = serializeFrontmatterFile(frontmatterData, content);
      const targetPath = resolveInside(trackDir, targetFilename);
      if (!targetPath) {
        sendJson(res, 400, { error: "Invalid target file path" });
        return;
      }
      await writeFile(targetPath, fileContent, "utf8");

      if (moduleOrder) {
        const trackFiles = await readdir(trackDir, { withFileTypes: true });
        for (const entry of trackFiles) {
          if (!entry.isFile() || !/\.(md|mdx)$/i.test(entry.name)) continue;
          if (entry.name === targetFilename) continue;
          const siblingPath = path.join(trackDir, entry.name);
          const rawSibling = await readFile(siblingPath, "utf8");
          const parsedSibling = parseFrontmatterFile(rawSibling);
          const sibMod = String(parsedSibling.data.module || "").trim();
          const sibModOrder = parsedSibling.data.moduleOrder;
          if (
            sibMod === moduleName &&
            typeof sibModOrder === "number" &&
            sibModOrder > 0 &&
            sibModOrder !== moduleOrder
          ) {
            const nextSibData = { ...parsedSibling.data, moduleOrder };
            await writeFile(
              siblingPath,
              serializeFrontmatterFile(nextSibData, parsedSibling.content),
              "utf8"
            );
          }
        }
      }

      sendJson(res, 200, {
        saved: true,
        track: rawTrack,
        slug: rawSlug,
        ext,
        filename: targetFilename,
        path: `content/${rawTrack}/${targetFilename}`,
      });
      return;
    }

    if (req.method === "DELETE") {
      const found = await findLessonFile(rawTrack, rawSlug);
      if (!found) {
        sendJson(res, 404, { error: "Lesson not found" });
        return;
      }
      await rm(found.filePath, { force: true });
      sendJson(res, 200, { deleted: true, track: rawTrack, slug: rawSlug });
      return;
    }
  }

  if (pathname === "/api/highlight" && req.method === "POST") {
    const body = await readJsonBody(req, 1024 * 1024);
    const blocks = Array.isArray(body.blocks) ? body.blocks.slice(0, 50) : [];
    const results = await Promise.all(
      blocks.map((block) =>
        highlightCodeBlock(block?.lang, String(block?.code ?? ""))
      )
    );
    sendJson(res, 200, { results });
    return;
  }

  if (pathname === "/api/media/config" && req.method === "GET") {
    const r2 = await loadR2Config(ROOT_DIR);
    sendJson(res, 200, {
      storage: r2.enabled ? "r2" : "local",
      r2: {
        enabled: r2.enabled,
        accountId: r2.accountId,
        bucket: r2.bucket || DEFAULT_R2_BUCKET,
        publicUrl: r2.publicUrl,
        prefix: r2.prefix,
        cacheControl: r2.cacheControl || DEFAULT_CACHE_CONTROL,
        isR2DevUrl: r2.isR2DevUrl,
        accessKeyIdMasked: maskSecret(r2.accessKeyId),
        hasSecretKey: Boolean(r2.secretAccessKey),
      },
    });
    return;
  }

  if (pathname === "/api/media/config" && req.method === "PUT") {
    const body = await readJsonBody(req);
    const mode = body.storage === "local" ? "local" : "r2";
    if (mode === "local") {
      await updateCmsEnvValues(ROOT_DIR, {
        R2_ACCOUNT_ID: "",
        R2_BUCKET: "",
        R2_ACCESS_KEY_ID: "",
        R2_SECRET_ACCESS_KEY: "",
        R2_PUBLIC_URL: "",
        R2_PREFIX: "",
        R2_CACHE_CONTROL: "",
      });
      sendJson(res, 200, { saved: true, storage: "local" });
      return;
    }

    const current = await loadR2Config(ROOT_DIR);
    const accountId = String(body.accountId ?? current.accountId ?? "").trim();
    const bucket = String(body.bucket ?? current.bucket ?? DEFAULT_R2_BUCKET).trim() || DEFAULT_R2_BUCKET;
    const publicUrl = String(body.publicUrl ?? current.publicUrl ?? "").trim().replace(/\/+$/, "");
    const prefix = String(body.prefix ?? current.prefix ?? "").trim().replace(/^\/+|\/+$/g, "");
    const cacheControl =
      String(body.cacheControl ?? current.cacheControl ?? DEFAULT_CACHE_CONTROL).trim() ||
      DEFAULT_CACHE_CONTROL;
    const accessKeyId = String(body.accessKeyId || current.accessKeyId || "").trim();
    const secretAccessKey = String(body.secretAccessKey || current.secretAccessKey || "").trim();

    if (!accountId || !bucket || !publicUrl || !accessKeyId || !secretAccessKey) {
      sendJson(res, 400, {
        error: "Account ID, Bucket, Public URL, Access Key ID, and Secret Access Key are required for R2.",
      });
      return;
    }

    await updateCmsEnvValues(ROOT_DIR, {
      R2_ACCOUNT_ID: accountId,
      R2_BUCKET: bucket,
      R2_PUBLIC_URL: publicUrl,
      R2_PREFIX: prefix,
      R2_CACHE_CONTROL: cacheControl,
      R2_ACCESS_KEY_ID: accessKeyId,
      R2_SECRET_ACCESS_KEY: secretAccessKey,
    });
    sendJson(res, 200, {
      saved: true,
      storage: "r2",
      bucket,
      isR2DevUrl: isR2DevPublicUrl(publicUrl),
    });
    return;
  }

  if (pathname === "/api/media/test" && req.method === "POST") {
    const r2Config = await loadR2Config(ROOT_DIR);
    if (!r2Config.enabled) {
      sendJson(res, 400, { error: "Save R2 credentials before testing the connection." });
      return;
    }
    const result = await headR2Bucket(r2Config);
    sendJson(res, 200, {
      ...result,
      cacheControl: r2Config.cacheControl,
      isR2DevUrl: r2Config.isR2DevUrl,
    });
    return;
  }

  if (pathname === "/api/media" && req.method === "POST") {
    const body = await readJsonBody(req, 8 * 1024 * 1024);
    const dataUrl = String(body.dataUrl || "");
    const rawName = String(body.filename || "image");
    const rawTrack = String(body.track || "general");
    const rawSlug = String(body.slug || "general");
    const trackFolder = SLUG_RE.test(rawTrack) ? rawTrack : "general";
    const slugFolder = SLUG_RE.test(rawSlug) ? rawSlug : "general";

    const match = dataUrl.match(
      /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i
    );
    if (!match) {
      sendJson(res, 400, { error: "Invalid image data URL." });
      return;
    }

    const mime = match[1].toLowerCase();
    const ext = ALLOWED_IMAGE_MIMES[mime];
    if (!ext) {
      sendJson(res, 400, {
        error: "Unsupported image format. Use PNG, JPG, WebP, GIF, or SVG.",
      });
      return;
    }

    const rawBuffer = Buffer.from(match[2], "base64");
    if (rawBuffer.length > 5 * 1024 * 1024) {
      sendJson(res, 400, { error: "Image exceeds 5 MB limit." });
      return;
    }

    const optimizedResult = await optimizeRasterImage(rawBuffer, ext);
    const baseName =
      path
        .basename(rawName, path.extname(rawName))
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "image";
    const fileName = `${Date.now()}-${baseName}${optimizedResult.ext}`;
    const outputMime = MIME_TYPES[optimizedResult.ext] || mime;
    const r2Config = await loadR2Config(ROOT_DIR);

    if (r2Config.enabled) {
      const objectKey = [
        r2Config.prefix,
        trackFolder,
        slugFolder,
        fileName,
      ]
        .filter(Boolean)
        .join("/");
      const uploaded = await uploadBufferToR2(r2Config, {
        buffer: optimizedResult.buffer,
        objectKey,
        contentType: outputMime,
      });
      sendJson(res, 201, {
        url: uploaded.url,
        key: uploaded.key,
        filename: fileName,
        bytes: uploaded.bytes,
        storage: "r2",
        optimized: optimizedResult.optimized || ext === ".webp",
      });
      return;
    }

    const targetDir = resolveInside(
      SITE_PUBLIC_DIR,
      "media",
      trackFolder,
      slugFolder
    );
    if (!targetDir) {
      sendJson(res, 400, { error: "Invalid media folder path." });
      return;
    }
    await mkdir(targetDir, { recursive: true });
    await writeFile(path.join(targetDir, fileName), optimizedResult.buffer);

    sendJson(res, 201, {
      url: `/media/${trackFolder}/${slugFolder}/${fileName}`,
      filename: fileName,
      bytes: optimizedResult.buffer.length,
      storage: "local",
      optimized: optimizedResult.optimized || ext === ".webp",
    });
    return;
  }

  if (pathname === "/api/git/status" && req.method === "GET") {
    try {
      const { stdout } = await execFileAsync(
        "git",
        ["status", "--short", "content", "public/media", "public/embeds", "public/_headers"],
        { cwd: ROOT_DIR }
      );
      const files = stdout
        .split(/\r?\n/)
        .map((l) => l.trimEnd())
        .filter(Boolean);
      sendJson(res, 200, { files });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : "Failed to inspect git status",
      });
    }
    return;
  }

  if (pathname === "/api/git/publish" && req.method === "POST") {
    const body = await readJsonBody(req);
    const message = String(body.message || "").trim() || "Update knowledge base notes";
    const push = Boolean(body.push);

    try {
      await execFileAsync("git", ["add", "--", "content"], { cwd: ROOT_DIR });
      const paths = ["content"];
      try {
        await stat(path.join(SITE_PUBLIC_DIR, "media"));
        await execFileAsync("git", ["add", "--", "public/media"], {
          cwd: ROOT_DIR,
        });
        paths.push("public/media");
      } catch {
        // no public/media directory yet
      }
      try {
        await stat(path.join(SITE_PUBLIC_DIR, "embeds"));
        await execFileAsync("git", ["add", "--", "public/embeds"], {
          cwd: ROOT_DIR,
        });
        paths.push("public/embeds");
      } catch {
        // no public/embeds directory yet
      }
      try {
        await stat(path.join(SITE_PUBLIC_DIR, "_headers"));
        await execFileAsync("git", ["add", "--", "public/_headers"], {
          cwd: ROOT_DIR,
        });
        paths.push("public/_headers");
      } catch {
        // no public/_headers yet
      }

      const { stdout: statusOut } = await execFileAsync(
        "git",
        ["status", "--porcelain", "--", ...paths],
        { cwd: ROOT_DIR }
      );

      if (!statusOut.trim()) {
        sendJson(res, 200, {
          committed: false,
          pushed: false,
          message: "No new changes in content/ or public/media/ to commit.",
        });
        return;
      }

      const commitRes = await execFileAsync(
        "git",
        ["commit", "-m", message, "--", ...paths],
        { cwd: ROOT_DIR }
      );

      let pushOutput = "";
      if (push) {
        const pushRes = await execFileAsync("git", ["push"], { cwd: ROOT_DIR });
        pushOutput = `${pushRes.stdout}${pushRes.stderr}`.trim();
      }

      sendJson(res, 200, {
        committed: true,
        pushed: push,
        output: `${commitRes.stdout}\n${pushOutput}`.trim(),
      });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : "Git publish failed",
      });
    }
    return;
  }

  sendJson(res, 404, { error: "API route not found" });
}

async function handleRequest(req, res) {
  try {
    const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);

    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      const served = await serveStaticFile(res, CMS_PUBLIC_DIR, "index.html");
      if (served) return;
    }

    if (url.pathname.startsWith("/katex/")) {
      const servedKatex = await serveStaticFile(
        res,
        KATEX_DIST_DIR,
        url.pathname.slice("/katex/".length)
      );
      if (servedKatex) return;
    }

    if (url.pathname.startsWith("/mermaid/")) {
      const servedMermaid = await serveStaticFile(
        res,
        MERMAID_DIST_DIR,
        url.pathname.slice("/mermaid/".length)
      );
      if (servedMermaid) return;
    }

    if (url.pathname.startsWith("/cms-fonts/")) {
      const servedFont = await serveStaticFile(
        res,
        SITE_FONTS_DIR,
        url.pathname.slice("/cms-fonts/".length)
      );
      if (servedFont) return;
    }

    const servedCmsAsset = await serveStaticFile(
      res,
      CMS_PUBLIC_DIR,
      url.pathname
    );
    if (servedCmsAsset) return;

    const servedSiteAsset = await serveStaticFile(
      res,
      SITE_PUBLIC_DIR,
      url.pathname
    );
    if (servedSiteAsset) return;

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
  } catch (err) {
    const status = err && err.statusCode ? err.statusCode : 500;
    sendJson(res, status, {
      error: err instanceof Error ? err.message : "Internal server error",
    });
  }
}

async function main() {
  if (process.argv.includes("--reset-password")) {
    await rm(getEnvFilePath(ROOT_DIR), { force: true });
    console.log(
      "Cleared .cms.env. Open http://127.0.0.1:" +
        PORT +
        " after starting `npm run cms` to set a new login."
    );
    return;
  }

  await mkdir(CONTENT_DIR, { recursive: true });
  const server = http.createServer(handleRequest);
  server.listen(PORT, HOST, () => {
    console.log(`\nPlainTheory Local CMS running at http://localhost:${PORT}`);
    console.log(`Content directory: ${CONTENT_DIR}\n`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
