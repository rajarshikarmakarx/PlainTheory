export const SITE = {
  name: "PlainTheory",
  fullTitle: "PlainTheory - Rajarshi's Online Notes",
  shortName: "PT",
  tagline: "Computer Science, explained from first principles.",
  description:
    "PlainTheory — Rajarshi's online CSE knowledge base covering Operating Systems, Machine Learning, Deep Learning, and Data Structures & Algorithms from first principles.",
  author: "Rajarshi Karmakar",
  email: "rajarshikarmakar123@gmail.com",
  portfolioUrl: "https://rajarshikarmakar.pages.dev/",
  githubUrl: "https://github.com/rajarshikarmakarx/",
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.CF_PAGES_URL ||
    "https://plaintheory.pages.dev"
  ).replace(/\/+$/, ""),
} as const;
