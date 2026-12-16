import { Callout } from "@/components/mdx/callout";
import { CodeBlock, CodeFigure } from "@/components/mdx/code-block";
import { MediaContainer } from "@/components/mdx/media-container";
import { MermaidDiagram } from "@/components/mdx/mermaid-diagram";
import type { ComponentProps, ReactNode } from "react";

type FigureProps = ComponentProps<"figure"> & {
  "data-rehype-pretty-code-figure"?: string;
};

type FigcaptionProps = ComponentProps<"figcaption"> & {
  "data-rehype-pretty-code-title"?: string;
  "data-language"?: string;
};

type CodeProps = ComponentProps<"code"> & {
  "data-language"?: string;
  "data-theme"?: string;
};

export const mdxComponents = {
  MediaContainer,
  MermaidDiagram,
  Callout,
  Center: ({ children }: { children: ReactNode }) => (
    <div className="my-6 flex flex-col items-center text-center">{children}</div>
  ),
  img: ({ className, alt, ...props }: ComponentProps<"img">) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      alt={alt ?? ""}
      loading="lazy"
      decoding="async"
      className={`mx-auto block my-6 max-h-[480px] w-auto max-w-full rounded-xl border border-border ${className ?? ""}`}
    />
  ),
  figure: ({ className, ...props }: FigureProps) => {
    if (props["data-rehype-pretty-code-figure"] !== undefined) {
      return <CodeFigure {...props} className={className} />;
    }
    return <figure {...props} className={className} />;
  },
  figcaption: ({ className, children, ...props }: FigcaptionProps) => {
    if (props["data-rehype-pretty-code-title"] !== undefined) {
      const lang = props["data-language"];
      return (
        <figcaption
          {...props}
          className={`flex items-center justify-between h-9 px-4 pr-11 text-[11px] font-mono font-medium border-b border-border bg-muted/40 text-foreground ${className ?? ""}`}
        >
          <span className="truncate">{children}</span>
          {lang && (
            <span className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground shrink-0 ml-3">
              {lang}
            </span>
          )}
        </figcaption>
      );
    }
    return (
      <figcaption {...props} className={className}>
        {children}
      </figcaption>
    );
  },
  pre: (props: ComponentProps<"pre">) => <CodeBlock {...props} />,
  hr: (props: ComponentProps<"hr">) => (
    <div className="my-10 flex w-full items-center" {...props}>
      <div className="flex-1 h-px bg-border" />
    </div>
  ),
  table: (props: ComponentProps<"table">) => (
    <div className="my-6 border border-border rounded-xl overflow-hidden bg-panel-inset">
      <div className="w-full overflow-x-auto">
        <table
          className="m-0! w-full min-w-full border-separate border-spacing-0"
          {...props}
        />
      </div>
    </div>
  ),
  code: ({ children, ...props }: CodeProps) => {
    if (props["data-language"] || props["data-theme"]) {
      return <code {...props}>{children}</code>;
    }
    return (
      <code
        className="px-1.5 py-0.5 rounded-md border border-border bg-muted/70 text-[13px] font-mono text-foreground/90"
        {...props}
      >
        {children}
      </code>
    );
  },
} as const;
