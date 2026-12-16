import { cn } from "@/lib/utils";

/**
 * Technical vector diagram showing a raw feature distribution standardized to
 * zero mean and unit variance, used in the Home hero "Start Here" card.
 */
export function StartHereIllustration({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/80 bg-panel-inset bg-dot-grid px-4 pt-5 pb-3.5",
        className
      )}
    >
      <svg
        viewBox="0 0 320 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="standardized-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.24" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Left: Raw Feature bell curve */}
        <g className="text-muted-foreground">
          <line
            x1="14"
            y1="94"
            x2="130"
            y2="94"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
          <line
            x1="72"
            y1="14"
            x2="72"
            y2="94"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path
            d="M 16 92 C 38 90, 52 24, 72 24 C 92 24, 106 90, 128 92"
            stroke="currentColor"
            strokeOpacity="0.7"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="72" cy="24" r="2.75" fill="currentColor" fillOpacity="0.85" />
        </g>

        {/* Center arrow */}
        <g className="text-accent-lime-muted">
          <line
            x1="146"
            y1="58"
            x2="171"
            y2="58"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M 166 53 L 172 58 L 166 63"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Right: Standardized bell curve */}
        <g className="text-accent-lime">
          <line
            x1="190"
            y1="94"
            x2="306"
            y2="94"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1"
          />
          <line
            x1="248"
            y1="14"
            x2="248"
            y2="94"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path
            d="M 192 93 C 220 93, 230 22, 248 22 C 266 22, 276 93, 304 93 Z"
            fill="url(#standardized-fill)"
          />
          <path
            d="M 192 93 C 220 93, 230 22, 248 22 C 266 22, 276 93, 304 93"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="248" cy="22" r="6" fill="currentColor" fillOpacity="0.18" />
          <circle cx="248" cy="22" r="2.75" fill="currentColor" />
        </g>
      </svg>

      <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em]">
        <span className="text-muted-foreground">01 / Raw Feature</span>
        <span className="text-accent-lime">02 / Standardized</span>
      </div>
    </div>
  );
}

/**
 * Bespoke wireframe SVG diagram for each Computer Science subject track.
 */
export function TrackIllustration({
  slug,
  active = false,
  className,
}: {
  slug: string;
  active?: boolean;
  className?: string;
}) {
  const strokeTone = active
    ? "text-accent-lime"
    : "text-muted-foreground/70";

  if (slug === "ml") {
    return (
      <svg
        viewBox="0 0 180 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("w-full h-full", strokeTone, className)}
        aria-hidden="true"
      >
        <g transform="rotate(-14 96 66)">
          <ellipse
            cx="96"
            cy="66"
            rx="56"
            ry="32"
            stroke="currentColor"
            strokeOpacity={active ? "0.38" : "0.28"}
            strokeWidth="1.15"
          />
          <ellipse
            cx="96"
            cy="66"
            rx="44"
            ry="24.5"
            stroke="currentColor"
            strokeOpacity={active ? "0.48" : "0.34"}
            strokeWidth="1.15"
          />
          <ellipse
            cx="96"
            cy="66"
            rx="32"
            ry="17.5"
            stroke="currentColor"
            strokeOpacity={active ? "0.58" : "0.42"}
            strokeWidth="1.15"
          />
          <ellipse
            cx="96"
            cy="66"
            rx="20"
            ry="10.8"
            stroke="currentColor"
            strokeOpacity={active ? "0.68" : "0.5"}
            strokeWidth="1.15"
          />
          <ellipse
            cx="96"
            cy="66"
            rx="9"
            ry="4.8"
            stroke="currentColor"
            strokeOpacity={active ? "0.8" : "0.6"}
            strokeWidth="1.15"
          />
        </g>
        {/* Gradient descent trajectory */}
        <path
          d="M 46 20 C 66 28, 70 42, 79 48 C 87 54, 92 60, 96 66"
          stroke="currentColor"
          strokeWidth={active ? "1.9" : "1.5"}
          strokeLinecap="round"
        />
        <circle
          cx="96"
          cy="66"
          r="5"
          fill="currentColor"
          fillOpacity={active ? "0.22" : "0.14"}
        />
        <circle cx="96" cy="66" r="2.6" fill="currentColor" />
      </svg>
    );
  }

  if (slug === "os") {
    return (
      <svg
        viewBox="0 0 180 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("w-full h-full", strokeTone, className)}
        aria-hidden="true"
      >
        {/* Left traces */}
        <path
          d="M 22 40 H 44 C 50 40, 52 46, 58 46 H 66"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M 22 60 H 66"
          stroke="currentColor"
          strokeOpacity="0.75"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M 22 80 H 44 C 50 80, 52 74, 58 74 H 66"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.35"
          strokeLinecap="round"
        />

        {/* Right traces */}
        <path
          d="M 114 46 H 122 C 128 46, 130 40, 136 40 H 158"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M 114 60 H 158"
          stroke="currentColor"
          strokeOpacity="0.75"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M 114 74 H 122 C 128 74, 130 80, 136 80 H 158"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.35"
          strokeLinecap="round"
        />

        {/* CPU die */}
        <rect
          x="66"
          y="33"
          width="48"
          height="54"
          rx="6"
          stroke="currentColor"
          strokeOpacity="0.8"
          strokeWidth="1.4"
        />
        <rect
          x="77"
          y="45"
          width="26"
          height="30"
          rx="3"
          stroke="currentColor"
          strokeOpacity="0.5"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  if (slug === "dsa") {
    return (
      <svg
        viewBox="0 0 180 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("w-full h-full", strokeTone, className)}
        aria-hidden="true"
      >
        {/* Edges */}
        <g stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.35">
          <line x1="90" y1="26" x2="54" y2="58" />
          <line x1="90" y1="26" x2="126" y2="58" />
          <line x1="54" y1="58" x2="34" y2="92" />
          <line x1="54" y1="58" x2="72" y2="92" />
          <line x1="126" y1="58" x2="108" y2="92" />
          <line x1="126" y1="58" x2="146" y2="92" />
        </g>
        {/* Nodes */}
        {[
          [90, 26],
          [54, 58],
          [126, 58],
          [34, 92],
          [72, 92],
          [108, 92],
          [146, 92],
        ].map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="4.2"
            fill="var(--panel-inset)"
            stroke="currentColor"
            strokeOpacity="0.85"
            strokeWidth="1.4"
          />
        ))}
      </svg>
    );
  }

  // Deep Learning / default neural network layers
  const layers = [
    [40, 78],
    [22, 47, 73, 98],
    [22, 47, 73, 98],
    [40, 78],
  ];
  const xCoords = [32, 70, 110, 148];

  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-full h-full", strokeTone, className)}
      aria-hidden="true"
    >
      {/* Inter-layer connections */}
      <g stroke="currentColor" strokeOpacity="0.34" strokeWidth="1">
        {layers.slice(0, -1).map((layer, lIdx) =>
          layer.map((y1, i) =>
            layers[lIdx + 1].map((y2, j) => (
              <line
                key={`${lIdx}-${i}-${j}`}
                x1={xCoords[lIdx]}
                y1={y1}
                x2={xCoords[lIdx + 1]}
                y2={y2}
              />
            ))
          )
        )}
      </g>
      {/* Layer nodes */}
      {layers.map((layer, lIdx) =>
        layer.map((cy, nIdx) => (
          <circle
            key={`${lIdx}-${nIdx}`}
            cx={xCoords[lIdx]}
            cy={cy}
            r="4.2"
            fill="var(--panel-inset)"
            stroke="currentColor"
            strokeOpacity="0.8"
            strokeWidth="1.35"
          />
        ))
      )}
    </svg>
  );
}
