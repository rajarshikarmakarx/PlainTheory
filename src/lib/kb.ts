import { allLessons, allTracks } from "content-collections";
import { SITE } from "@/lib/site";

export type Track = (typeof allTracks)[number];
export type Lesson = (typeof allLessons)[number];

export type TrackModuleConfig = NonNullable<Track["modules"]>[number];

export interface SubsectionGroup {
  subsection?: string;
  code?: string;
  title?: string;
  lessons: Lesson[];
}

export interface ModuleGroup {
  module: string;
  moduleNumber: number;
  lessons: Lesson[];
  subsections: SubsectionGroup[];
}

function compareRank(a: number, b: number): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function normalizeTrackModules(trackModules?: Track["modules"]): {
  moduleIndex: Map<string, number>;
  moduleNumberMap: Map<string, number>;
  subsectionIndex: Map<string, Map<string, number>>;
} {
  const moduleIndex = new Map<string, number>();
  const moduleNumberMap = new Map<string, number>();
  const subsectionIndex = new Map<string, Map<string, number>>();

  if (!trackModules) {
    return { moduleIndex, moduleNumberMap, subsectionIndex };
  }

  trackModules.forEach((entry, idx) => {
    const name = (typeof entry === "string" ? entry : entry.name).trim();
    if (!name) return;
    if (!moduleIndex.has(name)) {
      moduleIndex.set(name, idx);
    }
    if (
      typeof entry !== "string" &&
      typeof entry.number === "number" &&
      Number.isFinite(entry.number) &&
      entry.number > 0 &&
      !moduleNumberMap.has(name)
    ) {
      moduleNumberMap.set(name, Math.floor(entry.number));
    }
    if (typeof entry !== "string" && entry.subsections?.length) {
      const subMap = subsectionIndex.get(name) ?? new Map<string, number>();
      entry.subsections.forEach((subName, subIdx) => {
        const trimmedSub = subName.trim();
        if (trimmedSub && !subMap.has(trimmedSub)) {
          subMap.set(trimmedSub, subIdx);
        }
      });
      subsectionIndex.set(name, subMap);
    }
  });

  return { moduleIndex, moduleNumberMap, subsectionIndex };
}

function parseModuleNumber(moduleName: string, fallbackNumber: number): number {
  const match = moduleName.match(
    /^(?:Module\s+)?0*(\d+)(?:\s*[.:]\s+|\s+[-–]\s+)/i
  );
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return fallbackNumber;
}

function parseSubsectionLabel(
  rawSubsection: string,
  moduleNumber: number,
  subNumber: number
): { code: string; title: string } {
  const trimmed = rawSubsection.trim();
  const match = trimmed.match(/^(\d+(?:\.\d+)+)(?:\s*[-–:.]\s*|\s+)(.+)$/);
  if (match) {
    return {
      code: match[1],
      title: match[2].trim(),
    };
  }
  return {
    code: `${moduleNumber}.${subNumber}`,
    title: trimmed,
  };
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

export function groupLessonsByModule(
  lessons: Lesson[],
  trackModules?: Track["modules"]
): ModuleGroup[] {
  const { moduleIndex, moduleNumberMap, subsectionIndex } =
    normalizeTrackModules(trackModules);
  const groups = new Map<string, Lesson[]>();
  const sorted = [...lessons].sort((a, b) => a.order - b.order);

  for (const lesson of sorted) {
    const key = lesson.module || "General";
    const list = groups.get(key) ?? [];
    list.push(lesson);
    groups.set(key, list);
  }

  const orderedModules = Array.from(groups.entries())
    .map(([module, items]) => {
      const configRank = moduleIndex.get(module) ?? Infinity;
      const configNum = moduleNumberMap.get(module);
      const explicitRanks = items
        .map((i) => i.moduleOrder)
        .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0);
      const explicitModRank =
        explicitRanks.length > 0 ? Math.min(...explicitRanks) : Infinity;
      const effectiveModRank = Number.isFinite(explicitModRank)
        ? Math.floor(explicitModRank)
        : configNum ?? Infinity;
      const minOrder = items[0]?.order ?? Infinity;
      return { module, items, configRank, effectiveModRank, minOrder };
    })
    .sort(
      (a, b) =>
        compareRank(a.effectiveModRank, b.effectiveModRank) ||
        compareRank(a.configRank, b.configRank) ||
        compareRank(a.minOrder, b.minOrder) ||
        a.module.localeCompare(b.module)
    );

  let nextAutoModNumber = 1;
  return orderedModules.map(({ module, items, effectiveModRank }) => {
    const moduleNumber = Number.isFinite(effectiveModRank)
      ? effectiveModRank
      : parseModuleNumber(module, nextAutoModNumber);
    nextAutoModNumber = Math.max(nextAutoModNumber + 1, moduleNumber + 1);
    const subBuckets = new Map<string, Lesson[]>();

    for (const item of items) {
      const subKey = item.subsection?.trim() || "";
      const list = subBuckets.get(subKey) ?? [];
      list.push(item);
      subBuckets.set(subKey, list);
    }

    const modSubIndex = subsectionIndex.get(module);
    const orderedSubs = Array.from(subBuckets.entries())
      .map(([subKey, subItems]) => {
        const configRank = subKey
          ? modSubIndex?.get(subKey) ?? Infinity
          : Infinity;
        const explicitRanks = subItems
          .map((i) => i.subsectionOrder)
          .filter(
            (v): v is number =>
              typeof v === "number" && Number.isFinite(v) && v > 0
          );
        const explicitSubRank =
          explicitRanks.length > 0 ? Math.min(...explicitRanks) : Infinity;
        const minOrder = subItems[0]?.order ?? Infinity;
        return {
          subKey,
          subItems,
          configRank,
          explicitSubRank,
          minOrder,
        };
      })
      .sort(
        (a, b) =>
          compareRank(a.configRank, b.configRank) ||
          compareRank(a.explicitSubRank, b.explicitSubRank) ||
          compareRank(a.minOrder, b.minOrder) ||
          a.subKey.localeCompare(b.subKey)
      );

    let nextAutoSubNumber = 1;
    const subsections: SubsectionGroup[] = orderedSubs.map(
      ({ subKey, subItems, explicitSubRank }) => {
        if (!subKey) {
          return {
            lessons: subItems,
          };
        }
        const subNumber = Number.isFinite(explicitSubRank)
          ? Math.floor(explicitSubRank)
          : nextAutoSubNumber;
        nextAutoSubNumber = Math.max(nextAutoSubNumber + 1, subNumber + 1);

        const { code, title } = parseSubsectionLabel(
          subKey,
          moduleNumber,
          subNumber
        );
        return {
          subsection: subKey,
          code,
          title,
          lessons: subItems,
        };
      }
    );

    return {
      module,
      moduleNumber,
      lessons: orderedSubs.flatMap((s) => s.subItems),
      subsections,
    };
  });
}

export function getLessonSubsectionInfo(
  moduleGroups: ModuleGroup[],
  lessonSlug: string
): { code: string; title: string } | undefined {
  for (const group of moduleGroups) {
    for (const sub of group.subsections) {
      if (
        sub.code &&
        sub.title &&
        sub.lessons.some((l) => l.slug === lessonSlug)
      ) {
        return { code: sub.code, title: sub.title };
      }
    }
  }
  return undefined;
}

export function getTrackTopicTags(trackSlug: string): string[] {
  const track = getTrackBySlug(trackSlug);
  const lessons = getLessonsForTrack(trackSlug);
  return groupLessonsByModule(lessons, track?.modules).map((g) => g.module);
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
