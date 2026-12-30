"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CornerDownLeft, FileText, Hash, Search, Sigma, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchHeading {
  id: string;
  text: string;
  level: number;
}

interface SearchItem {
  id: string;
  title: string;
  track: string;
  trackTitle: string;
  slug: string;
  url: string;
  module: string;
  subsection?: string;
  level: string;
  summary: string;
  headings: SearchHeading[];
  formulas?: string[];
  body?: string;
}

interface SearchTrack {
  slug: string;
  title: string;
  order: number;
}

interface SearchIndex {
  tracks: SearchTrack[];
  items: SearchItem[];
}

interface SearchResult {
  key: string;
  title: string;
  subtitle: string;
  url: string;
  trackTitle: string;
  kind: "lesson" | "heading" | "formula";
  formulaTag?: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;

  const regex = new RegExp(`(${escapeRegExp(q)})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={idx}
            className="rounded-xs bg-accent-lime/25 px-0.5 text-foreground font-medium"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        )
      )}
    </>
  );
}

function buildBodySnippet(body: string, query: string): string {
  const lowerBody = body.toLowerCase();
  const idx = lowerBody.indexOf(query.toLowerCase());
  if (idx === -1) return body.slice(0, 120);

  const start = Math.max(0, idx - 42);
  const end = Math.min(body.length, idx + query.length + 78);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < body.length ? "..." : "";
  return `${prefix}${body.slice(start, end).trim()}${suffix}`;
}

export function SearchCommand({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);

  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [query, setQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<"all" | "current">("all");
  const [activeIdx, setActiveIdx] = useState(0);

  const currentTrackSlug = useMemo(() => {
    const seg = pathname.split("/").filter(Boolean)[0];
    if (!seg || !index) return null;
    return index.tracks.some((t) => t.slug === seg) ? seg : null;
  }, [pathname, index]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    if (!index) {
      fetch("/search-index.json")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: SearchIndex | null) => {
          if (data) setIndex(data);
        })
        .catch(() => {});
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(timer);
  }, [open, index]);

  const results = useMemo<SearchResult[]>(() => {
    if (!index) return [];
    const q = query.trim().toLowerCase();
    const scoped =
      trackFilter === "current" && currentTrackSlug
        ? index.items.filter((item) => item.track === currentTrackSlug)
        : index.items;

    if (!q) {
      return scoped.slice(0, 12).map((item) => ({
        key: item.id,
        title: item.title,
        subtitle: `${item.module}${item.subsection ? ` › ${item.subsection}` : ""} · ${item.summary}`,
        url: item.url,
        trackTitle: item.trackTitle,
        kind: "lesson",
        formulaTag: item.formulas?.[0],
      }));
    }

    const out: SearchResult[] = [];

    for (const item of scoped) {
      const metaMatch =
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q) ||
        Boolean(item.subsection?.toLowerCase().includes(q)) ||
        item.trackTitle.toLowerCase().includes(q);

      const matchedFormula = item.formulas?.find((f) =>
        f.toLowerCase().includes(q)
      );
      const bodyMatch = Boolean(item.body?.toLowerCase().includes(q));

      if (metaMatch || matchedFormula || bodyMatch) {
        let subtitle = `${item.module}${item.subsection ? ` › ${item.subsection}` : ""} · ${item.summary}`;
        let kind: SearchResult["kind"] = "lesson";

        if (!metaMatch && matchedFormula) {
          subtitle = `Formula: ${matchedFormula}`;
          kind = "formula";
        } else if (!metaMatch && bodyMatch && item.body) {
          subtitle = buildBodySnippet(item.body, q);
        }

        out.push({
          key: item.id,
          title: item.title,
          subtitle,
          url: item.url,
          trackTitle: item.trackTitle,
          kind,
          formulaTag: matchedFormula ?? item.formulas?.[0],
        });
      }

      for (const h of item.headings) {
        if (h.text.toLowerCase().includes(q)) {
          out.push({
            key: `${item.id}#${h.id}`,
            title: h.text,
            subtitle: `Section in ${item.title}`,
            url: `${item.url}#${h.id}`,
            trackTitle: item.trackTitle,
            kind: "heading",
          });
        }
      }
    }

    return out.slice(0, 18);
  }, [index, query, trackFilter, currentTrackSlug]);

  const safeActiveIdx =
    results.length === 0 ? 0 : Math.min(activeIdx, results.length - 1);

  const navigateTo = (url: string) => {
    onOpenChange(false);
    setQuery("");
    router.push(url);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-xs pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search knowledge base"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3.5">
          <Search className="size-4 text-muted-foreground shrink-0" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) =>
                  results.length ? (i + 1) % results.length : 0
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) =>
                  results.length ? (i - 1 + results.length) % results.length : 0
                );
              } else if (e.key === "Enter" && results[safeActiveIdx]) {
                e.preventDefault();
                navigateTo(results[safeActiveIdx].url);
              }
            }}
            placeholder="Search lessons, headings, body text, or formulas..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            aria-label="Close search"
          >
            <X className="size-4" />
          </button>
        </div>

        {currentTrackSlug && (
          <div className="flex items-center gap-1.5 border-b border-border bg-muted/30 px-4 py-2 text-xs">
            <span className="text-muted-foreground mr-1">Scope:</span>
            <button
              type="button"
              onClick={() => {
                setTrackFilter("all");
                setActiveIdx(0);
              }}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                trackFilter === "all"
                  ? "bg-olive-pill border border-olive-border text-accent-lime"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              All Tracks
            </button>
            <button
              type="button"
              onClick={() => {
                setTrackFilter("current");
                setActiveIdx(0);
              }}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                trackFilter === "current"
                  ? "bg-olive-pill border border-olive-border text-accent-lime"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              Current Track ({currentTrackSlug.toUpperCase()})
            </button>
          </div>
        )}

        <div className="max-h-[380px] overflow-y-auto p-2">
          {!index && (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Loading search index...
            </div>
          )}
          {index && results.length === 0 && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No matching lessons, snippets, or formulas found.
            </div>
          )}
          {results.map((item, idx) => (
            <button
              key={item.key}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => navigateTo(item.url)}
              className={cn(
                "w-full text-left flex items-start gap-3 rounded-xl px-3 py-2.5 border transition-colors cursor-pointer",
                idx === safeActiveIdx
                  ? "bg-olive-surface border-olive-border text-foreground"
                  : "border-transparent text-foreground/90"
              )}
            >
              {item.kind === "heading" ? (
                <Hash
                  className={cn(
                    "size-4 mt-0.5 shrink-0",
                    idx === safeActiveIdx
                      ? "text-accent-lime"
                      : "text-muted-foreground"
                  )}
                />
              ) : item.kind === "formula" ? (
                <Sigma
                  className={cn(
                    "size-4 mt-0.5 shrink-0",
                    idx === safeActiveIdx
                      ? "text-accent-lime"
                      : "text-muted-foreground"
                  )}
                />
              ) : (
                <FileText
                  className={cn(
                    "size-4 mt-0.5 shrink-0",
                    idx === safeActiveIdx
                      ? "text-accent-lime"
                      : "text-muted-foreground"
                  )}
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate">
                    <HighlightText text={item.title} query={query} />
                  </span>
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border border-border text-muted-foreground">
                    {item.trackTitle}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  <HighlightText text={item.subtitle} query={query} />
                </p>
                {item.formulaTag &&
                  query.trim() &&
                  item.kind !== "formula" &&
                  item.formulaTag
                    .toLowerCase()
                    .includes(query.trim().toLowerCase()) && (
                    <p className="mt-1 inline-flex items-center gap-1 rounded border border-border bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground max-w-full truncate">
                      <Sigma className="size-2.5 shrink-0" aria-hidden />
                      <span className="truncate">
                        <HighlightText text={item.formulaTag} query={query} />
                      </span>
                    </p>
                  )}
              </div>
              {idx === safeActiveIdx && (
                <CornerDownLeft className="size-3.5 text-accent-lime mt-1 shrink-0" />
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-panel-inset px-4 py-2 text-[11px] text-muted-foreground font-mono">
          <span>↑↓ navigate · ↵ open · esc close</span>
          <span>⌘K</span>
        </div>
      </div>
    </div>
  );
}
