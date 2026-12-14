import { createHash, createHmac } from "node:crypto";
import { readCmsEnvMap } from "./auth.mjs";

export const DEFAULT_R2_BUCKET = "plain-theory-public";
export const DEFAULT_CACHE_CONTROL = "public, max-age=31536000, immutable";

function sha256Hex(data) {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key, data) {
  return createHmac("sha256", key).update(data).digest();
}

function encodeS3Key(keyPath) {
  return keyPath
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function formatAmzDate(date = new Date()) {
  const iso = date.toISOString();
  const amzDate = iso.replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  return { amzDate, dateStamp };
}

export function isR2DevPublicUrl(url) {
  try {
    return new URL(url).hostname.endsWith(".r2.dev");
  } catch {
    return false;
  }
}

export async function loadR2Config(rootDir) {
  const fileEnv = await readCmsEnvMap(rootDir);
  const get = (key) =>
    String(process.env[key] ?? fileEnv[key] ?? "").trim();

  const accountId = get("R2_ACCOUNT_ID");
  const bucket = get("R2_BUCKET") || DEFAULT_R2_BUCKET;
  const accessKeyId = get("R2_ACCESS_KEY_ID");
  const secretAccessKey = get("R2_SECRET_ACCESS_KEY");
  const publicUrl = get("R2_PUBLIC_URL").replace(/\/+$/, "");
  const prefix = get("R2_PREFIX").replace(/^\/+|\/+$/g, "");
  const cacheControl = get("R2_CACHE_CONTROL") || DEFAULT_CACHE_CONTROL;
  const endpointOverride = get("R2_ENDPOINT_OVERRIDE").replace(/\/+$/, "");

  const enabled = Boolean(
    (accountId || endpointOverride) &&
      bucket &&
      accessKeyId &&
      secretAccessKey &&
      publicUrl
  );

  return {
    enabled,
    accountId,
    bucket,
    accessKeyId,
    secretAccessKey,
    publicUrl,
    prefix,
    cacheControl,
    endpointOverride,
    isR2DevUrl: publicUrl ? isR2DevPublicUrl(publicUrl) : false,
  };
}

export function maskSecret(value) {
  if (!value) return "";
  if (value.length <= 6) return "***";
  return `${value.slice(0, 3)}***${value.slice(-3)}`;
}

function getBaseEndpoint(r2Config) {
  return (
    r2Config.endpointOverride ||
    `https://${r2Config.accountId}.r2.cloudflarestorage.com`
  );
}

function signR2Request(
  r2Config,
  { method, endpointUrl, payloadHash, extraHeaders = {} }
) {
  const { amzDate, dateStamp } = formatAmzDate();
  const headerEntries = Object.entries({
    ...extraHeaders,
    host: endpointUrl.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  })
    .map(([k, v]) => [k.toLowerCase(), String(v).trim()])
    .sort(([a], [b]) => a.localeCompare(b));

  const canonicalHeaders =
    headerEntries.map(([k, v]) => `${k}:${v}`).join("\n") + "\n";
  const signedHeaders = headerEntries.map(([k]) => k).join(";");

  const canonicalRequest = [
    method.toUpperCase(),
    endpointUrl.pathname,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${r2Config.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, "auto");
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning)
    .update(stringToSign)
    .digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${r2Config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    ...extraHeaders,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: authorization,
  };
}

export async function headR2Bucket(r2Config) {
  const endpointUrl = new URL(
    `${getBaseEndpoint(r2Config)}/${encodeURIComponent(r2Config.bucket)}`
  );
  const headers = signR2Request(r2Config, {
    method: "HEAD",
    endpointUrl,
    payloadHash: sha256Hex(Buffer.alloc(0)),
  });

  const res = await fetch(endpointUrl.toString(), {
    method: "HEAD",
    headers,
  });

  if (!res.ok) {
    throw new Error(`R2 bucket check failed (${res.status} ${res.statusText})`);
  }

  return { ok: true, bucket: r2Config.bucket };
}

export async function uploadBufferToR2(
  r2Config,
  { buffer, objectKey, contentType }
) {
  const cleanKey = objectKey.replace(/^\/+/, "");
  const endpointUrl = new URL(
    `${getBaseEndpoint(r2Config)}/${encodeURIComponent(r2Config.bucket)}/${encodeS3Key(cleanKey)}`
  );
  const cacheControl = r2Config.cacheControl || DEFAULT_CACHE_CONTROL;

  const headers = signR2Request(r2Config, {
    method: "PUT",
    endpointUrl,
    payloadHash: sha256Hex(buffer),
    extraHeaders: {
      "Cache-Control": cacheControl,
      "Content-Type": contentType,
    },
  });

  const res = await fetch(endpointUrl.toString(), {
    method: "PUT",
    headers,
    body: buffer,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Cloudflare R2 upload failed (${res.status}): ${errText.slice(0, 240) || res.statusText}`
    );
  }

  return {
    url: `${r2Config.publicUrl}/${cleanKey}`,
    key: cleanKey,
    bytes: buffer.length,
    cacheControl,
  };
}
