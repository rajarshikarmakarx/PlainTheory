"use client";

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

const CodeFigureContext = createContext<{ hasFigcaption: boolean }>({
  hasFigcaption: false,
});

type FigureProps = ComponentProps<"figure"> & {
  "data-rehype-pretty-code-figure"?: string;
};

export function CodeFigure({ className, children, ...props }: FigureProps) {
  const hasFigcaption = Children.toArray(children).some(
    (child) =>
      isValidElement(child) &&
      typeof child.props === "object" &&
      child.props !== null &&
      "data-rehype-pretty-code-title" in child.props
  );

  return (
    <CodeFigureContext.Provider value={{ hasFigcaption }}>
      <figure
        {...props}
        className={cn(
          "not-prose relative my-6 rounded-xl overflow-hidden border border-border bg-panel-inset",
          className
        )}
      >
        {children}
      </figure>
    </CodeFigureContext.Provider>
  );
}

type CodeBlockProps = ComponentProps<"pre"> & {
  "data-language"?: string;
};

export function CodeBlock({ children, className, ...props }: CodeBlockProps) {
  const { hasFigcaption } = useContext(CodeFigureContext);
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);
  const language = props["data-language"] || "code";

  const handleCopy = async () => {
    const code = preRef.current?.textContent || "";
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.error("Failed to copy code:", error);
    }
  };

  const copyButton = (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
      aria-label="Copy code"
    >
      {copied ? (
        <Check className="size-3.5 text-accent-lime" />
      ) : (
        <Copy className="size-3.5" />
      )}
    </button>
  );

  return (
    <div className="group">
      {hasFigcaption ? (
        <div className="absolute right-2.5 top-1.5 z-10">{copyButton}</div>
      ) : (
        <div className="flex items-center justify-between h-9 px-4 border-b border-border bg-muted/40">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            {language}
          </span>
          {copyButton}
        </div>
      )}
      <pre
        ref={preRef}
        {...props}
        className={cn("overflow-x-auto m-0! p-4 font-mono text-[13px]", className)}
      >
        {children}
      </pre>
    </div>
  );
}
