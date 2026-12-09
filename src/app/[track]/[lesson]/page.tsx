/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { MDXContent } from "@content-collections/mdx/react";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { DocsSidebar } from "@/components/docs-sidebar";
import { TableOfContents } from "@/components/table-of-contents";
import { Badge } from "@/components/ui/badge";
import {
  getLesson,
  getLessonsForTrack,
  getLessonStaticParams,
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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <Link
          href="/"
          className="text-xs text-muted-foreground hover:text-foreground border border-border rounded-lg px-2.5 py-1.5 inline-flex items-center gap-1 mb-6"
        >
          <ChevronLeft className="size-3.5" />
          Back to Knowledge Base
        </Link>
        <div className="rounded-xl border border-border bg-card/50 p-10 text-center text-muted-foreground">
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
  const moduleGroups = groupLessonsByModule(trackLessons).map((g) => ({
    module: g.module,
    lessons: g.lessons.map((l) => ({
      slug: l.slug,
      title: l.title,
      order: l.order,
    })),
  }));

  const currentIdx = trackLessons.findIndex((l) => l.slug === lesson.slug);
  const previousLesson = currentIdx > 0 ? trackLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < trackLessons.length - 1
      ? trackLessons[currentIdx + 1]
      : null;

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

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
        {/* Left Sidebar */}
        <DocsSidebar
          tracks={allTracks}
          currentTrack={{
            slug: track.slug,
            title: track.title,
            order: track.order,
            icon: track.icon,
          }}
          activeLessonSlug={lesson.slug}
          moduleGroups={moduleGroups}
        />

        {/* Center Reading Pane */}
        <div className="min-w-0 flex-1 max-w-3xl mx-auto w-full">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground mb-6"
          >
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link
              href={`/${track.slug}`}
              className="hover:text-foreground transition-colors"
            >
              {track.title}
            </Link>
            <span>/</span>
            <span className="text-foreground font-medium truncate">
              {lesson.title}
            </span>
          </nav>

          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono text-[11px]">
                {lesson.module}
              </Badge>
              {lesson.level && (
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {lesson.level}
                </Badge>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-foreground">
              {lesson.title}
            </h1>

            <p className="text-base text-muted-foreground leading-relaxed">
              {lesson.summary}
            </p>

            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted-foreground pt-1">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden />
                {lesson.readingMinutes} min read
              </span>
              <span>·</span>
              <span>
                Updated {formatDate(lesson.updatedAt ?? lesson.publishedAt)}
              </span>
            </div>
          </header>

          {lesson.image && (
            <div className="mt-6 rounded-xl overflow-hidden border border-border bg-muted">
              <img
                src={lesson.image}
                alt={lesson.title}
                className="w-full max-h-[340px] object-cover object-center"
              />
            </div>
          )}

          <div className="my-7 flex w-full items-center">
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

          <article className="prose max-w-none text-pretty font-sans leading-relaxed text-muted-foreground dark:prose-invert">
            <MDXContent code={lesson.mdx} components={mdxComponents} />
          </article>

          {/* Previous / Next Lesson Cards */}
          <nav
            aria-label="Lesson pagination"
            className="mt-14 pt-8 border-t border-border"
          >
            <div className="flex flex-col sm:flex-row justify-between gap-4">
              {previousLesson ? (
                <Link
                  href={`/${track.slug}/${previousLesson.slug}`}
                  className="group flex-1 flex flex-col gap-1 p-4 rounded-xl border border-border bg-card/50 hover:ring-2 hover:ring-muted transition-all"
                >
                  <span className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
                    <ChevronLeft className="size-3.5" />
                    Previous
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {previousLesson.title}
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block flex-1" />
              )}

              {nextLesson ? (
                <Link
                  href={`/${track.slug}/${nextLesson.slug}`}
                  className="group flex-1 flex flex-col gap-1 p-4 rounded-xl border border-border bg-card/50 hover:ring-2 hover:ring-muted transition-all text-right"
                >
                  <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground font-mono">
                    Next
                    <ChevronRight className="size-3.5" />
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {nextLesson.title}
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block flex-1" />
              )}
            </div>
          </nav>
        </div>

        {/* Right Sidebar: Table of Contents */}
        <TableOfContents headings={lesson.headings} />
      </div>
    </div>
  );
}
