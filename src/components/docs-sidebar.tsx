"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { TrackIcon } from "@/components/track-icon";
import { cn } from "@/lib/utils";

export interface SidebarTrack {
  slug: string;
  title: string;
  order: number;
  icon?: string;
}

export interface SidebarLesson {
  slug: string;
  title: string;
  order: number;
}

export interface SidebarModuleGroup {
  module: string;
  lessons: SidebarLesson[];
}

export function DocsSidebar({
  tracks,
  currentTrack,
  activeLessonSlug,
  moduleGroups,
}: {
  tracks: SidebarTrack[];
  currentTrack: SidebarTrack;
  activeLessonSlug: string;
  moduleGroups: SidebarModuleGroup[];
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  const sidebarContent = (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="track-switcher"
          className="block text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5"
        >
          Partition
        </label>
        <div className="relative">
          <select
            id="track-switcher"
            value={currentTrack.slug}
            onChange={(e) => {
              setMobileOpen(false);
              router.push(`/${e.target.value}`);
            }}
            className="w-full appearance-none rounded-lg border border-border bg-card px-3 py-2 pr-8 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring cursor-pointer"
          >
            {tracks.map((t) => (
              <option key={t.slug} value={t.slug}>
                {String(t.order).padStart(2, "0")}. {t.title}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-2.5 size-3.5 text-muted-foreground"
            aria-hidden
          />
        </div>
      </div>

      <nav aria-label="Track syllabus" className="space-y-5">
        {moduleGroups.map((group) => (
          <div key={group.module}>
            <div className="flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <TrackIcon name={currentTrack.icon} className="size-3" />
              <span>{group.module}</span>
            </div>
            <ul className="space-y-0.5">
              {group.lessons.map((lesson) => {
                const isActive = lesson.slug === activeLessonSlug;
                return (
                  <li key={lesson.slug}>
                    <Link
                      href={`/${currentTrack.slug}/${lesson.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                        isActive
                          ? "bg-accent text-foreground font-medium border border-border"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      <span className="font-mono text-[10px] opacity-60 tabular-nums shrink-0">
                        {String(lesson.order).padStart(2, "0")}
                      </span>
                      <span className="truncate">{lesson.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile collapsible syllabus bar */}
      <div className="lg:hidden mb-4">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="w-full flex items-center justify-between rounded-lg border border-border bg-card/60 px-3 py-2 text-xs font-medium text-foreground cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {mobileOpen ? <X className="size-3.5" /> : <Menu className="size-3.5" />}
            <span>{currentTrack.title} Syllabus</span>
          </span>
          <ChevronDown
            className={cn("size-3.5 transition-transform", mobileOpen && "rotate-180")}
          />
        </button>
        {mobileOpen && (
          <div className="mt-2 rounded-xl border border-border bg-card p-4">
            {sidebarContent}
          </div>
        )}
      </div>

      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
          {sidebarContent}
        </div>
      </aside>
    </>
  );
}
