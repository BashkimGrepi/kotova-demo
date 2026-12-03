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
import { env } from "@/config/env";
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

const PLANNING_TIME_ZONE = env.timezone;

const helsinkiDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: PLANNING_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const helsinkiTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: PLANNING_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function parseTimestamp(value: string): Date {
  const date = new Date(value);

  if (!isValid(date) || !/(Z|[+-]\d{2}:\d{2})$/i.test(value)) {
    throw new Error(`Invalid timestamp: ${value}`);
  }

  return date;
}

export function getHelsinkiDate(timestamp: string): string {
  const parts = helsinkiDateFormatter.formatToParts(parseTimestamp(timestamp));

  const year = parts.find((part) => part.type === "year")?.value;

  const month = parts.find((part) => part.type === "month")?.value;

  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

export function formatHelsinkiTime(timestamp: string): string {
  return helsinkiTimeFormatter.format(parseTimestamp(timestamp));
}

export function formatDayName(date: string): string {
  return format(parseDateOnly(date), "EEE", {
    locale: enGB,
  });
}

export function formatDayLabel(date: string): string {
  return format(parseDateOnly(date), "d MMM", {
    locale: enGB,
  });
}

export function formatShiftTimeRange(
  startTime: string,
  endTime: string,
): string {
  const start = formatHelsinkiTime(startTime);
  const end = formatHelsinkiTime(endTime);

  if (getHelsinkiDate(startTime) !== getHelsinkiDate(endTime)) {
    return `${formatDayLabel(getHelsinkiDate(startTime))} ${start} – ${formatDayLabel(getHelsinkiDate(endTime))} ${end}`;
  }

  return `${start} – ${end}`;
}