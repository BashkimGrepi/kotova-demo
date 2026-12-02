import { UserRound } from "lucide-react";

import { formatDuration } from "@/utils/duration";

import type { EmployeeResponse, EmployeeWorkload } from "../types/planning";

import { WorkloadProgress } from "./WorkloadProgress";

interface EmployeeWorkloadRowProps {
  workload: EmployeeWorkload;
  employee: EmployeeResponse | undefined;
}

export function EmployeeWorkloadRow({
  workload,
  employee,
}: EmployeeWorkloadRowProps) {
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
        />
      </td>

      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-medium tabular-nums text-slate-900">
        {formatDuration(workload.assigned_minutes)}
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
