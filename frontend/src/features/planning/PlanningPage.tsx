import { useRef, useState } from "react";

import { AppHeader } from "@/components/layout/AppHeader";
import { shiftWeek } from "@/utils/dates";
import { PlanningMetrics } from "./components/PlanningMetrics";
import { WeeklyCalendar } from "./components/WeeklyCalendar";
import { EmployeeWorkloads } from "./components/EmployeeWorkloads";

import { PlanningBoardLoading } from "./components/PlanningBoardLoading";
import { PlanningBoardError } from "./components/PlanningBoardError";

import { OptimizationControls } from "@/features/optimization/components/OptimizationControls";

import { usePlanningBoard } from "./hooks/usePlanningBoard";
import { useRunOptimization } from "../optimization/hook/useRunOptimization";
import type { OptimizationResponse } from "@/features/optimization/types/optimization";

import { canApplyOptimization } from "@/features/optimization/utils/solverStatus";
import { PreviewBanner } from "@/features/optimization/components/PreviewBanner";
import { Button } from "@/components/ui/button";

import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/api/errors";
import { planningKeys } from "./api/planningKeys";
import { useApplyOptimization } from "@/features/optimization/hook/useApplyOptimization";

interface OptimizationPreview {
  result: OptimizationResponse;
  sourceDataUpdatedAt: number;
}

interface ApplyFeedback {
  type: "success" | "warning" | "error";
  message: string;
}

const DEMO_WEEK_START = "2026-11-30";

export function PlanningPage() {
  const queryClient = useQueryClient();

  const applyMutation = useApplyOptimization();

  const [isApplying, setIsApplying] = useState(false);

  const [applyFeedback, setApplyFeedback] = useState<ApplyFeedback | null>(
    null,
  );

  const [optimizationPreview, setOptimizationPreview] =
    useState<OptimizationPreview | null>(null);
  const [weekStart, setWeekStart] = useState(DEMO_WEEK_START);
  const optimization = useRunOptimization();

  const optimizationLock = useRef(false);

  const isOptimizing = optimization.isPending;

  const {
    data,
    isPending,
    isError,
    error,
    isFetching,
    dataUpdatedAt,
    refetch,
  } = usePlanningBoard(
    weekStart,
    !isOptimizing && !isApplying && optimizationPreview === null,
  );

  const activePreview =
    optimizationPreview &&
    optimizationPreview.result.week_start === weekStart &&
    optimizationPreview.sourceDataUpdatedAt === dataUpdatedAt &&
    !isError
      ? optimizationPreview.result
      : null;

  const isPreviewMode = activePreview !== null;

  const isPreviewStale = optimizationPreview !== null && activePreview === null;
  const optimizationResult =
    !isPreviewStale && optimization.data?.week_start === weekStart
      ? optimization.data
      : null;

  // Handlers for week navigation and optimization actions
  function handlePreviousWeek() {
    if (optimizationLock.current || optimization.isPending || isApplying) {
      return;
    }
    setOptimizationPreview(null);
    setApplyFeedback(null);
    applyMutation.reset();
    optimization.reset();
    setWeekStart((currentWeek) => shiftWeek(currentWeek, -1));
  }

  function handleNextWeek() {
    if (optimizationLock.current || optimization.isPending || isApplying) {
      return;
    }
    setOptimizationPreview(null);
    setApplyFeedback(null);
    applyMutation.reset();
    optimization.reset();
    setWeekStart((currentWeek) => shiftWeek(currentWeek, 1));
  }

  // Handler for running optimization
  async function handleRunOptimization() {
    if (
      optimizationLock.current ||
      optimization.isPending ||
      isPreviewMode ||
      isFetching ||
      isApplying ||
      !data ||
      data.week_start !== weekStart ||
      data.metrics.open_slots <= 0
    ) {
      return;
    }

    optimizationLock.current = true;
    setApplyFeedback(null);
    setOptimizationPreview(null);
    applyMutation.reset();

    const sourceDataUpdatedAt = dataUpdatedAt;

    try {
      const result = await optimization.mutateAsync({
        week_start: weekStart,
      });

      if (result.week_start == weekStart && canApplyOptimization(result)) {
        setOptimizationPreview({
          result,
          sourceDataUpdatedAt,
        });
      }
    } catch {
      // The mutation exposes the normalized error.
    } finally {
      optimizationLock.current = false;
    }
  }

  async function handleApplyOptimization() {
    if (
      optimizationLock.current ||
      isApplying ||
      isOptimizing ||
      isFetching ||
      isError ||
      !activePreview ||
      !canApplyOptimization(activePreview)
    ) {
      return;
    }

    optimizationLock.current = true;
    setIsApplying(true);
    setApplyFeedback(null);

    const request = {
      week_start: activePreview.week_start,
      proposed_assignments: activePreview.proposed_assignments,
    };

    try {
      let createdCount: number;

      try {
        const result = await applyMutation.mutateAsync(request);

        createdCount = result.created_count;
      } catch (error: unknown) {
        // The old preview must not be submitted again.
        setOptimizationPreview(null);
        optimization.reset();

        const apiError = error instanceof ApiError ? error : null;

        const isStalePreview =
          apiError?.status === 409 || apiError?.status === 404;

        const isUncertainOutcome =
          !apiError || apiError.status === undefined || apiError.status >= 500;

        const refreshed = await refreshPlanningBoard();

        if (isStalePreview) {
          setApplyFeedback({
            type: "warning",
            message: refreshed
              ? `${apiError.message} The schedule has been refreshed. Run optimization again.`
              : `${apiError.message} Unable to refresh the schedule. Reload the planning board before optimizing again.`,
          });

          return;
        }

        if (isUncertainOutcome) {
          setApplyFeedback({
            type: "warning",
            message: refreshed
              ? "The save result could not be confirmed. The schedule has been refreshed. Review the current assignments before running optimization again."
              : "The save result could not be confirmed, and the schedule could not be refreshed. Reload the planning board before continuing.",
          });

          return;
        }

        setApplyFeedback({
          type: "error",
          message: refreshed
            ? apiError.message
            : `${apiError.message} Unable to refresh the schedule.`,
        });

        return;
      }

      // The backend confirmed the write.
      setOptimizationPreview(null);
      optimization.reset();

      const refreshed = await refreshPlanningBoard();

      if (!refreshed) {
        setApplyFeedback({
          type: "warning",
          message:
            `${createdCount} assignments were saved, ` +
            "but the schedule could not be refreshed. " +
            "Reload the planning board.",
        });

        return;
      }

      if (createdCount !== request.proposed_assignments.length) {
        setApplyFeedback({
          type: "warning",
          message:
            `The backend reported ${createdCount} saved ` +
            `assignments instead of ${request.proposed_assignments.length}. ` +
            "Review the refreshed schedule.",
        });

        return;
      }

      setApplyFeedback({
        type: "success",
        message: `${createdCount} assignments successfully saved.`,
      });
    } finally {
      optimizationLock.current = false;
      setIsApplying(false);
    }
  }

  async function refreshPlanningBoard(): Promise<boolean> {
    try {
      await queryClient.invalidateQueries({
        queryKey: planningKeys.all,
        refetchType: "none",
      });

      const refreshed = await refetch();

      return refreshed.isSuccess;
    } catch {
      return false;
    }
  }

function handleDiscardPreview() {
  if (optimizationLock.current || isOptimizing || isApplying) {
    return;
  }

  setOptimizationPreview(null);
  setApplyFeedback(null);

  optimization.reset();
  applyMutation.reset();
}

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        weekStart={weekStart}
        onPreviousWeek={handlePreviousWeek}
        onNextWeek={handleNextWeek}
        isNavigationDisabled={isPending || isOptimizing || isApplying}
      />

      <main className="mx-auto max-w-[1920px] space-y-6 px-6 py-6">
        {applyFeedback && (
          <div
            role={applyFeedback.type === "success" ? "status" : "alert"}
            className={`mb-4 rounded-lg border p-4 text-sm ${
              applyFeedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : applyFeedback.type === "warning"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {applyFeedback.message}
          </div>
        )}
        {isPending ? (
          <PlanningBoardLoading />
        ) : isError ? (
          <PlanningBoardError
            error={error}
            isRetrying={isFetching}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : data ? (
          <>
            {data.shifts.length === 0 && (
              <div
                role="status"
                className="rounded-lg border border-slate-200 bg-white p-4"
              >
                <p className="font-medium text-slate-900">
                  No shifts scheduled
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  There are no scheduled shifts for this week.
                </p>
              </div>
            )}
            {data.shifts.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
                <p className="font-medium text-slate-900">
                  Planning data loaded
                </p>

                <p className="mt-1 text-slate-600">
                  Week: {data.week_start} – {data.week_end}
                </p>

                <p className="mt-1 text-slate-600">
                  {data.shifts.length} shifts · {data.employees.length}{" "}
                  employees · {data.metrics.open_slots} open slots
                </p>
              </div>
            )}

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 space-y-6">
                {activePreview && (
                  <PreviewBanner
                    proposedCount={activePreview.proposed_assignments.length}
                    isApplying={isApplying}
                    onApply={handleApplyOptimization}
                    onDiscard={handleDiscardPreview}
                  />
                )}
                <PlanningMetrics
                  metrics={activePreview?.metrics.after ?? data.metrics}
                />
                {isPreviewStale && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-amber-900">
                        Optimization preview expired
                      </p>

                      <p className="text-sm text-amber-700">
                        The planning data has changed. Discard the previous
                        result before running optimization again.
                      </p>
                    </div>

                    <Button variant="outline" onClick={handleDiscardPreview}>
                      Dismiss
                    </Button>
                  </div>
                )}

                <WeeklyCalendar
                  employees={data.employees}
                  shifts={data.shifts}
                  weekStart={weekStart}
                  proposedAssignments={activePreview?.proposed_assignments}
                />
              </div>

              <aside className="min-w-0" aria-label="Optimization assistant">
                <OptimizationControls
                  openSlots={data.metrics.open_slots}
                  isOptimizing={isOptimizing}
                  isPreviewMode={isPreviewMode}
                  disabled={
                    isFetching ||
                    isError ||
                    isPreviewStale ||
                    isApplying ||
                    data.week_start !== weekStart
                  }
                  error={optimization.error}
                  result={optimizationResult}
                  shifts={data.shifts}
                  onRun={handleRunOptimization}
                />
              </aside>
            </div>

            <EmployeeWorkloads
              employees={data.employees}
              workloads={activePreview?.workloads.after ?? data.workloads}
              previousWorkloads={activePreview?.workloads.before}
            />
          </>
        ) : (
          <p role="alert" className="text-sm text-red-600">
            No planning board response was received.
          </p>
        )}
      </main>
    </div>
  );
}
