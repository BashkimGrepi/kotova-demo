import { Eye, Check, X, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PreviewBannerProps {
  proposedCount: number;
  isApplying: boolean;
  onApply: () => void;
  onDiscard: () => void;
  applyDisabled?: boolean;
}

export function PreviewBanner({
  proposedCount,
  isApplying,
  onApply,
  onDiscard,
  applyDisabled = false,
}: PreviewBannerProps) {
  return (
    <section
      aria-label="Optimization preview"
      aria-busy={isApplying}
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

          <p className="text-sm text-blue-800">
            {proposedCount} proposed assignments. The schedule, metrics and
            workloads show the proposed plan.
          </p>

          <p className="text-xs text-blue-700">
            {isApplying
              ? "Saving assignments and refreshing the schedule..."
              : "No changes have been saved."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={onDiscard} disabled={isApplying}>
          <X className="size-4" aria-hidden="true" />
          Discard
        </Button>

        <Button
          onClick={onApply}
          disabled={
            isApplying ||
            proposedCount === 0 ||
            applyDisabled
          }
          className="bg-blue-600 text-white hover:bg-blue-700"
        >
          {isApplying ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}

          {isApplying ? "Applying..." : `Apply ${proposedCount} assignments`}
        </Button>
      </div>
    </section>
  );
}
