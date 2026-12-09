import type { MetadataRoute } from "next";
import { getPublishedLessons, getTracks } from "@/lib/kb";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const tracks = getTracks().map((track) => ({
    url: `${SITE.url}/${track.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const lessons = getPublishedLessons().map((lesson) => ({
    url: `${SITE.url}/${lesson.track}/${lesson.slug}`,
    lastModified: new Date(lesson.updatedAt ?? lesson.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  return [
    {
      url: SITE.url,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...tracks,
    ...lessons,
  ];
}
