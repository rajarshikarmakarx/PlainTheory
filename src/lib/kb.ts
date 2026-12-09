import { allLessons, allTracks } from "content-collections";
import { SITE } from "@/lib/site";

export type Track = (typeof allTracks)[number];
export type Lesson = (typeof allLessons)[number];

export interface ModuleGroup {
  module: string;
  lessons: Lesson[];
}

export function getTracks(): Track[] {
  return [...allTracks].sort((a, b) => a.order - b.order);
}

export function getTrackBySlug(slug: string): Track | undefined {
  return allTracks.find((t) => t.slug === slug);
}

export function getPublishedLessons(): Lesson[] {
  return allLessons.filter((lesson) => !lesson.draft);
}

export function getLessonsForTrack(trackSlug: string): Lesson[] {
  return getPublishedLessons()
    .filter((lesson) => lesson.track === trackSlug)
    .sort((a, b) => a.order - b.order);
}

export function getLesson(trackSlug: string, lessonSlug: string): Lesson | undefined {
  return getPublishedLessons().find(
    (lesson) => lesson.track === trackSlug && lesson.slug === lessonSlug
  );
}

export function groupLessonsByModule(lessons: Lesson[]): ModuleGroup[] {
  const groups = new Map<string, Lesson[]>();
  const sorted = [...lessons].sort((a, b) => a.order - b.order);

  for (const lesson of sorted) {
    const key = lesson.module || "General";
    const list = groups.get(key) ?? [];
    list.push(lesson);
    groups.set(key, list);
  }

  return Array.from(groups.entries()).map(([module, items]) => ({
    module,
    lessons: items,
  }));
}

export function getTrackTopicTags(trackSlug: string): string[] {
  const lessons = getLessonsForTrack(trackSlug);
  const seen = new Set<string>();
  for (const lesson of lessons) {
    if (lesson.module) seen.add(lesson.module);
  }
  return Array.from(seen);
}

export function getTrackStaticParams(): { track: string }[] {
  const tracks = getTracks();
  if (tracks.length === 0) {
    return [{ track: "_" }];
  }
  return tracks.map((track) => ({ track: track.slug }));
}

export function getLessonStaticParams(): { track: string; lesson: string }[] {
  const published = getPublishedLessons();
  if (published.length === 0) {
    // Next.js `output: "export"` fails if generateStaticParams() returns []
    return [{ track: "_", lesson: "_" }];
  }
  return published.map((lesson) => ({
    track: lesson.track,
    lesson: lesson.slug,
  }));
}

export function resolveSiteImageUrl(image: string): string {
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }
  const normalized = image.startsWith("/") ? image : `/${image}`;
  return `${SITE.url}${normalized}`;
}
