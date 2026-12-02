import { ArrowRight } from "lucide-react";

import type { OptimizationResponse } from "../types/optimization";

import { MetricComparison } from "@/features/optimization/components/MetricsComparison";

interface OptimizationSummaryProps {
  result: OptimizationResponse;
}

export function OptimizationSummary({ result }: OptimizationSummaryProps) {
  const { before, after } = result.metrics;

  const coverageImprovement = after.fill_rate - before.fill_rate;

  const improvementLabel =
    coverageImprovement > 0
      ? `+${coverageImprovement.toFixed(1)}`
      : coverageImprovement.toFixed(1);

  return (
    <section aria-label="Optimization summary" className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-900">
        Optimization summary
      </h3>

      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <p className="text-xs font-medium text-slate-500">Shift coverage</p>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Before</p>

            <p className="text-xl font-semibold text-slate-600">
              {before.fill_rate.toFixed(1)}%
            </p>
          </div>

          <ArrowRight className="size-4 text-slate-400" aria-hidden="true" />

          <div>
            <p className="text-xs text-slate-500">After</p>

            <p className="text-xl font-semibold text-slate-900">
              {after.fill_rate.toFixed(1)}%
            </p>
          </div>
        </div>

        <p
          className={`text-xs font-medium ${
            coverageImprovement > 0
              ? "text-emerald-700"
              : coverageImprovement < 0
                ? "text-red-700"
                : "text-slate-600"
          }`}
        >
          {improvementLabel} percentage points
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        <MetricComparison
          label="Assigned slots"
          before={before.assigned_slots}
          after={after.assigned_slots}
        />

        <MetricComparison
          label="Fully filled shifts"
          before={before.fully_filled_shifts}
          after={after.fully_filled_shifts}
        />

        <MetricComparison
          label="Open slots"
          before={before.open_slots}
          after={after.open_slots}
          lowerIsBetter
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Proposed assignments</p>

          <p className="mt-1 text-xl font-semibold">
            {result.proposed_assignments.length}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Execution time</p>

          <p className="mt-1 text-xl font-semibold">
            {result.execution_time_seconds.toFixed(2)} s
          </p>
        </div>
      </div>
    </section>
  );
}
