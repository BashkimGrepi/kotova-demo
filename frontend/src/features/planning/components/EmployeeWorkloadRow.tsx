import { UserRound } from "lucide-react";

import { formatDuration } from "@/utils/duration";

import type { EmployeeResponse, EmployeeWorkload } from "../types/planning";

import { WorkloadProgress } from "./WorkloadProgress";

interface EmployeeWorkloadRowProps {
  workload: EmployeeWorkload;
  employee: EmployeeResponse | undefined;
  previousWorkload?: EmployeeWorkload;
}

export function EmployeeWorkloadRow({
  workload,
  employee,
  previousWorkload, 
}: EmployeeWorkloadRowProps) {
  
  const previousMinutes = previousWorkload?.assigned_minutes;

  const addedMinutes =
    previousMinutes === undefined
      ? null
      : workload.assigned_minutes - previousMinutes;

  const isOverCapacity =
    workload.assigned_minutes > workload.max_weekly_minutes;

  const remainingStyle = isOverCapacity
    ? "text-red-600"
    : workload.remaining_minutes > 0
      ? "text-green-700"
      : "text-amber-700";

  return (
    <tr className="border-b border-slate-100 last:border-b-0">
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
            <UserRound className="size-4 text-slate-500" aria-hidden="true" />
          </div>

          <div>
            <p className="text-sm font-medium text-slate-900">
              {employee?.name ?? `Unknown employee (#${workload.employee_id})`}
            </p>

            {employee?.is_active === false && (
              <p className="text-xs text-slate-500">Inactive</p>
            )}
          </div>
        </div>
      </td>

      <td className="min-w-52 px-4 py-4">
        <WorkloadProgress
          assignedMinutes={workload.assigned_minutes}
          targetMinutes={workload.target_weekly_minutes}
          maxMinutes={workload.max_weekly_minutes}
          previousMinutes={previousMinutes}
        />
      </td>

      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-medium tabular-nums text-slate-900">
        {previousMinutes !== undefined && addedMinutes !== null ? (
          <div className="space-y-1">
            <div className="flex items-center justify-end gap-2">
              <span className="text-slate-500">
                {formatDuration(previousMinutes)}
              </span>

              <span aria-hidden="true">→</span>

              <span>{formatDuration(workload.assigned_minutes)}</span>
            </div>

            <p
              className={`text-xs ${
                addedMinutes > 0
                  ? "text-emerald-700"
                  : addedMinutes < 0
                    ? "text-red-700"
                    : "text-slate-500"
              }`}
            >
              {addedMinutes > 0 ? "+" : addedMinutes < 0 ? "-" : ""}
              {formatDuration(Math.abs(addedMinutes))}
            </p>
          </div>
        ) : (
          formatDuration(workload.assigned_minutes)
        )}
      </td>

      <td className="whitespace-nowrap px-4 py-4 text-right text-sm tabular-nums text-slate-600">
        {formatDuration(workload.target_weekly_minutes)}
      </td>

      <td
        className={`whitespace-nowrap px-4 py-4 text-right text-sm font-medium tabular-nums ${remainingStyle}`}
      >
        {formatDuration(workload.remaining_minutes)}
      </td>
    </tr>
  );
}
