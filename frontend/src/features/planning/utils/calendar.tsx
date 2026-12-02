import { getHelsinkiDate, getWeekDays } from "@/utils/dates";
import type { EmployeeResponse, ShiftResponse } from "../types/planning";

export interface CalendarDayData {
  date: string;
  shifts: ShiftResponse[];
}

export function groupShiftsByDay(
  shifts: readonly ShiftResponse[],
  weekStart: string,
): CalendarDayData[] {
  const weekDays = getWeekDays(weekStart);

  const shiftsByDate = new Map<string, ShiftResponse[]>();

  for (const date of weekDays) {
    shiftsByDate.set(date, []);
  }

  for (const shift of shifts) {
    const startDate = getHelsinkiDate(shift.start_time);

    const endDate = getHelsinkiDate(shift.end_time);

    // A shift ending exactly at midnight does not
    // occupy the following calendar day.
    const lastOccupiedDate = getHelsinkiDate(
      new Date(Date.parse(shift.end_time) - 1).toISOString(),
    );

    if (lastOccupiedDate < weekStart || startDate > weekDays[6]) {
      continue;
    }

    if (endDate < startDate) {
      continue;
    }

    const displayDate = startDate < weekStart ? weekStart : startDate;

    shiftsByDate.get(displayDate)?.push(shift);
  }

  return weekDays.map((date) => {
    const dayShifts = shiftsByDate.get(date) ?? [];

    dayShifts.sort(
      (first, second) =>
        Date.parse(first.start_time) - Date.parse(second.start_time) ||
        first.id - second.id,
    );

    return {
      date,
      shifts: dayShifts,
    };
  });
}

export function createEmployeeLookup(
  employees: readonly EmployeeResponse[],
): ReadonlyMap<number, EmployeeResponse> {
  return new Map(employees.map((employee) => [employee.id, employee]));
}