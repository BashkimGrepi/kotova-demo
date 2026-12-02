import { CheckCircle, CircleDashed, CircleAlert } from "lucide-react";

import type { PlanningMetrics as PlanningMetricsData } from "../types/planning";

import { CoverageProgress } from "./CoverageProgress";
import { MetricCard } from "./MetricsCard";

interface PlanningMetricsProps {
  metrics: PlanningMetricsData;
}

export function PlanningMetrics({ metrics }: PlanningMetricsProps) {
  return (
    <section aria-label="Planning metrics" className="space-y-3">
      <CoverageProgress
        fillRate={metrics.fill_rate}
        assignedSlots={metrics.assigned_slots}
        requiredSlots={metrics.required_slots}
        openSlots={metrics.open_slots}
        totalShifts={metrics.total_shifts}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard
          label="Filled shifts"
          value={metrics.fully_filled_shifts}
          icon={CheckCircle}
          variant="success"
        />

        <MetricCard
          label="Partially filled"
          value={metrics.partially_filled_shifts}
          icon={CircleDashed}
          variant="warning"
        />

        <MetricCard
          label="Open shifts"
          value={metrics.open_shifts}
          icon={CircleAlert}
          variant="danger"
        />
      </div>
    </section>
  );
}
