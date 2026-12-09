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
        className="w-full max-w-md flex items-center justify-between gap-3 rounded-xl border border-border bg-card/60 hover:bg-card hover:ring-2 hover:ring-muted px-4 py-3 text-sm text-muted-foreground transition-all cursor-pointer"
      >
        <span className="flex items-center gap-2.5 truncate">
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="truncate">Search virtual memory, backpropagation, Big-O...</span>
        </span>
        <kbd className="shrink-0 rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] text-foreground">
          ⌘K
        </kbd>
      </button>

      <SearchCommand open={open} onOpenChange={setOpen} />
    </>
  );
}
