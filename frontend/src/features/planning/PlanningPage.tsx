import { AppHeader } from "@/components/layout/AppHeader";

import { ResetDemoDialog } from "@/features/demo/components/ResetDemoDialog";

import { OptimizationControls } from "@/features/optimization/components/OptimizationControls";
import { PreviewBanner } from "@/features/optimization/components/PreviewBanner";

import { PlanningMetrics } from "./components/PlanningMetrics";
import { WeeklyCalendar } from "./components/WeeklyCalendar";
import { EmployeeWorkloads } from "./components/EmployeeWorkloads";
import { PlanningBoardLoading } from "./components/PlanningBoardLoading";
import { PlanningBoardError } from "./components/PlanningBoardError";
import { PlanningBoardStatus } from "./components/PlanningBoardStatus";
import { OperationFeedbackBanner } from "./components/OperationFeedbackBanner";
import { StalePreviewBanner } from "./components/StalePreviewBanner";
import { PlanningBoardOffline } from "./components/PlanningBoardOffline";
import { PlanningBoardEmpty } from "./components/PlanningBoardEmpty";

import { usePlanningPage } from "./hooks/usePlanningPage";

export function PlanningPage() {
  const { planning, optimization, operation, resetDialog, guards, actions } =
    usePlanningPage();

  const { data } = planning;
  const { activePreview } = optimization;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        weekStart={planning.weekStart}
        onPreviousWeek={() => actions.changeWeek(-1)}
        onNextWeek={() => actions.changeWeek(1)}
        isNavigationDisabled={guards.isNavigationDisabled}
        onResetDemo={actions.openResetDialog}
        resetDisabled={guards.isResetDisabled}
      />

      <ResetDemoDialog
        open={resetDialog.isOpen}
        isResetting={operation.isResetting}
        onOpenChange={actions.changeResetDialog}
        onConfirm={actions.resetDemo}
      />

      <main className="mx-auto max-w-[1920px] space-y-6 px-6 py-6">
        {operation.feedback && (
          <OperationFeedbackBanner
            feedback={operation.feedback}
            onDismiss={actions.dismissFeedback}
          />
        )}

        {optimization.isPreviewStale && (
          <StalePreviewBanner
            onDismiss={actions.discardPreview}
            disabled={guards.isDiscardDisabled}
          />
        )}

        {!planning.hasPlanningData && planning.isPaused ? (
          <PlanningBoardOffline />
        ) : !planning.hasPlanningData && planning.isPending ? (
          <PlanningBoardLoading />
        ) : !planning.hasPlanningData && planning.isError ? (
          <PlanningBoardError
            error={planning.error}
            onRetry={actions.retryPlanningBoard}
            isRetrying={
              planning.isFetching || operation.isPending || resetDialog.isOpen
            }
          />
        ) : data && planning.hasPlanningData ? (
          <>
            <PlanningBoardStatus
              isFetching={planning.isFetching}
              isError={planning.isError}
              isPaused={planning.isPaused}
              retryDisabled={guards.isRetryDisabled}
              onRetry={actions.retryPlanningBoard}
            />

            {data.shifts.length === 0 && <PlanningBoardEmpty />}

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 space-y-6">
                {activePreview && (
                  <PreviewBanner
                    proposedCount={activePreview.proposed_assignments.length}
                    isApplying={operation.isApplying}
                    onApply={actions.applyOptimization}
                    onDiscard={actions.discardPreview}
                    applyDisabled={guards.isApplyDisabled}
                  />
                )}

                <PlanningMetrics
                  metrics={activePreview?.metrics.after ?? data.metrics}
                />

                <WeeklyCalendar
                  employees={data.employees}
                  shifts={data.shifts}
                  weekStart={planning.weekStart}
                  proposedAssignments={activePreview?.proposed_assignments}
                />
              </div>

              <aside
                className="min-w-0 border border-slate-200 rounded-lg xl:sticky xl:top-6 xl:self-start xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto"
                aria-label="Optimization assistant"
              >
                <OptimizationControls
                  openSlots={data.metrics.open_slots}
                  isOptimizing={operation.isOptimizing}
                  isPreviewMode={optimization.isPreviewMode}
                  disabled={guards.isOptimizationDisabled}
                  error={optimization.error}
                  result={optimization.result}
                  shifts={data.shifts}
                  onRun={actions.runOptimization}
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
