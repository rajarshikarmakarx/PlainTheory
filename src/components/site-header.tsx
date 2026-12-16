"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Search } from "lucide-react";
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
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-semibold tracking-tight text-[15px] text-foreground shrink-0"
            >
              <span className="inline-flex size-7 items-center justify-center rounded-md bg-[#c7ea58] text-[#111311] font-mono text-xs font-bold">
                {SITE.shortName}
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
                      "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                      isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <span
                        className="size-1.5 rounded-full bg-accent-lime shrink-0"
                        aria-hidden
                      />
                    )}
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
              className="inline-flex items-center justify-center sm:justify-between gap-2 size-9 sm:w-auto sm:h-9 sm:px-3 rounded-lg border border-border bg-card/80 hover:bg-accent hover:border-olive-border text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Search notes"
            >
              <span className="flex items-center gap-2">
                <Search className="size-3.5 shrink-0" aria-hidden />
                <span className="hidden sm:inline">Search notes</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                ⌘ K
              </kbd>
            </button>

            <a
              href={`mailto:${SITE.email}`}
              title={`Email ${SITE.email}`}
              aria-label={`Email ${SITE.email}`}
              className="inline-flex items-center justify-center size-9 rounded-lg border border-border bg-card/80 hover:bg-accent hover:border-olive-border text-muted-foreground hover:text-foreground transition-colors"
            >
              <Mail className="size-4 shrink-0" aria-hidden />
            </a>

            <ModeToggle />
          </div>
        </div>
      </header>

      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
