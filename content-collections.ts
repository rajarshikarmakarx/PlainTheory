import { defineCollection, defineConfig } from "@content-collections/core";
import { compileMDX } from "@content-collections/mdx";
import GithubSlugger from "github-slugger";
import rehypeKatex from "rehype-katex";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { z } from "zod";
import { remarkCodeMeta } from "./src/lib/remark-code-meta";
import { remarkMermaid } from "./src/lib/remark-mermaid";

export type LessonHeading = {
  id: string;
  text: string;
  level: 2 | 3;
};

function extractHeadings(markdown: string): LessonHeading[] {
  const slugger = new GithubSlugger();
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const headings: LessonHeading[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = line.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (!match) continue;

    const level = match[1].length as 2 | 3;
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
      level,
    });
  }

  return headings;
}

function computeReadingMinutes(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " formula ")
    .replace(/\$[^$]+\$/g, " math ")
    .replace(/[#>*_`[\]()-]/g, " ");
  const words = plain.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function deriveLessonSlug(fileName: string): string {
  return fileName
    .replace(/\.(md|mdx)$/i, "")
    .replace(/^\d+-/, "");
}

const trackModuleConfigSchema = z.union([
  z.string(),
  z.object({
    name: z.string(),
    number: z.number().optional(),
    subsections: z.array(z.string()).optional(),
  }),
]);

const tracks = defineCollection({
  name: "tracks",
  directory: "content",
  include: "**/_track.json",
  parser: "json",
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    order: z.number(),
    level: z.string(),
    summary: z.string(),
    icon: z.string().optional(),
    image: z.string().optional(),
    modules: z.array(trackModuleConfigSchema).optional(),
  }),
});

const lessons = defineCollection({
  name: "lessons",
  directory: "content",
  include: "**/*.{md,mdx}",
  schema: z.object({
    title: z.string(),
    module: z.string(),
    moduleOrder: z.number().optional(),
    subsection: z.string().optional(),
    subsectionOrder: z.number().optional(),
    order: z.number(),
    summary: z.string(),
    level: z.string().optional(),
    publishedAt: z.string(),
    updatedAt: z.string().optional(),
    image: z.string().optional(),
    draft: z.boolean().optional(),
    content: z.string(),
  }),
  transform: async (document, context) => {
    const track = document._meta.directory.split("/")[0] || "general";
    const slug = deriveLessonSlug(document._meta.fileName);
    const subsection = document.subsection?.trim() || undefined;
    const headings = extractHeadings(document.content);
    const readingMinutes = computeReadingMinutes(document.content);

    const mdx = await compileMDX(context, document, {
      remarkPlugins: [remarkGfm, remarkMath, remarkMermaid, remarkCodeMeta],
      rehypePlugins: [
        rehypeSlug,
        rehypeKatex,
        [
          rehypePrettyCode,
          {
            theme: {
              light: "github-light",
              dark: "github-dark",
            },
            keepBackground: false,
          },
        ],
      ],
    });

    return {
      ...document,
      subsection,
      track,
      slug,
      headings,
      readingMinutes,
      mdx,
    };
  },
});

export default defineConfig({
  collections: [tracks, lessons],
});
