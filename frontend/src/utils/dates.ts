import {
  addDays,
  addWeeks,
  format,
  getISOWeek,
  getISOWeekYear,
  isValid,
  parseISO,
} from "date-fns";

import { enGB } from "date-fns/locale";

const DATE_FORMAT = "yyyy-MM-dd";

function parseDateOnly(value: string): Date {
  const date = parseISO(value);

  if (!isValid(date) || format(date, DATE_FORMAT) !== value) {
    throw new Error(`Invalid date: ${value}`);
  }

  return date;
}

export function shiftWeek(weekStart: string, amount: number): string {
  const date = parseDateOnly(weekStart);

  return format(addWeeks(date, amount), DATE_FORMAT);
}

export function getWeekNumber(weekStart: string): number {
  return getISOWeek(parseDateOnly(weekStart));
}

export function getWeekYear(weekStart: string): number {
  return getISOWeekYear(parseDateOnly(weekStart));
}

export function formatWeekRange(weekStart: string): string {
  const start = parseDateOnly(weekStart);
  const end = addDays(start, 6);

  const startLabel = format(start, "d MMM yyyy", {
    locale: enGB,
  });

  const endLabel = format(end, "d MMM yyyy", {
    locale: enGB,
  });

  return `${startLabel} – ${endLabel}`;
}

export function getWeekDays(weekStart: string): string[] {
  const start = parseDateOnly(weekStart);

  return Array.from({ length: 7 }, (_, index) =>
    format(addDays(start, index), DATE_FORMAT),
  );
}
