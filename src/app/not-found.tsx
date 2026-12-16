import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-24 text-center space-y-5">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-lime-muted">
        404 · Not Found
      </p>
      <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
        Page not found
      </h1>
      <p className="text-sm text-muted-foreground max-w-md mx-auto">
        The note or partition you requested does not exist or is still a draft.
      </p>
      <div className="pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg border border-olive-border bg-olive-surface px-4 py-2 text-xs font-medium text-accent-lime hover:border-accent-lime/60 transition-colors"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          <span>Back to Knowledge Base</span>
        </Link>
      </div>
    </div>
  );
}
