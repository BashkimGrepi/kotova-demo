import { AlertCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

import { getPlanningErrorFeedback } from "../utils/planningErrorFeedback";

interface PlanningBoardErrorProps {
  error: unknown;
  onRetry: () => void;
  isRetrying?: boolean;
}

export function PlanningBoardError({
  error,
  onRetry,
  isRetrying = false,
}: PlanningBoardErrorProps) {
  const feedback = getPlanningErrorFeedback(error);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border bg-white p-8">
      <AlertCircle className="mb-5 h-9 w-9 text-red-500" aria-hidden="true" />

      <div role="alert" className="max-w-md space-y-2 text-center">
        <h2 className="text-lg font-semibold text-slate-900">
          {feedback.title}
        </h2>

        <p className="text-sm leading-relaxed text-slate-500">
          {feedback.description}
        </p>
      </div>

      <Button className="mt-6" onClick={onRetry} disabled={isRetrying}>
        <RefreshCw
          className={`mr-2 h-4 w-4 ${isRetrying ? "animate-spin" : ""}`}
          aria-hidden="true"
        />

        {isRetrying ? "Retrying..." : "Try again"}
      </Button>
    </div>
  );
}
