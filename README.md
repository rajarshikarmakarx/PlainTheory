# First Principles CS — Online CSE Knowledge Base

A static-exportable Computer Science knowledge base (*Paul's Online Notes* style) built with **Next.js App Router (`output: "export"`)**, **Content Collections**, **KaTeX**, **Shiki / rehype-pretty-code**, and a **zero-dependency localhost CMS**.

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

Write and preview partitioned `.md` / `.mdx` lessons with live **KaTeX math**, **Shiki dual-theme code blocks**, drag-and-drop image uploads (`public/media/<track>/<slug>/`), and safe Git publishing:

```bash
npm run cms
```

On first launch at [http://127.0.0.1:4000](http://127.0.0.1:4000), create your local username and password (hashed with `scrypt` and stored in gitignored `.cms.env`, mode `0600`).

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
