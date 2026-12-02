import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { AppHeader } from "@/components/layout/AppHeader";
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

import type {
  OperationFeedback,
  PlanningOperation,
} from "./types/planningPage";

import {
  getApplySuccessFeedback,
  getApplyErrorFeedback,
  getResetSuccessFeedback,
  getResetErrorFeedback,
} from "./utils/operationFeedback";

import { OperationFeedbackBanner } from "./components/OperationFeedbackBanner";
import { StalePreviewBanner } from "./components/StalePreviewBanner";
import { PlanningBoardOffline } from "./components/PlanningBoardOffline";
import { PlanningBoardEmpty } from "./components/PlanningBoardEmpty";

interface OptimizationPreview {
  result: OptimizationResponse;
  sourceDataUpdatedAt: number;
}

const DEMO_WEEK_START = "2026-11-30";

export function PlanningPage() {
  const queryClient = useQueryClient();
  const applyOptimizationMutation = useApplyOptimization();

  const [operationFeedback, setOperationFeedback] =
    useState<OperationFeedback | null>(null);

  const [weekStart, setWeekStart] = useState(DEMO_WEEK_START);

  const [optimizationPreview, setOptimizationPreview] =
    useState<OptimizationPreview | null>(null);
  const runOptimizationMutation = useRunOptimization();
  const operationLock = useRef(false);

  const resetDemoMutation = useResetDemo();
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  const [operation, setOperation] = useState<PlanningOperation>("idle");

  const isOptimizing = operation === "optimizing";
  const isApplying = operation === "applying";
  const isResetting = operation === "resetting";

  const isOperationPending = operation !== "idle";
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

  function beginOperation(
    nextOperation: Exclude<PlanningOperation, "idle">,
  ): boolean {
    if (operationLock.current) {
      return false;
    }

    operationLock.current = true;
    setOperation(nextOperation);
    setOperationFeedback(null);

    return true;
  }

  function endOperation(): void {
    operationLock.current = false;
    setOperation("idle");
  }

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

  async function handleRunOptimization(): Promise<void> {
    if (isOptimizationDisabled) {
      return;
    }

    if (!beginOperation("optimizing")) {
      return;
    }

    try {
      setOptimizationPreview(null);
      applyOptimizationMutation.reset();

      const sourceDataUpdatedAt = dataUpdatedAt;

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
      endOperation();
    }
  }

  async function handleApplyOptimization(): Promise<void> {
    if (isApplyDisabled || !activePreview) {
      return;
    }

    if (!beginOperation("applying")) {
      return;
    }

    try {
      const request = {
        week_start: activePreview.week_start,
        proposed_assignments: activePreview.proposed_assignments,
      };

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
      endOperation();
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
    if (isResetConfirmationDisabled) {
      return;
    }

    if (!beginOperation("resetting")) {
      return;
    }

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
      setIsResetDialogOpen(false);
      endOperation();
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
          <OperationFeedbackBanner
            feedback={operationFeedback}
            onDismiss={() => setOperationFeedback(null)}
          />
        )}

        {isPreviewStale && (
          <StalePreviewBanner
            onDismiss={handleDiscardPreview}
            disabled={isDiscardDisabled}
          />
        )}

        {!hasPlanningData && isPaused ? (
          <PlanningBoardOffline />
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

            {data.shifts.length === 0 && <PlanningBoardEmpty />}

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
