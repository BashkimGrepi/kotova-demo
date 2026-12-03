import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { shiftWeek } from "@/utils/dates";

import { useResetDemo } from "@/features/demo/hooks/useResetDemo";
import { useRunOptimization } from "@/features/optimization/hook/useRunOptimization";
import { useApplyOptimization } from "@/features/optimization/hook/useApplyOptimization";
import { canApplyOptimization } from "@/features/optimization/utils/solverStatus";

import type { OptimizationResponse } from "@/features/optimization/types/optimization";

import { planningKeys } from "../api/planningKeys";
import { usePlanningBoard } from "./usePlanningBoard";

import type {
  OperationFeedback,
  PlanningOperation,
} from "../types/planningPage";

import {
  getApplySuccessFeedback,
  getApplyErrorFeedback,
  getResetSuccessFeedback,
  getResetErrorFeedback,
} from "../utils/operationFeedback";

interface OptimizationPreview {
  result: OptimizationResponse;
  sourceDataUpdatedAt: number;
}
// the seed data is for the week starting on 2026-11-30 -> 2026-12-06 -> 2026-12-07 
// in production, this would be dynamically determined based on the current week
const DEMO_WEEK_START = "2026-11-30";

export function usePlanningPage() {
  const queryClient = useQueryClient();

  const runOptimizationMutation = useRunOptimization();
  const applyOptimizationMutation = useApplyOptimization();
  const resetDemoMutation = useResetDemo();

  const [weekStart, setWeekStart] = useState(DEMO_WEEK_START);

  const [operationFeedback, setOperationFeedback] =
    useState<OperationFeedback | null>(null);

  const [optimizationPreview, setOptimizationPreview] =
    useState<OptimizationPreview | null>(null);

  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  const [operation, setOperation] = useState<PlanningOperation>("idle");

  const operationLock = useRef(false);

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

  function handleWeekChange(direction: -1 | 1): void {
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

  function handleDiscardPreview(): void {
    if (operationLock.current || isDiscardDisabled) {
      return;
    }

    clearOptimizationState();
    setOperationFeedback(null);
  }

  function handleOpenResetDialog(): void {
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

  function handleRetryPlanningBoard(): void {
    if (operationLock.current || isRetryDisabled) {
      return;
    }

    void refetch();
  }

  function handleDismissFeedback(): void {
    setOperationFeedback(null);
  }

  function handleResetDialogChange(open: boolean): void {
    setIsResetDialogOpen(open);
  }

  return {
    planning: {
      weekStart,
      data,
      hasPlanningData,
      isPending,
      isError,
      error,
      isFetching,
      isPaused,
    },

    optimization: {
      activePreview,
      isPreviewMode,
      isPreviewStale,
      result: optimizationResult,
      error: runOptimizationMutation.error,
    },

    operation: {
      isOptimizing,
      isApplying,
      isResetting,
      isPending: isOperationPending,
      feedback: operationFeedback,
    },

    resetDialog: {
      isOpen: isResetDialogOpen,
    },

    guards: {
      isNavigationDisabled,
      isOptimizationDisabled,
      isApplyDisabled,
      isDiscardDisabled,
      isResetDisabled,
      isRetryDisabled,
    },

    actions: {
      changeWeek: handleWeekChange,
      runOptimization: handleRunOptimization,
      applyOptimization: handleApplyOptimization,
      discardPreview: handleDiscardPreview,
      openResetDialog: handleOpenResetDialog,
      changeResetDialog: handleResetDialogChange,
      resetDemo: handleResetDemo,
      retryPlanningBoard: handleRetryPlanningBoard,
      dismissFeedback: handleDismissFeedback,
    },
  };
}
