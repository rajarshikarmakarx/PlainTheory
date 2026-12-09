/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { HomeSearchTrigger } from "@/components/home-search-trigger";
import { TrackIcon } from "@/components/track-icon";
import { Badge } from "@/components/ui/badge";
import {
  getLessonsForTrack,
  getTracks,
  getTrackTopicTags,
} from "@/lib/kb";
import { SITE } from "@/lib/site";

export default function HomePage() {
  const tracks = getTracks();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-14">
      {/* Minimal Hero */}
      <section className="space-y-6 max-w-2xl">
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.1] text-foreground">
          {SITE.tagline}
        </h1>

        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
          A student-built, structured archive of systems, algorithms, and machine
          learning derivations — written from ground-up axioms, formulas, and code.
          Curated by{" "}
          <a
            href={SITE.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground transition-colors"
          >
            {SITE.author}
          </a>
          .
        </p>

        <div className="pt-1">
          <HomeSearchTrigger />
        </div>
      </section>

      {/* Hairline Divider */}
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

      {/* Explore by Section */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              Explore by Section
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Each subject is organized sequentially by modules, from core primitives to proofs.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tracks.map((track) => {
            const lessons = getLessonsForTrack(track.slug);
            const topicTags = getTrackTopicTags(track.slug);

            return (
              <Link
                key={track.slug}
                href={`/${track.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card/50 overflow-hidden hover:ring-2 hover:ring-muted transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {track.image && (
                  <div className="relative w-full h-40 shrink-0 overflow-hidden border-b border-border bg-muted/40">
                    <img
                      src={track.image}
                      alt={track.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03] dark:invert dark:hue-rotate-180 dark:brightness-90 dark:contrast-110"
                    />
                  </div>
                )}

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                          <TrackIcon name={track.icon} className="size-4" />
                        </span>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {String(track.order).padStart(2, "0")}.
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {track.level}
                        </Badge>
                        <ArrowUpRight
                          className="size-4 text-muted-foreground opacity-0 -translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 transition-all duration-200"
                          aria-hidden
                        />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold tracking-tight text-foreground">
                        {track.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed mt-1.5">
                        {track.summary}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
                    <div className="flex flex-wrap gap-1.5">
                      {topicTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
