/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { MDXContent } from "@content-collections/mdx/react";
import { ArrowLeft, ArrowRight, ChevronLeft, Clock } from "lucide-react";
import { DocsSidebar } from "@/components/docs-sidebar";
import { TableOfContents } from "@/components/table-of-contents";
import {
  getLesson,
  getLessonsForTrack,
  getLessonStaticParams,
  getLessonSubsectionInfo,
  getTrackBySlug,
  getTracks,
  groupLessonsByModule,
  resolveSiteImageUrl,
} from "@/lib/kb";
import { SITE } from "@/lib/site";
import { formatDate } from "@/lib/utils";
import { mdxComponents } from "@/mdx-components";

export async function generateStaticParams() {
  return getLessonStaticParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ track: string; lesson: string }>;
}): Promise<Metadata | undefined> {
  const { track: trackSlug, lesson: lessonSlug } = await params;
  const track = getTrackBySlug(trackSlug);
  const lesson = getLesson(trackSlug, lessonSlug);

  if (!track || !lesson) return undefined;

  const resolvedImage = lesson.image
    ? resolveSiteImageUrl(lesson.image)
    : undefined;

  return {
    title: `${lesson.title} · ${track.title}`,
    description: lesson.summary,
    alternates: {
      canonical: `/${track.slug}/${lesson.slug}`,
    },
    openGraph: {
      title: lesson.title,
      description: lesson.summary,
      type: "article",
      publishedTime: lesson.publishedAt,
      modifiedTime: lesson.updatedAt ?? lesson.publishedAt,
      url: `${SITE.url}/${track.slug}/${lesson.slug}`,
      ...(resolvedImage && {
        images: [{ url: resolvedImage }],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title: lesson.title,
      description: lesson.summary,
      ...(resolvedImage && {
        images: [resolvedImage],
      }),
    },
  };
}

export default async function LessonReaderPage({
  params,
}: {
  params: Promise<{ track: string; lesson: string }>;
}) {
  const { track: trackSlug, lesson: lessonSlug } = await params;
  const track = getTrackBySlug(trackSlug);
  const lesson = getLesson(trackSlug, lessonSlug);

  if (!track || !lesson) {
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
          Lesson not found.
        </div>
      </div>
    );
  }

  const allTracks = getTracks().map((t) => ({
    slug: t.slug,
    title: t.title,
    order: t.order,
    icon: t.icon,
  }));

  const trackLessons = getLessonsForTrack(track.slug);
  const rawModuleGroups = groupLessonsByModule(trackLessons, track.modules);
  const toSidebarLesson = (l: (typeof trackLessons)[number]) => ({
    slug: l.slug,
    title: l.title,
    order: l.order,
  });

  const moduleGroups = rawModuleGroups.map((g) => ({
    module: g.module,
    lessons: g.lessons.map(toSidebarLesson),
    subsections: g.subsections.map((s) => ({
      subsection: s.subsection,
      code: s.code,
      title: s.title,
      lessons: s.lessons.map(toSidebarLesson),
    })),
  }));

  const orderedLessons = rawModuleGroups.flatMap((g) =>
    g.subsections.flatMap((s) => s.lessons)
  );
  const currentIdx = orderedLessons.findIndex((l) => l.slug === lesson.slug);
  const previousLesson = currentIdx > 0 ? orderedLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < orderedLessons.length - 1
      ? orderedLessons[currentIdx + 1]
      : null;
  const subsectionInfo = getLessonSubsectionInfo(rawModuleGroups, lesson.slug);

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: lesson.title,
    description: lesson.summary,
    datePublished: lesson.publishedAt,
    dateModified: lesson.updatedAt ?? lesson.publishedAt,
    url: `${SITE.url}/${track.slug}/${lesson.slug}`,
    author: {
      "@type": "Person",
      name: SITE.author,
    },
  }).replace(/</g, "\\u003c");

  const sidebarProps = {
    tracks: allTracks,
    currentTrack: {
      slug: track.slug,
      title: track.title,
      order: track.order,
      icon: track.icon,
    },
    activeLessonSlug: lesson.slug,
    moduleGroups,
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />

      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
      >
        <Link href="/" className="hover:text-foreground transition-colors">
          Home
        </Link>
        <span aria-hidden>/</span>
        <Link
          href={`/${track.slug}`}
          className="hover:text-foreground transition-colors"
        >
          {track.title}
        </Link>
        <span aria-hidden>/</span>
        <span className="text-foreground font-medium sm:hidden">
          Note {String(lesson.order).padStart(2, "0")}
        </span>
        <span className="text-foreground font-medium hidden sm:inline truncate">
          {lesson.title}
        </span>
      </nav>

      <div className="flex flex-col lg:flex-row gap-8 xl:gap-12 items-start">
        {/* Left Sidebar (Desktop) */}
        <DocsSidebar {...sidebarProps} mode="desktop" />

        {/* Center Reading Pane */}
        <div className="min-w-0 flex-1 max-w-[700px] w-full mx-auto lg:mx-0">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-olive-border bg-olive-pill px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-accent-lime">
                {lesson.module}
              </span>
              {subsectionInfo && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-olive-border/70 bg-card px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-foreground/90">
                  <span className="text-accent-lime">{subsectionInfo.code}</span>
                  <span>{subsectionInfo.title}</span>
                </span>
              )}
              {lesson.level && (
                <span className="inline-flex items-center rounded-md border border-border bg-card px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                  {lesson.level}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-[42px] font-semibold tracking-[-0.03em] leading-[1.08] text-foreground">
              {lesson.title}
            </h1>

            <p className="text-base text-muted-foreground leading-relaxed">
              {lesson.summary}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-muted-foreground pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" aria-hidden />
                <span>{lesson.readingMinutes} min read</span>
              </span>
              <span aria-hidden>·</span>
              <span>
                Updated {formatDate(lesson.updatedAt ?? lesson.publishedAt)}
              </span>
            </div>
          </header>

          {/* Mobile / Tablet On This Page Accordion */}
          <TableOfContents headings={lesson.headings} mode="mobile" />

          {lesson.image && (
            <div className="mt-6 rounded-xl overflow-hidden border border-border bg-panel-inset">
              <img
                src={lesson.image}
                alt={lesson.title}
                className="w-full max-h-[340px] object-cover object-center"
              />
            </div>
          )}

          <div className="my-7 h-px w-full bg-border" />

          <article className="prose max-w-none text-pretty font-sans dark:prose-invert">
            <MDXContent code={lesson.mdx} components={mdxComponents} />
          </article>

          {/* Previous / Next Note Cards */}
          {(previousLesson || nextLesson) && (
            <nav
              aria-label="Lesson pagination"
              className="mt-12 pt-8 border-t border-border"
            >
              <div
                className={
                  previousLesson && nextLesson
                    ? "grid grid-cols-1 sm:grid-cols-2 gap-4"
                    : "grid grid-cols-1"
                }
              >
                {previousLesson && (
                  <Link
                    href={`/${track.slug}/${previousLesson.slug}`}
                    className="group flex flex-col gap-1.5 rounded-xl border border-olive-border bg-olive-surface/75 hover:border-accent-lime/60 p-4 sm:p-5 transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-accent-lime-muted">
                      <ArrowLeft className="size-3.5" aria-hidden />
                      <span>Previous Note</span>
                    </span>
                    <span className="text-sm sm:text-base font-semibold text-foreground">
                      {previousLesson.title}
                    </span>
                  </Link>
                )}

                {nextLesson && (
                  <Link
                    href={`/${track.slug}/${nextLesson.slug}`}
                    className="group flex flex-col items-end text-right gap-1.5 rounded-xl border border-olive-border bg-olive-surface/75 hover:border-accent-lime/60 p-4 sm:p-5 transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-accent-lime-muted">
                      <span>Next Note</span>
                      <ArrowRight className="size-3.5" aria-hidden />
                    </span>
                    <span className="text-sm sm:text-base font-semibold text-foreground">
                      {nextLesson.title}
                    </span>
                  </Link>
                )}
              </div>
            </nav>
          )}

          {/* Mobile Partition Switcher & Note List */}
          <DocsSidebar {...sidebarProps} mode="mobile" />
        </div>

        {/* Right Sidebar: Table of Contents (Desktop) */}
        <TableOfContents headings={lesson.headings} mode="desktop" />
      </div>
    </div>
  );
}
