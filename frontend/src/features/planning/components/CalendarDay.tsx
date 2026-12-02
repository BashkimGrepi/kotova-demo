import { CalendarDays } from "lucide-react";

import { formatDayLabel, formatDayName } from "@/utils/dates";

import type { EmployeeResponse, ShiftResponse } from "../types/planning";

import { ShiftCard } from "./ShiftCard";
import type { ProposedAssignment } from "@/features/optimization/types/optimization";

interface CalendarDayProps {
  date: string;
  shifts: readonly ShiftResponse[];
  employeeById: ReadonlyMap<number, EmployeeResponse>;
  proposalsByShift: ReadonlyMap<number, readonly ProposedAssignment[]>;
}

export function CalendarDay({ date, shifts, employeeById, proposalsByShift }: CalendarDayProps) {
  return (
    <section
      aria-label={`${formatDayName(date)} ${formatDayLabel(date)}`}
      className="min-w-0 rounded-lg border border-slate-200 bg-slate-50"
    >
      <div className="sticky top-0 z-10 space-y-1 border-b border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            {formatDayName(date)}
          </h3>

          <span className="text-xs text-slate-500">{formatDayLabel(date)}</span>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          {shifts.length} {shifts.length === 1 ? "shift" : "shifts"}
        </p>
      </div>

      <div className="space-y-2 p-2">
        {shifts.length === 0 ? (
          <div className="flex min-h-24 flex-col items-center justify-center gap-2 text-center">
            <CalendarDays
              className="size-5 text-slate-300"
              aria-hidden="true"
            />

            <p className="text-xs text-slate-500">No shifts</p>
          </div>
        ) : (
          shifts.map((shift) => (
            <ShiftCard
              key={shift.id}
              shift={shift}
              employeeById={employeeById}
              proposals={proposalsByShift.get(shift.id) ?? []}
            />
          ))
        )}
      </div>
    </section>
  );
}
