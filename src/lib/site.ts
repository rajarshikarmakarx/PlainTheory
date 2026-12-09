export const SITE = {
  name: "First Principles CS",
  shortName: "FPCS",
  tagline: "Computer Science, explained from first principles.",
  description:
    "A student-built, open CSE knowledge base covering Operating Systems, Machine Learning, Deep Learning, and Data Structures & Algorithms from first principles.",
  author: "Rajarshi Karmakar",
  portfolioUrl: "https://rajarshikarmakar.pages.dev/",
  githubUrl: "https://github.com/rajarshikarmakarx/",
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.CF_PAGES_URL ||
    "https://cs-notes.rajarshikarmakar.pages.dev"
  ).replace(/\/+$/, ""),
} as const;
