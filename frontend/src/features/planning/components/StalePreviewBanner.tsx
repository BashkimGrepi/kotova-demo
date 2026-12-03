import { Button } from "@/components/ui/button";

interface StalePreviewBannerProps {
  onDismiss: () => void;
  disabled: boolean;
}

export function StalePreviewBanner({
  onDismiss,
  disabled,
}: StalePreviewBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4"
    >
      <div>
        <p className="text-sm font-medium text-amber-900">
          Optimization preview expired
        </p>

        <p className="text-sm text-amber-700">
          The planning data has changed. Discard the previous result before
          running optimization again.
        </p>
      </div>

      <Button variant="outline" onClick={onDismiss} disabled={disabled}>
        Dismiss
      </Button>
    </div>
  );
}
