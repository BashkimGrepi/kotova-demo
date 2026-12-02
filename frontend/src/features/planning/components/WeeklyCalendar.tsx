import { CalendarDays } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { EmployeeResponse, ShiftResponse } from "../types/planning";

import { groupShiftsByDay } from "../utils/calendar";
import { createEmployeeLookup } from "../utils/employees";

import { CalendarDay } from "./CalendarDay";
import type { ProposedAssignment } from "@/features/optimization/types/optimization";

import { groupProposalsByShift } from "@/features/optimization/utils/preview";

interface WeeklyCalendarProps {
  weekStart: string;
  shifts: readonly ShiftResponse[];
  employees: readonly EmployeeResponse[];
  proposedAssignments?: readonly ProposedAssignment[];
}

const legendItems = [
  {
    label: "Filled",
    color: "bg-green-500",
  },
  {
    label: "Partially filled",
    color: "bg-amber-500",
  },
  {
    label: "Open",
    color: "bg-red-500",
  },
  {
    label: "Cancelled",
    color: "bg-slate-400",
  },
] as const;

export function WeeklyCalendar({
  weekStart,
  shifts,
  employees,
  proposedAssignments = [],
}: WeeklyCalendarProps) {
  const calendarDays = groupShiftsByDay(shifts, weekStart);

  const employeeById = createEmployeeLookup(employees);

  const hasShifts = calendarDays.some((day) => day.shifts.length > 0);

  const proposalsByShift = groupProposalsByShift(proposedAssignments);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <CalendarDays
              className="size-5 text-slate-500"
              aria-hidden="true"
            />
            Weekly schedule
          </CardTitle>

          <span className="text-xs text-slate-500">Europe/Helsinki</span>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {legendItems.map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <span
                className={`size-2 rounded-full ${item.color}`}
                aria-hidden="true"
              />

              <span className="text-xs text-slate-500">{item.label}</span>
            </div>
          ))}
        </div>
      </CardHeader>

      <CardContent className="min-w-0 space-y-4">
        {!hasShifts && (
          <p
            role="status"
            className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500"
          >
            There are no scheduled shifts for this week.
          </p>
        )}

        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[1050px] grid-cols-7 items-stretch gap-2">
            {calendarDays.map((day) => (
              <CalendarDay
                key={day.date}
                date={day.date}
                shifts={day.shifts}
                employeeById={employeeById}
                proposalsByShift={proposalsByShift}
              />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
