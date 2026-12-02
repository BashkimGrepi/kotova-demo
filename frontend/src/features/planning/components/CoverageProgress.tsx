import { ChartPie } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

import { formatPercentage } from "@/utils/formatters";

interface CoverageProgressProps {
  fillRate: number;
  assignedSlots: number;
  requiredSlots: number;
  openSlots: number;
  totalShifts: number;
}

export function CoverageProgress({
  fillRate,
  assignedSlots,
  requiredSlots,
  openSlots,
  totalShifts,
}: CoverageProgressProps) {
  const hasRequiredSlots = requiredSlots > 0;

  const progressValue = Math.min(100, Math.max(0, fillRate));

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-500">Shift coverage</p>

            <p className="mt-1 text-3xl font-semibold text-slate-900">
              {hasRequiredSlots ? formatPercentage(fillRate) : "—"}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {assignedSlots} / {requiredSlots} assigned slots
            </p>
          </div>

          <div className="rounded-lg bg-blue-50 p-3">
            <ChartPie className="size-6 text-blue-600" aria-hidden="true" />
          </div>
        </div>

        {hasRequiredSlots && (
          <div
            role="progressbar"
            aria-label="Shift coverage"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressValue}
            className="h-2 overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${progressValue}%` }}
            />
          </div>
        )}

        <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
          <span>
            {hasRequiredSlots
              ? `${openSlots} employee slots remaining`
              : "No employee slots required"}
          </span>

          <span>{totalShifts} scheduled shifts</span>
        </div>
      </CardContent>
    </Card>
  );
}
