import type { Metadata } from "next";
import localFont from "next/font/local";
import "katex/dist/katex.min.css";
import "./globals.css";
import { FlickeringGrid } from "@/components/magicui/flickering-grid";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getTracks } from "@/lib/kb";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const geist = localFont({
  src: "./fonts/Geist-Latin.woff2",
  variable: "--font-sans",
  weight: "400 700",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMono-Latin.woff2",
  variable: "--font-mono",
  weight: "300 700",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  alternates: {
    canonical: "/",
  },
  title: {
    default: SITE.fullTitle,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  authors: [{ name: SITE.author, url: SITE.portfolioUrl }],
  creator: SITE.author,
  keywords: [
    "PlainTheory",
    "Rajarshi's Online Notes",
    "Computer Science Notes",
    "Operating Systems",
    "Machine Learning",
    "Deep Learning",
    "Data Structures and Algorithms",
    SITE.author,
  ],
  openGraph: {
    title: SITE.fullTitle,
    description: SITE.description,
    url: SITE.url,
    siteName: SITE.name,
    locale: "en_US",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  twitter: {
    title: SITE.fullTitle,
    description: SITE.description,
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const tracks = getTracks().map((t) => ({ slug: t.slug, title: t.title }));

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased relative flex flex-col",
          geist.variable,
          geistMono.variable
        )}
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <TooltipProvider delayDuration={0}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[120px] overflow-hidden z-0">
              <FlickeringGrid
                className="h-full w-full"
                squareSize={2}
                gridGap={2}
                style={{
                  maskImage: "linear-gradient(to bottom, black, transparent)",
                  WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
                }}
              />
            </div>

            <SiteHeader tracks={tracks} />

            <main className="relative z-10 flex-1 w-full">{children}</main>

            <footer className="relative z-10 border-t border-border mt-20">
              <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
                <p>
                  ©2026 {SITE.author} · {SITE.fullTitle} — open first-principles computer science notes.
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    Built by{" "}
                    <a
                      href={SITE.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-amber-600 dark:text-amber-300 underline underline-offset-4 decoration-amber-500/40 hover:decoration-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)] dark:drop-shadow-[0_0_10px_rgba(251,191,36,0.65)] hover:drop-shadow-[0_0_14px_rgba(245,158,11,0.85)] transition-all"
                    >
                      {SITE.author}
                    </a>
                  </span>
                  <a
                    href={SITE.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-foreground transition-colors"
                  >
                    GitHub
                  </a>
                </div>
              </div>
            </footer>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
