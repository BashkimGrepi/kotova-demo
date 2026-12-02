import { Eye, X } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PreviewBannerProps {
  proposedCount: number;
  onDiscard: () => void;
}

export function PreviewBanner({
  proposedCount,
  onDiscard,
}: PreviewBannerProps) {
  return (
    <section
      aria-label="Optimization preview"
      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-blue-200 bg-blue-50 p-4"
    >
      <div className="flex items-start gap-3">
        <Eye
          className="mt-0.5 size-5 shrink-0 text-blue-600"
          aria-hidden="true"
        />

        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-blue-900">
            Optimization preview
          </h2>

          <p className="text-sm text-blue-700">
            {proposedCount} proposed{" "}
            {proposedCount === 1 ? "assignment" : "assignments"}. The schedule,
            metrics and workloads show the proposed plan.
          </p>

          <p className="text-xs text-slate-600">No changes have been saved.</p>
        </div>
      </div>

      <Button type="button" variant="outline" onClick={onDiscard}>
        <X className="size-4" aria-hidden="true" />
        Discard preview
      </Button>
    </section>
  );
}
