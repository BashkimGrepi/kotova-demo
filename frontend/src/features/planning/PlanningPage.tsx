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

import { useResetDemo } from "@/features/demo/hooks/useResetDemo";
import { ResetDemoDialog } from "@/features/demo/components/ResetDemoDialog";

import { WifiOff, X } from "lucide-react";import { PlanningBoardStatus } from "./components/PlanningBoardStatus";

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
  const applyMutation = useApplyOptimization();
  const [isApplying, setIsApplying] = useState(false);
  const [operationFeedback, setOperationFeedback] =
    useState<OperationFeedback | null>(null);

  const [weekStart, setWeekStart] = useState(DEMO_WEEK_START);

  const [optimizationPreview, setOptimizationPreview] =
    useState<OptimizationPreview | null>(null);
  const optimization = useRunOptimization();
  const optimizationLock = useRef(false);
  const isOptimizing = optimization.isPending;

  const resetMutation = useResetDemo();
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
    !isPreviewStale && optimization.data?.week_start === weekStart
      ? optimization.data
      : null;

  // Handlers for week navigation and optimization actions
  function handlePreviousWeek() {
    if (
      optimizationLock.current ||
      isOperationPending ||
      isPreviewMode ||
      isResetDialogOpen
    ) {
      return;
    }

    setOptimizationPreview(null);
    setOperationFeedback(null);

    applyMutation.reset();
    optimization.reset();

    setWeekStart((currentWeek) => shiftWeek(currentWeek, -1));
  }

  function handleNextWeek() {
    if (
      optimizationLock.current ||
      isOperationPending ||
      isPreviewMode ||
      isResetDialogOpen
    ) {
      return;
    }

    setOptimizationPreview(null);
    setOperationFeedback(null);

    applyMutation.reset();
    optimization.reset();

    setWeekStart((currentWeek) => shiftWeek(currentWeek, 1));
  }

  // Handler for running optimization
  async function handleRunOptimization() {
    if (
      optimizationLock.current ||
      isOperationPending ||
      isPreviewMode ||
      isPreviewStale ||
      isResetDialogOpen ||
      isPlanningDataUnavailable ||
      !data ||
      data.metrics.open_slots <= 0
    ) {
      return;
    }

    optimizationLock.current = true;
    setOperationFeedback(null);
    setOptimizationPreview(null);
    applyMutation.reset();

    const sourceDataUpdatedAt = dataUpdatedAt;

    try {
      const result = await optimization.mutateAsync({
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
      optimizationLock.current = false;
    }
  }

  async function handleApplyOptimization() {
    if (
      optimizationLock.current ||
      isOperationPending ||
      isResetDialogOpen ||
      isPlanningDataUnavailable ||
      !activePreview ||
      !canApplyOptimization(activePreview)
    ) {
      return;
    }

    optimizationLock.current = true;
    setIsApplying(true);
    setOperationFeedback(null);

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
          setOperationFeedback({
            type: "warning",
            message: refreshed
              ? `${apiError.message} The schedule has been refreshed. Run optimization again.`
              : `${apiError.message} Unable to refresh the schedule. Reload the planning board before optimizing again.`,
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
    if (
      optimizationLock.current ||
      isOperationPending ||
      isResetDialogOpen
    ) {
      return;
    }

    setOptimizationPreview(null);
    setOperationFeedback(null);

    optimization.reset();
    applyMutation.reset();
  }

  function handleOpenResetDialog() {
    if (optimizationLock.current || isOperationPending || isFetching) {
      return;
    }

    setIsResetDialogOpen(true);
  }

  async function handleResetDemo() {
    if (
      optimizationLock.current ||
      isOperationPending ||
      isFetching ||
      !isResetDialogOpen
    ) {
      return;
    }

    optimizationLock.current = true;

    setIsResetting(true);
    setOperationFeedback(null);

    try {
      let resetConfirmed = false;
      let resetError: unknown = null;

      try {
        await resetMutation.mutateAsync();

        resetConfirmed = true;
      } catch (error: unknown) {
        resetError = error;
      }

      // Existing proposals may no longer be valid.
      setOptimizationPreview(null);

      optimization.reset();
      applyMutation.reset();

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

      const isUncertainOutcome =
        !apiError || apiError.status === undefined || apiError.status >= 500;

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
          ? apiError.message
          : `${apiError.message} Unable to refresh the schedule.`,
      });
    } finally {
      optimizationLock.current = false;

      setIsResetting(false);
      setIsResetDialogOpen(false);
    }
  }

  function handleRetryPlanningBoard() {
    if (
      optimizationLock.current ||
      isOperationPending ||
      isResetDialogOpen ||
      isPreviewMode ||
      isFetching ||
      isPaused
    ) {
      return;
    }

    void refetch();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        weekStart={weekStart}
        onPreviousWeek={handlePreviousWeek}
        onNextWeek={handleNextWeek}
        isNavigationDisabled={
          isOperationPending || isPreviewMode || isResetDialogOpen
        }
        onResetDemo={handleOpenResetDialog}
        resetDisabled={isOperationPending || isFetching || isResetDialogOpen}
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
              disabled={isOperationPending || isResetDialogOpen}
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
              retryDisabled={
                isOperationPending || isResetDialogOpen || isPreviewMode
              }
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
                    applyDisabled={
                      isPlanningDataUnavailable ||
                      isResetting ||
                      isResetDialogOpen
                    }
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
                  disabled={
                    isOperationPending ||
                    isResetDialogOpen ||
                    isPreviewStale ||
                    isPlanningDataUnavailable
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
