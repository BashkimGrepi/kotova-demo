import { AlertTriangle, RefreshCw, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PlanningBoardStatusProps {
  isFetching: boolean;
  isError: boolean;
  isPaused: boolean;
  retryDisabled: boolean;
  onRetry: () => void;
}

export function PlanningBoardStatus({
  isFetching,
  isError,
  isPaused,
  retryDisabled,
  onRetry,
}: PlanningBoardStatusProps) {
  if (isPaused) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
      >
        <WifiOff className="size-4 shrink-0" aria-hidden="true" />
        Waiting for network connection. Showing previously loaded data.
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />

          <div className="space-y-1">
            <p className="text-sm font-medium text-amber-900">
              The schedule could not be refreshed.
            </p>

            <p className="text-xs text-amber-800">
              Showing previously loaded data. Refresh the schedule before
              optimizing.
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={onRetry}
          disabled={retryDisabled || isFetching}
        >
          <RefreshCw
            className={`size-4 ${isFetching ? "animate-spin" : ""}`}
            aria-hidden="true"
          />

          {isFetching ? "Refreshing..." : "Retry"}
        </Button>
      </div>
    );
  }

  if (isFetching) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 text-xs text-slate-500"
      >
        <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
        Refreshing planning board...
      </div>
    );
  }

  return null;
}
