"use client";

import { useEffect, useId, useState } from "react";
import { useTheme } from "next-themes";
import { Check, Code2, Copy, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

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
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: resolvedTheme === "dark" ? "dark" : "neutral",
          securityLevel: "loose",
          fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif",
        });

        const renderId = `mermaid-${id}-${resolvedTheme === "dark" ? "d" : "l"}`;
        const { svg: renderedSvg } = await mermaid.render(renderId, chart);
        if (!cancelled) {
          setSvg(renderedSvg);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render diagram");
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
    <div className="not-prose my-6 rounded-xl border border-border bg-card/60 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-xs font-mono text-muted-foreground">mermaid</span>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowSource((prev) => !prev)}
            className="h-7 px-2 text-xs font-mono cursor-pointer"
          >
            {showSource ? (
              <>
                <Eye className="size-3.5 mr-1" />
                Diagram
              </>
            ) : (
              <>
                <Code2 className="size-3.5 mr-1" />
                Source
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleCopy}
            className="size-7 cursor-pointer"
            aria-label="Copy mermaid source"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          </Button>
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
          className="p-5 overflow-x-auto flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="p-6 text-center text-xs font-mono text-muted-foreground">
          Rendering diagram...
        </div>
      )}
    </div>
  );
}
