"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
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

function SidebarContent({
  tracks,
  currentTrack,
  activeLessonSlug,
  moduleGroups,
  selectId,
}: {
  tracks: SidebarTrack[];
  currentTrack: SidebarTrack;
  activeLessonSlug: string;
  moduleGroups: SidebarModuleGroup[];
  selectId: string;
}) {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div>
        <label
          htmlFor={selectId}
          className="block text-[11px] font-mono uppercase tracking-[0.12em] text-muted-foreground mb-2"
        >
          Partition
        </label>
        <div className="relative">
          <select
            id={selectId}
            value={currentTrack.slug}
            onChange={(e) => {
              router.push(`/${e.target.value}`);
            }}
            className="w-full appearance-none rounded-lg border border-border bg-card px-3 py-2.5 pr-8 text-xs font-medium text-foreground outline-none focus:border-olive-border focus:ring-2 focus:ring-ring/30 cursor-pointer"
          >
            {tracks.map((t) => (
              <option key={t.slug} value={t.slug}>
                {String(t.order).padStart(2, "0")}. {t.title}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-3 size-3.5 text-muted-foreground"
            aria-hidden
          />
        </div>
      </div>

      <nav aria-label="Track syllabus" className="space-y-5">
        {moduleGroups.map((group) => (
          <div key={group.module}>
            <div className="px-1 mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              {group.module}
            </div>
            <ul className="space-y-1">
              {group.lessons.map((lesson) => {
                const isActive = lesson.slug === activeLessonSlug;
                return (
                  <li key={lesson.slug}>
                    <Link
                      href={`/${currentTrack.slug}/${lesson.slug}`}
                      className={cn(
                        "flex items-start gap-2.5 rounded-lg border px-2.5 py-2 text-xs transition-colors",
                        isActive
                          ? "bg-olive-surface border-olive-border text-foreground font-medium"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40"
                      )}
                    >
                      <span
                        className={cn(
                          "font-mono text-[11px] tabular-nums shrink-0 mt-px",
                          isActive
                            ? "text-accent-lime"
                            : "text-muted-foreground/70"
                        )}
                      >
                        {String(lesson.order).padStart(2, "0")}
                      </span>
                      <span className="leading-snug">{lesson.title}</span>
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
}

export function DocsSidebar({
  tracks,
  currentTrack,
  activeLessonSlug,
  moduleGroups,
  mode = "desktop",
}: {
  tracks: SidebarTrack[];
  currentTrack: SidebarTrack;
  activeLessonSlug: string;
  moduleGroups: SidebarModuleGroup[];
  mode?: "desktop" | "mobile";
}) {
  if (mode === "mobile") {
    return (
      <section aria-label="Partition navigation" className="lg:hidden mt-10 pt-8 border-t border-border">
        <SidebarContent
          tracks={tracks}
          currentTrack={currentTrack}
          activeLessonSlug={activeLessonSlug}
          moduleGroups={moduleGroups}
          selectId="track-switcher-mobile"
        />
      </section>
    );
  }

  return (
    <aside className="hidden lg:block w-56 shrink-0">
      <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
        <SidebarContent
          tracks={tracks}
          currentTrack={currentTrack}
          activeLessonSlug={activeLessonSlug}
          moduleGroups={moduleGroups}
          selectId="track-switcher-desktop"
        />
      </div>
    </aside>
  );
}
