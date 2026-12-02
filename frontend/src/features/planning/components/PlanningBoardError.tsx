import { AlertCircle, RefreshCw, WifiOff } from "lucide-react";

import { ApiError } from "@/api/errors";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface PlanningBoardErrorProps {
  error: unknown;
  onRetry: () => void;
  isRetrying: boolean;
}

export function PlanningBoardError({
  error,
  onRetry,
  isRetrying,
}: PlanningBoardErrorProps) {
  const apiError = error instanceof ApiError ? error : null;

  const isNetworkError = apiError?.code === "NETWORK_ERROR";

  const ErrorIcon = isNetworkError ? WifiOff : AlertCircle;

  const message =
    apiError?.message ??
    "An unexpected error occurred while loading the schedule.";

  return (
    <Card>
      <CardContent className="flex min-h-80 flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-red-50">
          <ErrorIcon className="size-7 text-red-600" aria-hidden="true" />
        </div>

        <div role="alert" className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">
            Unable to load planning board
          </h2>

          <p className="max-w-md text-sm text-slate-600">{message}</p>

          {apiError && (
            <p className="text-xs text-slate-400">
              Error code: {apiError.code}
            </p>
          )}
        </div>

        <Button variant="outline" onClick={onRetry} disabled={isRetrying}>
          <RefreshCw
            className={`size-4 ${isRetrying ? "animate-spin" : ""}`}
            aria-hidden="true"
          />

          {isRetrying ? "Retrying..." : "Try again"}
        </Button>
      </CardContent>
    </Card>
  );
}
