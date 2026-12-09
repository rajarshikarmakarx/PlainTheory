"use client";

import { useState, useRef, type ComponentProps } from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CodeBlockProps = ComponentProps<"pre"> & {
  "data-language"?: string;
};

export function CodeBlock({ children, className, ...props }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);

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

  return (
    <div className="group relative">
      <Button
        type="button"
        onClick={handleCopy}
        variant="outline"
        size="icon"
        className="absolute right-3 top-2.5 z-10 size-7 rounded-md border border-border bg-background/90 text-foreground opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity shadow-none cursor-pointer"
        aria-label="Copy code"
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
      <pre
        ref={preRef}
        {...props}
        className={cn("overflow-x-auto m-0!", className)}
      >
        {children}
      </pre>
    </div>
  );
}
