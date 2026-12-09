import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        404 · Not Found
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Page not found
      </h1>
      <p className="text-sm text-muted-foreground">
        The note or partition you requested does not exist or is still a draft.
      </p>
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2 text-xs font-medium text-foreground hover:bg-accent transition-colors"
        >
          <ChevronLeft className="size-3.5" />
          Back to Knowledge Base
        </Link>
      </div>
    </div>
  );
}
