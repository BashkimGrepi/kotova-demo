import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { WifiOff, X } from "lucide-react";

import { ApiError } from "@/api/errors";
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

import {
  isUncertainOperationOutcome,
  isStaleOptimizationError,
} from "@/api/operationErrors";

interface OptimizationPreview {
  result: OptimizationResponse;
  sourceDataUpdatedAt: number;
}

interface OperationFeedback {
  type: "success" | "warning" | "error";
  message: string;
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

  async function handleApplyOptimization() {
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

        const apiError = error instanceof ApiError ? error : null;

        const errorMessage =
          apiError?.message ?? "An unexpected error occurred.";

        const isStalePreview = isStaleOptimizationError(error);
        const isUncertainOutcome = isUncertainOperationOutcome(error);

        const refreshed = await refreshPlanningBoard();

        if (isStalePreview) {
          setOperationFeedback({
            type: "warning",
            message: refreshed
              ? `${errorMessage} The schedule has been refreshed. Run optimization again.`
              : `${errorMessage} Unable to refresh the schedule. Reload the planning board before optimizing again.`,
          });

          return;
        }

        if (isUncertainOutcome) {
          setOperationFeedback({
            type: "warning",
            message: refreshed
              ? "The save result could not be confirmed. The schedule has been refreshed. Review the current assignments before running optimization again."
              : "The save result could not be confirmed, and the schedule could not be refreshed. Reload the planning board before continuing.",
          });

          return;
        }

        setOperationFeedback({
          type: "error",
          message: refreshed
            ? errorMessage
            : `${errorMessage} Unable to refresh the schedule.`,
        });

        return;
      }

      // The backend confirmed the write.
      setOptimizationPreview(null);
      runOptimizationMutation.reset();

      const refreshed = await refreshPlanningBoard();

      if (!refreshed) {
        setOperationFeedback({
          type: "warning",
          message:
            `${createdCount} assignments were saved, ` +
            "but the schedule could not be refreshed. " +
            "Reload the planning board.",
        });

        return;
      }

      if (createdCount !== request.proposed_assignments.length) {
        setOperationFeedback({
          type: "warning",
          message:
            `The backend reported ${createdCount} saved ` +
            `assignments instead of ${request.proposed_assignments.length}. ` +
            "Review the refreshed schedule.",
        });

        return;
      }

      setOperationFeedback({
        type: "success",
        message: `${createdCount} assignments successfully saved.`,
      });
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

  async function handleResetDemo() {
    if (operationLock.current || isResetConfirmationDisabled) {
      return;
    }

    operationLock.current = true;

    setIsResetting(true);
    setOperationFeedback(null);

    try {
      let resetConfirmed = false;
      let resetError: unknown = null;

      try {
        await resetDemoMutation.mutateAsync();

        resetConfirmed = true;
      } catch (error: unknown) {
        resetError = error;
      }

      // Reset invalidates all existing optimization proposals.
      clearOptimizationState();

      const refreshed = await refreshPlanningBoard();

      if (resetConfirmed) {
        setOperationFeedback({
          type: refreshed ? "success" : "warning",
          message: refreshed
            ? "Demo data successfully restored."
            : "Demo data was restored, but the schedule could not be refreshed. Reload the planning board.",
        });

        return;
      }

      const apiError = resetError instanceof ApiError ? resetError : null;

      const errorMessage = apiError?.message ?? "An unexpected error occurred.";

      const isUncertainOutcome = isUncertainOperationOutcome(resetError);

      if (isUncertainOutcome) {
        setOperationFeedback({
          type: "warning",
          message: refreshed
            ? "The reset result could not be confirmed. Review the refreshed schedule before continuing."
            : "The reset result could not be confirmed, and the schedule could not be refreshed. Reload the planning board.",
        });

        return;
      }

      setOperationFeedback({
        type: "error",
        message: refreshed
          ? errorMessage
          : `${errorMessage} Unable to refresh the schedule.`,
      });
      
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
