import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { TrackIllustration } from "@/components/track-illustration";
import {
  getLessonsForTrack,
  getTrackBySlug,
  getTracks,
  getTrackStaticParams,
  groupLessonsByModule,
  type Lesson,
} from "@/lib/kb";
import { SITE } from "@/lib/site";
import { cn, formatShortDate } from "@/lib/utils";

function LessonCardList({
  lessons,
  trackSlug,
  highlightFirst = false,
}: {
  lessons: Lesson[];
  trackSlug: string;
  highlightFirst?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border overflow-hidden divide-y divide-border">
      {lessons.map((lesson, lessonIdx) => {
        const isFeaturedFirst = highlightFirst && lessonIdx === 0;

        return (
          <Link
            key={lesson.slug}
            href={`/${trackSlug}/${lesson.slug}`}
            className={cn(
              "group flex items-start gap-4 p-5 sm:p-6 transition-colors",
              isFeaturedFirst
                ? "bg-olive-surface/75 hover:bg-olive-surface"
                : "bg-card/85 hover:bg-muted/40"
            )}
          >
            <span
              className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs tabular-nums mt-0.5",
                isFeaturedFirst
                  ? "border-olive-border bg-olive-pill text-accent-lime"
                  : "border-border bg-muted/50 text-muted-foreground"
              )}
            >
              {String(lesson.order).padStart(2, "0")}
            </span>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
                  {lesson.title}
                </h3>
                <ArrowRight
                  className={cn(
                    "size-4 shrink-0 mt-1 transition-transform duration-200 group-hover:translate-x-0.5",
                    isFeaturedFirst
                      ? "text-accent-lime"
                      : "text-muted-foreground group-hover:text-accent-lime"
                  )}
                  aria-hidden
                />
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                {lesson.summary}
              </p>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-muted-foreground/85 pt-1">
                {lesson.level && (
                  <>
                    <span>{lesson.level}</span>
                    <span aria-hidden>·</span>
                  </>
                )}
                <span>{lesson.readingMinutes} min read</span>
                <span aria-hidden>·</span>
                <span>
                  Updated{" "}
                  {formatShortDate(lesson.updatedAt ?? lesson.publishedAt)}
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export async function generateStaticParams() {
  return getTrackStaticParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ track: string }>;
}): Promise<Metadata | undefined> {
  const { track: trackSlug } = await params;
  const track = getTrackBySlug(trackSlug);
  if (!track) return undefined;

  return {
    title: track.title,
    description: track.summary,
    alternates: {
      canonical: `/${track.slug}`,
    },
    openGraph: {
      title: `${track.title} | ${SITE.name}`,
      description: track.summary,
      url: `${SITE.url}/${track.slug}`,
      type: "website",
    },
  };
}

function extractPlannedTopics(summary: string): string[] {
  const cleaned = summary
    .replace(/\.$/, "")
    .replace(/\s+from\s+hardware\s+traps\s+up$/i, "")
    .replace(/,\s*and\s+/i, ", ");
  return cleaned
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1));
}

export default async function TrackSyllabusPage({
  params,
}: {
  params: Promise<{ track: string }>;
}) {
  const { track: trackSlug } = await params;
  const track = getTrackBySlug(trackSlug);

  if (!track) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <Link
          href="/"
          className="text-xs text-muted-foreground hover:text-foreground border border-border rounded-lg px-2.5 py-1.5 inline-flex items-center gap-1 mb-6"
        >
          <ChevronLeft className="size-3.5" />
          Back to Knowledge Base
        </Link>
        <div className="rounded-2xl border border-border bg-card/60 p-10 text-center text-muted-foreground">
          Partition not found.
        </div>
      </div>
    );
  }

  const lessons = getLessonsForTrack(track.slug);
  const moduleGroups = groupLessonsByModule(lessons, track.modules);
  const totalMinutes = lessons.reduce((acc, l) => acc + l.readingMinutes, 0);
  const hasLessons = lessons.length > 0;

  const fallbackActiveTrack = getTracks().find(
    (t) => t.slug !== track.slug && getLessonsForTrack(t.slug).length > 0
  );
  const fallbackLessonCount = fallbackActiveTrack
    ? getLessonsForTrack(fallbackActiveTrack.slug).length
    : 0;
  const plannedTopics = extractPlannedTopics(track.summary);

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Breadcrumb + Track Hero */}
      <div className="space-y-6">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-muted-foreground"
        >
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <span aria-hidden>/</span>
          <span className="text-foreground font-medium">{track.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-center">
          <div className="space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-lime-muted">
              {String(track.order).padStart(2, "0")} / {track.level}
            </p>

            <h1 className="text-4xl sm:text-[46px] font-semibold tracking-[-0.03em] leading-[1.08] text-foreground">
              {track.title}
            </h1>

            <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
              {track.summary}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {hasLessons ? (
                <>
                  <span className="inline-flex items-center rounded-md border border-olive-border bg-olive-pill px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-accent-lime tabular-nums">
                    {lessons.length}{" "}
                    {lessons.length === 1 ? "Lesson" : "Lessons"}
                  </span>
                  <span className="inline-flex items-center rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground tabular-nums">
                    {totalMinutes} Min Total
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  Coming Soon
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-panel-inset bg-dot-grid h-44 sm:h-48 flex items-center justify-center p-6">
            <TrackIllustration
              slug={track.slug}
              active={hasLessons}
              className="max-w-[260px]"
            />
          </div>
        </div>
      </div>

      {/* Hairline Divider */}
      <div className="h-px w-full bg-border" />

      {/* Main Grid */}
      {moduleGroups.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 sm:gap-8 items-start">
          <div className="rounded-2xl border border-border bg-card/85 p-6 sm:p-7 space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-lime-muted">
              Publication Status
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              {track.title} notes are on the way.
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
              No lessons are published in this subject yet.
              {fallbackActiveTrack && (
                <>
                  {" "}
                  In the meantime, start with the{" "}
                  {fallbackLessonCount === 2
                    ? "two available"
                    : `${fallbackLessonCount} available`}{" "}
                  {fallbackActiveTrack.title} notes.
                </>
              )}
            </p>
            {fallbackActiveTrack && (
              <div className="pt-1">
                <Link
                  href={`/${fallbackActiveTrack.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-lime hover:underline underline-offset-4"
                >
                  <span>Browse {fallbackActiveTrack.title}</span>
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            )}
          </div>

          <aside className="rounded-2xl border border-border bg-card/85 p-6 space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-lime-muted">
              On the Roadmap
            </p>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Planned topics
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {plannedTopics.map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-8 items-start">
          <div className="space-y-10">
            {moduleGroups.map((group, groupIdx) => {
              const hasSubsections = group.subsections.some((s) =>
                Boolean(s.subsection)
              );

              return (
                <section key={group.module} className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-lime-muted">
                        Module {String(group.moduleNumber).padStart(2, "0")}
                      </p>
                      <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                        {group.module}
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground tabular-nums">
                      {String(group.lessons.length).padStart(2, "0")}{" "}
                      {group.lessons.length === 1 ? "Note" : "Notes"}
                    </span>
                  </div>

                  {hasSubsections ? (
                    <div className="space-y-5">
                      {group.subsections.map((sub, subIdx) => (
                        <div
                          key={sub.subsection ?? `ungrouped-${subIdx}`}
                          className="space-y-2.5"
                        >
                          {sub.subsection && (
                            <div className="flex items-center justify-between gap-3 px-1">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {sub.code && (
                                  <span className="inline-flex items-center rounded-md border border-olive-border bg-olive-pill px-2 py-0.5 font-mono text-[11px] font-medium text-accent-lime tabular-nums shrink-0">
                                    {sub.code}
                                  </span>
                                )}
                                <h3 className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate">
                                  {sub.title}
                                </h3>
                              </div>
                              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground tabular-nums shrink-0">
                                {String(sub.lessons.length).padStart(2, "0")}{" "}
                                {sub.lessons.length === 1 ? "Note" : "Notes"}
                              </span>
                            </div>
                          )}
                          <LessonCardList
                            lessons={sub.lessons}
                            trackSlug={track.slug}
                            highlightFirst={groupIdx === 0 && subIdx === 0}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <LessonCardList
                      lessons={group.lessons}
                      trackSlug={track.slug}
                      highlightFirst={groupIdx === 0}
                    />
                  )}
                </section>
              );
            })}
          </div>

          <aside className="rounded-2xl border border-border bg-card/85 p-6 space-y-3 lg:sticky lg:top-20">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-lime-muted">
              Study Order
            </p>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Start with the basics
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Read the notes in order: start with the foundational concepts in{" "}
              <span className="text-foreground/90">
                {moduleGroups[0]?.module}
              </span>
              , then work through each follow-up lesson sequentially.
            </p>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground pt-2">
              Module {String(moduleGroups[0]?.moduleNumber ?? 1).padStart(2, "0")} ·{" "}
              {lessons.length} {lessons.length === 1 ? "Note" : "Notes"}
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
