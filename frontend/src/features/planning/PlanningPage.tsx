import { AppHeader } from "@/components/layout/AppHeader";

import { PlanningMetrics } from "./components/PlanningMetrics";
import { WeeklyCalendar } from "./components/WeeklyCalendar";
import { EmployeeWorkloads } from "./components/EmployeeWorkloads";

import { OptimizationControls } from "@/features/optimization/components/OptimizationControls";

export function PlanningPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader />

      <main className="mx-auto max-w-[1920px] space-y-6 px-6 py-6">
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
      </main>
    </div>
  );
}
