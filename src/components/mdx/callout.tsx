import { AlertTriangle, Info, Lightbulb } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type CalloutType = "note" | "tip" | "warning";

const CALLOUT_STYLES: Record<CalloutType, { label: string; icon: typeof Info; border: string }> = {
  note: {
    label: "Note",
    icon: Info,
    border: "border-foreground/30 bg-muted/40",
  },
  tip: {
    label: "First Principle",
    icon: Lightbulb,
    border: "border-foreground/40 bg-muted/50",
  },
  warning: {
    label: "Warning",
    icon: AlertTriangle,
    border: "border-amber-500/60 bg-amber-500/5",
  },
};

export function Callout({
  type = "note",
  title,
  children,
}: {
  type?: CalloutType;
  title?: string;
  children: ReactNode;
}) {
  const cfg = CALLOUT_STYLES[type] ?? CALLOUT_STYLES.note;
  const Icon = cfg.icon;

  return (
    <div className={cn("my-6 rounded-xl border border-border border-l-2 p-4 text-sm", cfg.border)}>
      <div className="flex items-center gap-2 font-semibold text-foreground mb-1.5">
        <Icon className="size-4 shrink-0" aria-hidden />
        <span>{title || cfg.label}</span>
      </div>
      <div className="text-muted-foreground [&>p]:m-0!">{children}</div>
    </div>
  );
}
