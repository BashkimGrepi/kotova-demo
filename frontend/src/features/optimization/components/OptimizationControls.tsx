import {
  Sparkles,
  LoaderCircle,
  AlertCircle,
  Info,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { ApiError } from "@/api/errors";

import type { OptimizationResponse } from "../types/optimization";

import { getSolverStatusInfo } from "../utils/solverStatus";
import type { ShiftResponse } from "@/features/planning/types/planning";

import { OptimizationSummary } from "./OptimizationSummary";

import { UnfilledShifts } from "./UnfilledShifts";

interface OptimizationControlsProps {
  openSlots: number;
  isOptimizing: boolean;
  disabled: boolean;
  error: ApiError | null;
  result: OptimizationResponse | null;
  isPreviewMode: boolean;
  shifts: readonly ShiftResponse[];
  onRun: () => void;
}

const toneStyles = {
  success: "border-green-200 bg-green-50 text-green-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  error: "border-red-200 bg-red-50 text-red-700",
  neutral: "border-slate-200 bg-slate-50 text-slate-600",
};

export function OptimizationControls({
  openSlots,
  isOptimizing,
  disabled,
  error,
  result,
  isPreviewMode,
  shifts,
  onRun,
}: OptimizationControlsProps) {
  const statusInfo = result ? getSolverStatusInfo(result.solver_status) : null;

  const isRunDisabled = disabled || isOptimizing || openSlots <= 0 || isPreviewMode;

  const hasValidSolution =
    result?.solver_status === "OPTIMAL" || result?.solver_status === "FEASIBLE";

  const canShowSummary =
    !isOptimizing &&
    !error &&
    result !== null &&
    result !== undefined &&
    hasValidSolution;
  
  const hasShifts = shifts.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-5 text-blue-600" aria-hidden="true" />
          Optimization assistant
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5">
        <div>
          <p className="text-sm text-slate-500">
            {isPreviewMode ? `Preview active ` : "Open employee slots"}
          </p>

          <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">
            {openSlots}
          </p>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          Generate employee assignments based on availability, required skills
          and weekly working hour limits.
        </p>

        {openSlots === 0 && !isPreviewMode && (
          <div
            role="status"
            className={`rounded-lg border p-3 text-sm ${
              hasShifts
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-slate-50 text-slate-600"
            }`}
          >
            {hasShifts
              ? "No open employee slots to optimize."
              : "No shifts scheduled for this week."}
          </div>
        )}

        {isOptimizing && (
          <div role="status" className="space-y-2 rounded-lg bg-blue-50 p-3">
            <div className="flex items-center gap-2 text-sm font-medium text-blue-700">
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Optimizing weekly schedule...
            </div>

            <p className="text-xs leading-relaxed text-blue-600">
              Analyzing employee availability and scheduling constraints.
            </p>
          </div>
        )}

        {error && !isOptimizing && (
          <div
            role="alert"
            className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-red-700">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              Optimization failed
            </div>

            <p className="text-xs leading-relaxed text-red-600">
              {error.message}
            </p>
          </div>
        )}

        {result && statusInfo && !isOptimizing && (
          <div
            role="status"
            className={`space-y-2 rounded-lg border p-3 ${toneStyles[statusInfo.tone]}`}
          >
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />

              <p className="text-sm font-medium">{statusInfo.title}</p>
            </div>

            <p className="text-xs leading-relaxed">{statusInfo.message}</p>

            <div className="space-y-1 border-t border-current/10 pt-2 text-xs">
              <p>{result.proposed_assignments.length} proposed assignments</p>

              <p>
                Execution time: {result.execution_time_seconds.toFixed(2)} s
              </p>
            </div>

            <p className="text-xs font-medium">No changes have been saved.</p>
          </div>
        )}
        {canShowSummary && result && (
          <div className="space-y-4 border-t border-slate-200 pt-4">
            <OptimizationSummary result={result} />

            <div className="border-t border-slate-200 pt-4">
              <UnfilledShifts
                unfilledShifts={result.unfilled_shifts}
                shifts={shifts}
                remainingOpenSlots={result.metrics.after.open_slots}
              />
            </div>
          </div>
        )}

        {!isOptimizing &&
          !error &&
          result?.solver_status === "NO_CANDIDATES" && (
            <div className="border-t border-slate-200 pt-4">
              <UnfilledShifts
                unfilledShifts={result.unfilled_shifts}
                shifts={shifts}
                remainingOpenSlots={result.metrics.before.open_slots}
              />
            </div>
          )}

        <Button
          type="button"
          disabled={isRunDisabled}
          className="w-full bg-blue-600 hover:bg-blue-700"
          onClick={onRun}
        >
          {isOptimizing ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-4" aria-hidden="true" />
          )}

          {isOptimizing
            ? "Optimizing..."
            : isPreviewMode
              ? "Preview active"
              : error
                ? "Try again"
                : "Run optimization"}
        </Button>
      </CardContent>
    </Card>
  );
}
