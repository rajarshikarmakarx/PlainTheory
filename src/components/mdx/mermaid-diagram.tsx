"use client";

import { useEffect, useId, useState } from "react";
import { useTheme } from "next-themes";
import { Check, Code2, Copy, Eye } from "lucide-react";

interface MermaidApi {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, text: string) => Promise<{ svg: string }>;
}

declare global {
  interface Window {
    mermaid?: MermaidApi;
  }
}

let mermaidLoaderPromise: Promise<MermaidApi> | null = null;

function loadMermaid(): Promise<MermaidApi> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Mermaid requires a browser environment"));
  }
  if (window.mermaid) {
    return Promise.resolve(window.mermaid);
  }
  if (!mermaidLoaderPromise) {
    mermaidLoaderPromise = new Promise<MermaidApi>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-mermaid-vendor="true"]'
      );
      if (existing) {
        existing.addEventListener("load", () => {
          if (window.mermaid) resolve(window.mermaid);
          else reject(new Error("Mermaid failed to initialize"));
        });
        existing.addEventListener("error", () =>
          reject(new Error("Failed to load Mermaid script"))
        );
        return;
      }

      const script = document.createElement("script");
      script.src = "/vendor/mermaid.min.js";
      script.async = true;
      script.dataset.mermaidVendor = "true";
      script.onload = () => {
        if (window.mermaid) resolve(window.mermaid);
        else reject(new Error("Mermaid global not available"));
      };
      script.onerror = () =>
        reject(new Error("Failed to load /vendor/mermaid.min.js"));
      document.head.appendChild(script);
    });
  }
  return mermaidLoaderPromise;
}

export function MermaidDiagram({ chart }: { chart: string }) {
  const id = useId().replace(/:/g, "");
  const { resolvedTheme } = useTheme();
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [showSource, setShowSource] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderChart() {
      try {
        const mermaid = await loadMermaid();
        const isDark = resolvedTheme !== "light";
        mermaid.initialize({
          startOnLoad: false,
          theme: "base",
          themeVariables: isDark
            ? {
                darkMode: true,
                background: "#0e100e",
                primaryColor: "#1b2413",
                primaryTextColor: "#f0f2ed",
                primaryBorderColor: "#465c26",
                secondaryColor: "#171a16",
                secondaryTextColor: "#d9ddd4",
                secondaryBorderColor: "#2d332a",
                tertiaryColor: "#171a16",
                tertiaryTextColor: "#d9ddd4",
                tertiaryBorderColor: "#2d332a",
                lineColor: "#5e6858",
                textColor: "#e6e9e2",
                mainBkg: "#1b2413",
                nodeBorder: "#465c26",
                clusterBkg: "#141713",
                clusterBorder: "#2a2f27",
                edgeLabelBackground: "#111311",
              }
            : {
                darkMode: false,
                background: "#f4f6f0",
                primaryColor: "#eaf2d2",
                primaryTextColor: "#141712",
                primaryBorderColor: "#9ab55c",
                secondaryColor: "#ffffff",
                secondaryTextColor: "#141712",
                secondaryBorderColor: "#d5dacd",
                tertiaryColor: "#ffffff",
                tertiaryTextColor: "#141712",
                tertiaryBorderColor: "#d5dacd",
                lineColor: "#6d7668",
                textColor: "#141712",
                mainBkg: "#eaf2d2",
                nodeBorder: "#9ab55c",
                clusterBkg: "#f7f8f4",
                clusterBorder: "#d5dacd",
                edgeLabelBackground: "#fafaf7",
              },
          securityLevel: "loose",
          fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif",
        });

        const renderId = `mermaid-${id}-${isDark ? "d" : "l"}`;
        const { svg: renderedSvg } = await mermaid.render(renderId, chart);
        if (!cancelled) {
          setSvg(renderedSvg);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to render diagram"
          );
        }
      }
    }

    void renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart, id, resolvedTheme]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(chart);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard failures
    }
  };

  return (
    <div className="not-prose my-6 rounded-xl border border-border bg-panel-inset overflow-hidden">
      <div className="flex items-center justify-between h-9 px-4 border-b border-border bg-muted/40">
        <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-muted-foreground">
          Mermaid
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowSource((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-7 px-2 rounded-md text-xs font-mono text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          >
            {showSource ? (
              <>
                <Eye className="size-3.5" aria-hidden />
                <span>Diagram</span>
              </>
            ) : (
              <>
                <Code2 className="size-3.5" aria-hidden />
                <span>Source</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
            aria-label="Copy mermaid source"
          >
            {copied ? (
              <Check className="size-3.5 text-accent-lime" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </button>
        </div>
      </div>

      {showSource ? (
        <pre className="p-4 overflow-x-auto text-xs font-mono leading-relaxed text-foreground m-0!">
          <code>{chart}</code>
        </pre>
      ) : error ? (
        <div className="p-4 space-y-2">
          <p className="text-xs text-destructive font-mono">{error}</p>
          <pre className="p-3 rounded-lg bg-muted/50 overflow-x-auto text-xs font-mono text-muted-foreground m-0!">
            <code>{chart}</code>
          </pre>
        </div>
      ) : svg ? (
        <div
          className="p-5 sm:p-6 bg-dot-grid overflow-x-auto flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="p-6 bg-dot-grid text-center text-xs font-mono text-muted-foreground">
          Rendering diagram...
        </div>
      )}
    </div>
  );
}
