# Cloudflare R2 Architecture (PlainTheory + UniTrade)

Both projects share one Cloudflare R2 account (pooling the **10 GB-month**, **1M Class A ops/month**, **10M Class B ops/month**, and **$0 egress** always-free tier) while staying isolated in two dedicated buckets:

| Project | R2 Bucket | Recommended Custom Domain | Cache-Control |
| --- | --- | --- | --- |
| **PlainTheory** (Online CS Notes) | `plain-theory-public` | `https://notes-media.<your-domain>` | `public, max-age=31536000, immutable` |
| **UniTrade** (HITK Marketplace) | `unitrade-public` | `https://unitrade-media.<your-domain>` | `public, max-age=31536000, immutable` |

## 1. Bucket & Token Setup in Cloudflare Dashboard
1. Open **Cloudflare Dashboard → R2 Object Storage → Create bucket**:
   - Create `plain-theory-public` (Location: Automatic).
   - Create `unitrade-public` (Location: Automatic).
2. **Create scoped API Tokens** (*R2 → Manage R2 API Tokens → Create API Token*):
   - Token 1: **Object Read & Write**, scoped strictly to `plain-theory-public` -> paste into PlainTheory CMS (`Media: Local` modal -> `.cms.env`).
   - Token 2: **Object Read & Write**, scoped strictly to `unitrade-public` -> use in UniTrade's backend/upload service.

## 2. Enable CDN Edge Caching (Important!)
- Cloudflare's built-in `*.r2.dev` dev URLs **bypass Cloudflare CDN edge caching** and are rate-limited.
- To enable full global edge + browser caching:
  1. Attach a **Custom Domain** under each bucket's *Settings → Public Access → Custom Domains* (e.g. `notes-media.yourdomain.com` for `plain-theory-public` and `unitrade-media.yourdomain.com` for `unitrade-public`).
  2. PlainTheory's uploader (`cms/lib/r2.mjs`) automatically writes `Cache-Control: public, max-age=31536000, immutable` on every uploaded WebP image (safe because filenames are timestamped `<timestamp>-<slug>.webp`).
  3. Cloudflare's CDN respects that origin `Cache-Control` header out of the box — meaning repeat image views are served from Cloudflare's edge cache and **do not count as R2 Class B operations** on cache hits.
  4. *(Optional)* Add a **Cloudflare Cache Rule** for `http.host eq "notes-media.yourdomain.com" or http.host eq "unitrade-media.yourdomain.com"` with **Eligible for cache** + **Edge TTL: Respect origin (or 1 year)** for maximum cache hit ratio.

## 3. CORS Policy (for Browser Previews / Direct Uploads)
If UniTrade uploads directly from the browser using presigned URLs, configure CORS on `unitrade-public` (*Settings → CORS Policy*):
```json
[
  {
    "AllowedOrigins": ["https://unitrade.pages.dev", "http://localhost:3000"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type", "Cache-Control"],
    "MaxAgeSeconds": 86400
  }
]
```
PlainTheory uploads server-side through `cms/server.mjs` (`127.0.0.1:4000`), so `plain-theory-public` only needs `GET` / `HEAD` public reads via its custom domain.
