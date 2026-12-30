import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeSearchTrigger } from "@/components/home-search-trigger";
import {
  StartHereIllustration,
  TrackIllustration,
} from "@/components/track-illustration";
import {
  getLessonsForTrack,
  getTracks,
  groupLessonsByModule,
} from "@/lib/kb";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

function formatTryLabel(title: string): string {
  const cleaned = title.toLowerCase().trim();
  if (cleaned.includes("standardization")) return "standardization";
  if (cleaned.includes("feature engineering")) return "feature engineering";
  return cleaned;
}

export default function HomePage() {
  const tracks = getTracks();

  const tracksWithLessons = tracks.map((track) => ({
    track,
    lessons: getLessonsForTrack(track.slug),
  }));

  // Show active tracks first, followed by coming soon tracks in their configured order.
  const orderedTracks = [...tracksWithLessons].sort((a, b) => {
    const aHas = a.lessons.length > 0 ? 0 : 1;
    const bHas = b.lessons.length > 0 ? 0 : 1;
    if (aHas !== bHas) return aHas - bHas;
    return a.track.order - b.track.order;
  });

  const featuredEntry = tracksWithLessons.find((t) => t.lessons.length > 0);
  const featuredGroups = featuredEntry
    ? groupLessonsByModule(featuredEntry.lessons, featuredEntry.track.modules)
    : [];
  const featuredModule = featuredGroups[0];
  const featuredFirstLesson =
    featuredModule?.subsections[0]?.lessons[0] ?? featuredModule?.lessons[0];
  const featuredMinutes = featuredModule
    ? featuredModule.lessons.reduce((sum, l) => sum + l.readingMinutes, 0)
    : 0;
  const quickTryLessons = featuredEntry ? featuredEntry.lessons.slice(0, 2) : [];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-14 sm:space-y-16">
      {/* Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-14 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent-lime-muted">
            <span
              className="size-2 rounded-full bg-accent-lime shrink-0"
              aria-hidden
            />
            <span>Open Computer Science Notes</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.03em] leading-[1.05] text-foreground">
            {SITE.tagline}
          </h1>

          <p className="text-base sm:text-[17px] text-muted-foreground leading-relaxed max-w-lg">
            A student-built archive of systems, algorithms, and machine
            learning, with explanations grounded in formulas and code.
          </p>

          <div className="space-y-3 pt-1">
            <HomeSearchTrigger />

            {quickTryLessons.length > 0 && featuredEntry && (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span>Try</span>
                {quickTryLessons.map((lesson, idx) => (
                  <span key={lesson.slug} className="inline-flex items-center gap-2">
                    {idx > 0 && <span aria-hidden>·</span>}
                    <Link
                      href={`/${featuredEntry.track.slug}/${lesson.slug}`}
                      className="text-accent-lime-muted hover:text-accent-lime transition-colors"
                    >
                      {formatTryLabel(lesson.title)}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>

        {/* Featured Start Here Card (Desktop) */}
        {featuredEntry && featuredModule && featuredFirstLesson && (
          <div className="hidden lg:block">
            <div className="rounded-2xl border border-olive-border bg-olive-surface/85 p-6 space-y-5">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em]">
                <span className="text-accent-lime-muted">Start Here</span>
                <span className="text-muted-foreground">
                  {featuredEntry.track.title} / 01
                </span>
              </div>

              <StartHereIllustration />

              <div className="space-y-2">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {featuredModule.module}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Turn raw data into useful model inputs, then see what changes
                  when you standardize them.
                </p>
              </div>

              <div className="space-y-4">
                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                  {featuredModule.lessons.length}{" "}
                  {featuredModule.lessons.length === 1 ? "lesson" : "lessons"} ·{" "}
                  {featuredMinutes} min total
                </p>

                <Link
                  href={`/${featuredEntry.track.slug}/${featuredFirstLesson.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium hover:brightness-105 transition-all"
                >
                  <span>Read the first note</span>
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Hairline Divider */}
      <div className="h-px w-full bg-border" />

      {/* Explore by Subject */}
      <section className="space-y-6">
        <div className="flex flex-col-reverse sm:flex-row sm:items-end justify-between gap-2 sm:gap-4">
          <div>
            <h2 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-foreground">
              Explore by subject
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Follow a subject from the fundamentals to proofs and worked
              examples.
            </p>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground tabular-nums shrink-0">
            {String(tracks.length).padStart(2, "0")} Subjects
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {orderedTracks.map(({ track, lessons }) => {
            const hasLessons = lessons.length > 0;

            return (
              <Link
                key={track.slug}
                href={`/${track.slug}`}
                className={cn(
                  "group flex items-center justify-between gap-4 rounded-2xl border p-5 sm:p-6 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  hasLessons
                    ? "border-olive-border bg-olive-surface/80 hover:border-accent-lime/60"
                    : "border-border bg-card/75 hover:border-muted-foreground/30"
                )}
              >
                <div className="min-w-0 flex-1 space-y-2.5">
                  <p
                    className={cn(
                      "font-mono text-[11px] uppercase tracking-[0.12em]",
                      hasLessons
                        ? "text-accent-lime-muted"
                        : "text-muted-foreground/80"
                    )}
                  >
                    {String(track.order).padStart(2, "0")} · {track.level}
                  </p>

                  <div>
                    <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
                      {track.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mt-1.5 line-clamp-3">
                      {track.summary}
                    </p>
                  </div>

                  <div className="pt-2">
                    {hasLessons ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-lime">
                        <span>
                          Browse {lessons.length}{" "}
                          {lessons.length === 1 ? "lesson" : "lessons"}
                        </span>
                        <ArrowRight
                          className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-muted-foreground/75">
                        Coming soon
                      </span>
                    )}
                  </div>
                </div>

                <div className="w-28 sm:w-36 h-24 sm:h-28 shrink-0 rounded-xl bg-dot-grid flex items-center justify-center p-1">
                  <TrackIllustration slug={track.slug} active={hasLessons} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
