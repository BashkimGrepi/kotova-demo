import { useState } from "react";

import { AppHeader } from "@/components/layout/AppHeader";

import { PlanningMetrics } from "./components/PlanningMetrics";
import { WeeklyCalendar } from "./components/WeeklyCalendar";
import { EmployeeWorkloads } from "./components/EmployeeWorkloads";

import { PlanningBoardLoading } from "./components/PlanningBoardLoading";
import { PlanningBoardError } from "./components/PlanningBoardError";

import { OptimizationControls } from "@/features/optimization/components/OptimizationControls";

import { usePlanningBoard } from "./hooks/usePlanningBoard";

const DEMO_WEEK_START = "2026-11-30";

export function PlanningPage() {
  const [weekStart] = useState(DEMO_WEEK_START);

  const { data, isPending, isError, error, isFetching, refetch } =
    usePlanningBoard(weekStart);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader />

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
            <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
              <p className="font-medium text-slate-900">Planning data loaded</p>

              <p className="mt-1 text-slate-600">
                Week: {data.week_start} – {data.week_end}
              </p>

              <p className="mt-1 text-slate-600">
                {data.shifts.length} shifts · {data.employees.length} employees
                · {data.metrics.open_slots} open slots
              </p>
            </div>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 space-y-6">
                <PlanningMetrics />

                <WeeklyCalendar />
              </div>

              <aside className="min-w-0" aria-label="Optimization assistant">
                <OptimizationControls />
              </aside>
            </div>

            <EmployeeWorkloads />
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
