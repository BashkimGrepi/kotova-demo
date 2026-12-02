import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { WifiOff, X } from "lucide-react";

import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { shiftWeek } from "@/utils/dates";

import { ResetDemoDialog } from "@/features/demo/components/ResetDemoDialog";
import { useResetDemo } from "@/features/demo/hooks/useResetDemo";

import { OptimizationControls } from "@/features/optimization/components/OptimizationControls";
import { PreviewBanner } from "@/features/optimization/components/PreviewBanner";
import { useRunOptimization } from "@/features/optimization/hook/useRunOptimization";
import { useApplyOptimization } from "@/features/optimization/hook/useApplyOptimization";
import { canApplyOptimization } from "@/features/optimization/utils/solverStatus";
import type { OptimizationResponse } from "@/features/optimization/types/optimization";

import { planningKeys } from "./api/planningKeys";
import { usePlanningBoard } from "./hooks/usePlanningBoard";

import { PlanningMetrics } from "./components/PlanningMetrics";
import { WeeklyCalendar } from "./components/WeeklyCalendar";
import { EmployeeWorkloads } from "./components/EmployeeWorkloads";
import { PlanningBoardLoading } from "./components/PlanningBoardLoading";
import { PlanningBoardError } from "./components/PlanningBoardError";
import { PlanningBoardStatus } from "./components/PlanningBoardStatus";

import type { OperationFeedback } from "./types/planningPage";

import {
  getApplySuccessFeedback,
  getApplyErrorFeedback,
  getResetSuccessFeedback,
  getResetErrorFeedback,
} from "./utils/operationFeedback";





interface OptimizationPreview {
  result: OptimizationResponse;
  sourceDataUpdatedAt: number;
}



const DEMO_WEEK_START = "2026-11-30";

export function PlanningPage() {
  const queryClient = useQueryClient();
  const applyOptimizationMutation = useApplyOptimization();
  const [isApplying, setIsApplying] = useState(false);
  const [operationFeedback, setOperationFeedback] =
    useState<OperationFeedback | null>(null);

  const [weekStart, setWeekStart] = useState(DEMO_WEEK_START);

  const [optimizationPreview, setOptimizationPreview] =
    useState<OptimizationPreview | null>(null);
  const runOptimizationMutation = useRunOptimization();
  const operationLock = useRef(false);
  const isOptimizing = runOptimizationMutation.isPending;

  const resetDemoMutation = useResetDemo();
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const isOperationPending = isOptimizing || isApplying || isResetting;
  const {
    data,
    isPending,
    isError,
    error,
    isFetching,
    dataUpdatedAt,
    isPaused,
    refetch,
  } = usePlanningBoard(
    weekStart,
    !isOperationPending && optimizationPreview === null,
  );

  const hasPlanningData = data !== undefined && data.week_start === weekStart;

  const isPlanningDataUnavailable =
    !hasPlanningData || isError || isFetching || isPaused;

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
    !isPreviewStale && runOptimizationMutation.data?.week_start === weekStart
      ? runOptimizationMutation.data
      : null;

  // IS DISABLED FLAGS
  const isInteractionBlocked = isOperationPending || isResetDialogOpen;
  const isNavigationDisabled = isInteractionBlocked || isPreviewMode;
  const isOptimizationDisabled =
    isInteractionBlocked ||
    isPreviewMode ||
    isPreviewStale ||
    isPlanningDataUnavailable ||
    !data ||
    data.metrics.open_slots <= 0;

  const isApplyDisabled =
    isInteractionBlocked ||
    isPlanningDataUnavailable ||
    !activePreview ||
    !canApplyOptimization(activePreview);

  const isDiscardDisabled = isInteractionBlocked;
  const isResetDisabled = isInteractionBlocked || isFetching;
  const isResetConfirmationDisabled =
    isOperationPending || isFetching || !isResetDialogOpen;
  const isRetryDisabled =
    isInteractionBlocked || isPreviewMode || isFetching || isPaused;

  function clearOptimizationState(): void {
    setOptimizationPreview(null);
    runOptimizationMutation.reset();
    applyOptimizationMutation.reset();
  }

  function handleWeekChange(direction: -1 | 1) {
    if (operationLock.current || isNavigationDisabled) {
      return;
    }

    clearOptimizationState();
    setOperationFeedback(null);

    setWeekStart((currentWeek) => shiftWeek(currentWeek, direction));
  }

  async function handleRunOptimization() {
    if (operationLock.current || isOptimizationDisabled) {
      return;
    }

    operationLock.current = true;
    setOperationFeedback(null);
    setOptimizationPreview(null);
    applyOptimizationMutation.reset();

    const sourceDataUpdatedAt = dataUpdatedAt;

    try {
      const result = await runOptimizationMutation.mutateAsync({
        week_start: weekStart,
      });

      if (result.week_start === weekStart && canApplyOptimization(result)) {
        setOptimizationPreview({
          result,
          sourceDataUpdatedAt,
        });
      }
    } catch {
      // The mutation exposes the normalized error.
    } finally {
      operationLock.current = false;
    }
  }

 
async function handleApplyOptimization(): Promise<void> {
  if (operationLock.current || isApplyDisabled || !activePreview) {
    return;
  }

  operationLock.current = true;
  setIsApplying(true);
  setOperationFeedback(null);

  const request = {
    week_start: activePreview.week_start,
    proposed_assignments: activePreview.proposed_assignments,
  };

  try {
    let createdCount: number;

    try {
      const result = await applyOptimizationMutation.mutateAsync(request);

      createdCount = result.created_count;
    } catch (error: unknown) {
      // The old preview must not be submitted again.
      setOptimizationPreview(null);
      runOptimizationMutation.reset();

      const refreshed = await refreshPlanningBoard();

      setOperationFeedback(getApplyErrorFeedback(error, refreshed));

      return;
    }

    // The backend confirmed the write.
    setOptimizationPreview(null);
    runOptimizationMutation.reset();

    const refreshed = await refreshPlanningBoard();

    setOperationFeedback(
      getApplySuccessFeedback(
        createdCount,
        request.proposed_assignments.length,
        refreshed,
      ),
    );
  } finally {
    operationLock.current = false;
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
    if (operationLock.current || isDiscardDisabled) {
      return;
    }

    clearOptimizationState();
    setOperationFeedback(null);
  }

  function handleOpenResetDialog() {
    if (operationLock.current || isResetDisabled) {
      return;
    }

    setIsResetDialogOpen(true);
  }

  
async function handleResetDemo(): Promise<void> {
  if (operationLock.current || isResetConfirmationDisabled) {
    return;
  }

  operationLock.current = true;
  setIsResetting(true);
  setOperationFeedback(null);

  try {
    let outcome: { success: true } | { success: false; error: unknown };

    try {
      await resetDemoMutation.mutateAsync();

      outcome = { success: true };
    } catch (error: unknown) {
      outcome = {
        success: false,
        error,
      };
    }

    // Reset may invalidate all existing optimization proposals.
    clearOptimizationState();

    const refreshed = await refreshPlanningBoard();

    const feedback = outcome.success
      ? getResetSuccessFeedback(refreshed)
      : getResetErrorFeedback(outcome.error, refreshed);

    setOperationFeedback(feedback);
  } finally {
    operationLock.current = false;
    setIsResetting(false);
    setIsResetDialogOpen(false);
  }
}


  function handleRetryPlanningBoard() {
    if (operationLock.current || isRetryDisabled) {
      return;
    }

    void refetch();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        weekStart={weekStart}
        onPreviousWeek={() => handleWeekChange(-1)}
        onNextWeek={() => handleWeekChange(1)}
        isNavigationDisabled={isNavigationDisabled}
        onResetDemo={handleOpenResetDialog}
        resetDisabled={isResetDisabled}
      />

      <ResetDemoDialog
        open={isResetDialogOpen}
        isResetting={isResetting}
        onOpenChange={setIsResetDialogOpen}
        onConfirm={handleResetDemo}
      />

      <main className="mx-auto max-w-[1920px] space-y-6 px-6 py-6">
        {operationFeedback && (
          <div
            role={operationFeedback.type === "success" ? "status" : "alert"}
            className={`flex items-center justify-between gap-4 rounded-lg border p-4 text-sm ${
              operationFeedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : operationFeedback.type === "warning"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <p>{operationFeedback.message}</p>

            <button
              type="button"
              onClick={() => setOperationFeedback(null)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-md p-1 transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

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
                The planning data has changed. Discard the previous result
                before running optimization again.
              </p>
            </div>

            <Button
              variant="outline"
              onClick={handleDiscardPreview}
              disabled={isDiscardDisabled}
            >
              Dismiss
            </Button>
          </div>
        )}
        {!hasPlanningData && isPaused ? (
          <div
            role="status"
            className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white p-8"
          >
            <WifiOff className="size-8 text-slate-400" aria-hidden="true" />

            <h2 className="font-semibold text-slate-900">
              Waiting for network connection
            </h2>

            <p className="text-sm text-slate-500">
              The schedule will load when the connection is available.
            </p>
          </div>
        ) : !hasPlanningData && isPending ? (
          <PlanningBoardLoading />
        ) : !hasPlanningData && isError ? (
          <PlanningBoardError
            error={error}
            onRetry={handleRetryPlanningBoard}
            isRetrying={isFetching || isOperationPending || isResetDialogOpen}
          />
        ) : data && hasPlanningData ? (
          <>
            <PlanningBoardStatus
              isFetching={isFetching}
              isError={isError}
              isPaused={isPaused}
              retryDisabled={isRetryDisabled}
              onRetry={handleRetryPlanningBoard}
            />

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

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 space-y-6">
                {activePreview && (
                  <PreviewBanner
                    proposedCount={activePreview.proposed_assignments.length}
                    isApplying={isApplying}
                    onApply={handleApplyOptimization}
                    onDiscard={handleDiscardPreview}
                    applyDisabled={isApplyDisabled}
                  />
                )}

                <PlanningMetrics
                  metrics={activePreview?.metrics.after ?? data.metrics}
                />

                <WeeklyCalendar
                  employees={data.employees}
                  shifts={data.shifts}
                  weekStart={weekStart}
                  proposedAssignments={activePreview?.proposed_assignments}
                />
              </div>

              <aside
                className="min-w-0 border border-slate-200 rounded-lg xl:sticky xl:top-6 xl:self-start xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto"
                aria-label="Optimization assistant"
              >
                <OptimizationControls
                  openSlots={data.metrics.open_slots}
                  isOptimizing={isOptimizing}
                  isPreviewMode={isPreviewMode}
                  disabled={isOptimizationDisabled}
                  error={runOptimizationMutation.error}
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
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            Planning data is unavailable for the selected week.
          </div>
        )}
      </main>
    </div>
  );
}
