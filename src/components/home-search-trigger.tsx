"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { SearchCommand } from "@/components/search-command";

export function HomeSearchTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full max-w-md h-11 flex items-center justify-between gap-3 rounded-xl border border-border bg-card/85 hover:bg-card hover:border-olive-border px-3.5 text-sm text-muted-foreground transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2.5 truncate">
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="truncate">Search notes</span>
        </span>
        <kbd className="hidden sm:inline-flex shrink-0 rounded-md border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          ⌘ K
        </kbd>
      </button>

      <SearchCommand open={open} onOpenChange={setOpen} />
    </>
  );
}
