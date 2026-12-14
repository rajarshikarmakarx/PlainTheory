import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const SESSION_COOKIE_NAME = "cse_notes_cms_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function getEnvFilePath(rootDir) {
  return process.env.CMS_ENV_PATH
    ? path.resolve(process.env.CMS_ENV_PATH)
    : path.join(rootDir, ".cms.env");
}

function parseEnvContent(content) {
  const env = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    env[key] = val;
  }
  return env;
}

export async function readCmsEnvMap(rootDir) {
  try {
    const raw = await readFile(getEnvFilePath(rootDir), "utf8");
    return parseEnvContent(raw);
  } catch (err) {
    if (err && err.code !== "ENOENT") {
      throw err;
    }
    return {};
  }
}

export async function updateCmsEnvValues(rootDir, updates) {
  const current = await readCmsEnvMap(rootDir);
  const next = { ...current };
  for (const [k, v] of Object.entries(updates)) {
    if (v === undefined || v === null || v === "") {
      delete next[k];
    } else {
      next[k] = String(v).replace(/\r?\n/g, "").trim();
    }
  }
  const lines = [
    "# Local PlainTheory CMS credentials & optional Cloudflare R2 settings (do not commit)",
    ...Object.entries(next).map(([k, v]) => `${k}=${v}`),
    "",
  ];
  await writeFile(getEnvFilePath(rootDir), lines.join("\n"), { mode: 0o600 });
  return next;
}

export async function loadCmsConfig(rootDir) {
  const parsed = await readCmsEnvMap(rootDir);
  if (
    parsed.CMS_USERNAME &&
    parsed.CMS_PASSWORD_HASH &&
    parsed.CMS_SESSION_SECRET
  ) {
    return {
      configured: true,
      username: parsed.CMS_USERNAME,
      passwordHash: parsed.CMS_PASSWORD_HASH,
      sessionSecret: parsed.CMS_SESSION_SECRET,
    };
  }
  return { configured: false };
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  const derived = scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hexKey, "hex");
  if (derived.length !== storedBuf.length) return false;
  return timingSafeEqual(derived, storedBuf);
}

export async function saveCmsConfig(rootDir, { username, password }) {
  const sessionSecret = randomBytes(32).toString("hex");
  const passwordHash = hashPassword(password);
  await updateCmsEnvValues(rootDir, {
    CMS_USERNAME: username,
    CMS_PASSWORD_HASH: passwordHash,
    CMS_SESSION_SECRET: sessionSecret,
  });
  return {
    configured: true,
    username,
    passwordHash,
    sessionSecret,
  };
}

export function createSessionToken(username, sessionSecret) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString("base64url");
  const sig = createHmac("sha256", sessionSecret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token, sessionSecret) {
  if (!token || !sessionSecret) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx === -1) return null;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return null;

  const expectedSig = createHmac("sha256", sessionSecret)
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.sub !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return { username: parsed.sub };
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}
