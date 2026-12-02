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

const DEMO_WEEK_START = "2026-11-30";

export function PlanningPage() {
  const [weekStart, setWeekStart] = useState(DEMO_WEEK_START);

  const { data, isPending, isError, error, isFetching, refetch } =
    usePlanningBoard(weekStart);

  function handlePreviousWeek() {
    if (optimizationLock.current || optimizationResult.isPending) {
      return;
    }
    setWeekStart((currentWeek) => shiftWeek(currentWeek, -1));
  }

  function handleNextWeek() {
    if (optimizationLock.current || optimizationResult.isPending) {
      return;
    }
    setWeekStart((currentWeek) => shiftWeek(currentWeek, 1));
  }

  const optimizationResult = useRunOptimization();

  const optimizationLock = useRef(false);

  const isOptimizing = optimizationResult.isPending;

  async function handleRunOptimization() {
    if (
      optimizationLock.current ||
      optimizationResult.isPending ||
      isFetching ||
      !data ||
      data.week_start !== weekStart ||
      data.metrics.open_slots <= 0
    ) {
      return;
    }

    optimizationLock.current = true;

    try {
      await optimizationResult.mutateAsync({
        week_start: weekStart,
      });
    } catch {
      // The mutation exposes the normalized error.
    } finally {
      optimizationLock.current = false;
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        weekStart={weekStart}
        onPreviousWeek={handlePreviousWeek}
        onNextWeek={handleNextWeek}
        isNavigationDisabled={isPending && isOptimizing}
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
                <PlanningMetrics metrics={data.metrics} />

                <WeeklyCalendar
                  employees={data.employees}
                  shifts={data.shifts}
                  weekStart={weekStart}
                />
              </div>

              <aside className="min-w-0" aria-label="Optimization assistant">
                <OptimizationControls
                  openSlots={data.metrics.open_slots}
                  isOptimizing={isOptimizing}
                  disabled={isFetching || data.week_start !== weekStart}
                  error={optimizationResult.error}
                  result={optimizationResult.data ?? null}
                  onRun={handleRunOptimization}
                />
              </aside>
            </div>

            <EmployeeWorkloads
              employees={data.employees}
              workloads={data.workloads}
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
