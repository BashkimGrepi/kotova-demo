import { AlertCircle, RefreshCw } from "lucide-react";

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
  const message =
    error instanceof ApiError ? error.message : "An unexpected error occurred.";

  return (
    <Card>
      <CardContent className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
        <AlertCircle className="size-10 text-red-500" aria-hidden="true" />

        <div role="alert">
          <h2 className="text-lg font-semibold text-slate-900">
            Unable to load planning board
          </h2>

          <p className="mt-2 text-sm text-slate-600">{message}</p>
        </div>

        <Button variant="outline" onClick={onRetry} disabled={isRetrying}>
          <RefreshCw className={`size-4 ${isRetrying ? "animate-spin" : ""}`} />

          {isRetrying ? "Retrying..." : "Try again"}
        </Button>
      </CardContent>
    </Card>
  );
}
