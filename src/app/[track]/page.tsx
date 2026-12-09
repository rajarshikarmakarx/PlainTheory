/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, Clock } from "lucide-react";
import { TrackIcon } from "@/components/track-icon";
import { Badge } from "@/components/ui/badge";
import {
  getLessonsForTrack,
  getTrackBySlug,
  getTrackStaticParams,
  groupLessonsByModule,
} from "@/lib/kb";
import { SITE } from "@/lib/site";
import { formatDate } from "@/lib/utils";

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

export default async function TrackSyllabusPage({
  params,
}: {
  params: Promise<{ track: string }>;
}) {
  const { track: trackSlug } = await params;
  const track = getTrackBySlug(trackSlug);

  if (!track) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
        <Link
          href="/"
          className="text-xs text-muted-foreground hover:text-foreground border border-border rounded-lg px-2.5 py-1.5 inline-flex items-center gap-1 mb-6"
        >
          <ChevronLeft className="size-3.5" />
          Back to Knowledge Base
        </Link>
        <div className="rounded-xl border border-border bg-card/50 p-10 text-center text-muted-foreground">
          Partition not found.
        </div>
      </div>
    );
  }

  const lessons = getLessonsForTrack(track.slug);
  const moduleGroups = groupLessonsByModule(lessons);
  const totalMinutes = lessons.reduce((acc, l) => acc + l.readingMinutes, 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground mb-6">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">{track.title}</span>
        </nav>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-card">
              <TrackIcon name={track.icon} className="size-5" />
            </span>
            <Badge variant="outline" className="font-mono text-xs">
              {String(track.order).padStart(2, "0")} · {track.level}
            </Badge>
          </div>

          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            {track.title}
          </h1>

          <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
            {track.summary}
          </p>

          <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground pt-1">
            <span>{lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden />
              {totalMinutes} min total reading
            </span>
          </div>
        </div>
      </div>

      <div className="flex w-full items-center">
        <div
          className="flex-1 h-px bg-border"
          style={{
            maskImage:
              "linear-gradient(90deg, transparent, black 8%, black 92%, transparent)",
            WebkitMaskImage:
              "linear-gradient(90deg, transparent, black 8%, black 92%, transparent)",
          }}
        />
      </div>

      {moduleGroups.length === 0 ? (
        <div className="rounded-xl border border-border bg-card/50 p-10 text-center text-sm text-muted-foreground">
          No published lessons in this partition yet.
        </div>
      ) : (
        <div className="space-y-10">
          {moduleGroups.map((group, groupIdx) => (
            <section key={group.module} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                  Module {String(groupIdx + 1).padStart(2, "0")} · {group.module}
                </h2>
                <span className="text-xs font-mono text-muted-foreground">
                  {group.lessons.length} {group.lessons.length === 1 ? "note" : "notes"}
                </span>
              </div>

              <div className="space-y-3">
                {group.lessons.map((lesson) => (
                  <Link
                    key={lesson.slug}
                    href={`/${track.slug}/${lesson.slug}`}
                    className="group flex flex-col sm:flex-row gap-4 rounded-xl border border-border bg-card/50 p-4 sm:p-5 hover:ring-2 hover:ring-muted transition-all duration-200"
                  >
                    {lesson.image && (
                      <div className="sm:w-40 h-28 shrink-0 rounded-lg overflow-hidden border border-border bg-muted">
                        <img
                          src={lesson.image}
                          alt={lesson.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                              {String(lesson.order).padStart(2, "0")}
                            </span>
                            <h3 className="text-base font-semibold tracking-tight text-foreground truncate">
                              {lesson.title}
                            </h3>
                          </div>
                          <ArrowUpRight
                            className="size-4 shrink-0 text-muted-foreground opacity-0 -translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 transition-all duration-200"
                            aria-hidden
                          />
                        </div>
                        <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2">
                          {lesson.summary}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
                        {lesson.level && (
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {lesson.level}
                          </Badge>
                        )}
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="size-3" aria-hidden />
                          {lesson.readingMinutes} min read
                        </span>
                        <span className="font-mono">
                          Updated {formatDate(lesson.updatedAt ?? lesson.publishedAt)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
