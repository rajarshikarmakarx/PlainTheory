"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { SearchCommand } from "@/components/search-command";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

interface HeaderTrack {
  slug: string;
  title: string;
}

export function SiteHeader({ tracks }: { tracks: HeaderTrack[] }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();
  const activeTrack = pathname.split("/").filter(Boolean)[0] || "";

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2 font-semibold tracking-tight text-sm text-foreground shrink-0"
            >
              <span className="inline-flex size-6 items-center justify-center rounded-md border border-border bg-card font-mono text-[11px]">
                FP
              </span>
              <span>{SITE.name}</span>
            </Link>

            <nav
              aria-label="Tracks"
              className="hidden md:flex items-center gap-1 overflow-x-auto"
            >
              {tracks.map((track) => {
                const isActive = activeTrack === track.slug;
                return (
                  <Link
                    key={track.slug}
                    href={`/${track.slug}`}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                      isActive
                        ? "bg-accent text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    )}
                  >
                    {track.title}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 h-8 px-2.5 sm:px-3 rounded-lg border border-border bg-card/60 hover:bg-accent/60 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Search notes"
            >
              <Search className="size-3.5" aria-hidden />
              <span className="hidden sm:inline">Search notes...</span>
              <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            <a
              href={SITE.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-border bg-card/60 hover:bg-accent/60 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <span className="sm:hidden">Portfolio</span>
              <span className="hidden sm:inline">{SITE.author}</span>
              <ArrowUpRight className="size-3" aria-hidden />
            </a>

            <ModeToggle />
          </div>
        </div>
      </header>

      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
