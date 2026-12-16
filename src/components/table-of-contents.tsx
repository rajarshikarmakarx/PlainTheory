"use client";

import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export function TableOfContents({
  headings,
  mode = "desktop",
}: {
  headings: TocHeading[];
  mode?: "desktop" | "mobile";
}) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (headings.length === 0) return;

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      {
        rootMargin: "-80px 0px -65% 0px",
        threshold: 0,
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  if (mode === "mobile") {
    return (
      <div className="xl:hidden mt-6">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="w-full flex items-center justify-between rounded-xl border border-border bg-card/85 px-3.5 py-2.5 text-xs font-medium text-foreground cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <List className="size-3.5 text-accent-lime" aria-hidden />
            <span>On this page</span>
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 text-muted-foreground transition-transform duration-200",
              mobileOpen && "rotate-180"
            )}
            aria-hidden
          />
        </button>

        {mobileOpen && (
          <div className="mt-2 rounded-xl border border-border bg-card p-3">
            <ul className="space-y-1">
              {headings.map((h) => {
                const isActive = activeId === h.id;
                return (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "block rounded-md border px-2.5 py-1.5 text-xs leading-snug transition-colors",
                        h.level === 3 && "pl-5",
                        isActive
                          ? "bg-olive-surface border-olive-border text-accent-lime font-medium"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {h.text}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <aside className="hidden xl:block w-56 shrink-0">
      <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
        <div className="rounded-xl border border-border bg-card/80 p-4 space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            On this page
          </p>
          <ul className="space-y-1">
            {headings.map((h) => {
              const isActive = activeId === h.id;
              return (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className={cn(
                      "block rounded-md border px-2.5 py-1.5 text-xs leading-snug transition-colors",
                      h.level === 3 && "pl-5",
                      isActive
                        ? "bg-olive-surface border-olive-border text-accent-lime font-medium"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {h.text}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </aside>
  );
}
