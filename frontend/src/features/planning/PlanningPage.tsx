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

interface OptimizationPreview {
  result: OptimizationResponse;
  sourceDataUpdatedAt: number;
}

const DEMO_WEEK_START = "2026-11-30";

export function PlanningPage() {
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
    !isOptimizing && optimizationPreview === null,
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
    if (optimizationLock.current || optimization.isPending) {
      return;
    }
    setOptimizationPreview(null);
    optimization.reset();
    setWeekStart((currentWeek) => shiftWeek(currentWeek, -1));
  }

  function handleNextWeek() {
    if (optimizationLock.current || optimization.isPending) {
      return;
    }
    setOptimizationPreview(null);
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
      !data ||
      data.week_start !== weekStart ||
      data.metrics.open_slots <= 0
    ) {
      return;
    }

    optimizationLock.current = true;
    setOptimizationPreview(null);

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

  function handleDiscardPreview() {
    if (optimizationLock.current || optimization.isPending) {
      return;
    }

    setOptimizationPreview(null);
    optimization.reset();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        weekStart={weekStart}
        onPreviousWeek={handlePreviousWeek}
        onNextWeek={handleNextWeek}
        isNavigationDisabled={isPending || isOptimizing}
      />

      <main className="mx-auto max-w-[1920px] space-y-6 px-6 py-6">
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
                  workloads={
                    activePreview?.workloads.after ??
                    data.workloads
                  }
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
