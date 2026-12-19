# PlainTheory - Rajarshi's Online Notes

A static-exportable Computer Science knowledge base (*Paul's Online Notes* style) built with **Next.js App Router (`output: "export"`)**, **Content Collections**, **KaTeX**, **Mermaid**, **Shiki / rehype-pretty-code**, and a **zero-dependency localhost CMS**.

## Screenshots

### Desktop Home & Subject Tracks
![PlainTheory Homepage](./ui-screenshots/homepage.png)

### Article Reader (Desktop & Mobile)

| Desktop Reader | Mobile Reader |
| --- | --- |
| ![Article Reader Desktop View](./ui-screenshots/article-view.png) | <img src="./ui-screenshots/mobile-view.jpg" alt="Article Reader Mobile View" width="260" /> |

### Localhost CMS Studio (`127.0.0.1:4000`)
![PlainTheory Local CMS Studio](./ui-screenshots/cms.png)

## Architecture

```mermaid
flowchart TB
    subgraph Authoring["Local Authoring Layer (127.0.0.1:4000)"]
        CMSUI["CMS Studio UI (cms/public/index.html, app.js, markdown.js)"]
        CMSSrv["Node HTTP Server (cms/server.mjs)"]
        CMSAuth["scrypt Auth & Env (cms/lib/auth.mjs -> .cms.env)"]
        CMSFM["Frontmatter Serializer (cms/lib/frontmatter.mjs)"]
        CMSR2["R2 SigV4 Uploader (cms/lib/r2.mjs)"]
        CMSUI -->|"REST API + Shiki/KaTeX/Mermaid Preview"| CMSSrv
        CMSSrv --> CMSAuth
        CMSSrv --> CMSFM
        CMSSrv --> CMSR2
    end

    subgraph Storage["Content & Media Storage"]
        ContentFS["Partitioned Notes (content/{track}/_track.json, *.md, *.mdx)"]
        LocalMedia["Local Media (public/media/)"]
        R2Bucket["Cloudflare R2 Bucket (plain-theory-public)"]
        CMSFM -->|"Read / Write"| ContentFS
        CMSSrv -->|"WebP Optimize & Store (Local mode)"| LocalMedia
        CMSR2 -->|"PutObject + Immutable Cache Headers"| R2Bucket
    end

    subgraph Build["Build & Compilation Pipeline (npm run build)"]
        Prebuild["Prebuild Script (scripts/generate-search-index.mjs)"]
        SearchIdx["public/search-index.json + public/vendor/mermaid.min.js"]
        CC["Content Collections (content-collections.ts: remark-math, remark-mermaid, rehype-katex, rehype-pretty-code)"]
        NextSSG["Next.js 16 Static Export (next.config.mjs -> out/)"]
        ContentFS -->|"Skip draft: true"| Prebuild
        Prebuild --> SearchIdx
        ContentFS --> CC
        CC --> NextSSG
        SearchIdx --> NextSSG
        LocalMedia --> NextSSG
    end

    subgraph Delivery["Static Edge Delivery & Client Runtime"]
        CFPages["Cloudflare Pages (out/ + public/_headers)"]
        Routes["Static Routes (/, /[track], /[track]/[lesson], sitemap.xml, opengraph-image)"]
        ClientUI["Client Interactive UI (SearchCommand Cmd+K, MermaidDiagram, DocsSidebar, TableOfContents)"]
        Reader["Reader Browser"]
        CMSSrv -->|"git commit & push"| CFPages
        NextSSG --> CFPages
        CFPages --> Routes
        Routes --> ClientUI
        ClientUI --> Reader
        R2Bucket -->|"CDN Cached Media"| Reader
    end
```

## Quick Start

```bash
# Install dependencies
npm install

# Terminal 1: Run the client web app (http://localhost:3000)
npm run dev

# Terminal 2: Run the local CMS studio (http://127.0.0.1:4000)
npm run cms
```

Open [http://localhost:3000](http://localhost:3000) for the knowledge base client and [http://127.0.0.1:4000](http://127.0.0.1:4000) for the CMS studio. Changes saved in the CMS write directly to `content/` and hot-reload in the Next.js dev server.

## Static Build & Cloudflare Pages Preview

```bash
# Generates public/search-index.json and exports static site to out/
npm run build

# Preview the static export locally
npx serve out
```

For Cloudflare Pages:
- **Build command:** `npm run build`
- **Build output directory:** `out`

## Localhost CMS Studio (`127.0.0.1:4000`)

Write and preview partitioned `.md` / `.mdx` lessons with live **KaTeX math**, **Mermaid diagrams**, **Shiki dual-theme code blocks**, drag-and-drop WebP image uploads (local `public/media/<track>/<slug>/` or **Cloudflare R2** — see [R2_ARCHITECTURE.md](./R2_ARCHITECTURE.md)), and safe Git publishing:

```bash
npm run cms
```

On first launch at [http://127.0.0.1:4000](http://127.0.0.1:4000), create your local username and password (hashed with `scrypt` and stored in gitignored `.cms.env`, mode `0600`). Click **Media: Local** in the top bar anytime to configure optional **Cloudflare R2** credentials (`R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_PUBLIC_URL`, `R2_PREFIX`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`).

To reset your CMS credentials:

```bash
npm run cms:passwd
```

## Content Structure

```text
content/
├── os/
│   ├── _track.json              # { title, slug, order, level, summary, icon }
│   ├── 01-processes-threads.md
│   └── 02-virtual-memory.md
├── ml/
│   ├── _track.json
│   └── 01-foundations.md
├── dl/
│   ├── _track.json
│   └── 01-backpropagation.md
└── dsa/
    ├── _track.json
    └── 01-complexity-analysis.md
```

Set `draft: true` in lesson frontmatter to exclude a note from production builds, sitemap, and `search-index.json`.

## Verification Commands

```bash
npm run build
npm run lint
npx tsc --noEmit
```
