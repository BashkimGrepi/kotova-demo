import { describe, expect, it } from "vitest";

import {
  shiftWeek,
  getWeekNumber,
  getWeekYear,
  formatWeekRange,
  getWeekDays,
  getHelsinkiDate,
  formatHelsinkiTime,
  formatDayName,
  formatDayLabel,
  formatShiftTimeRange,
} from "./dates";

describe("shiftWeek", () => {
  it("moves to the next week", () => {
    expect(shiftWeek("2026-11-30", 1)).toBe("2026-12-07");
  });

  it("moves to the previous week", () => {
    expect(shiftWeek("2026-11-30", -1)).toBe("2026-11-23");
  });

  it("supports moving multiple weeks", () => {
    expect(shiftWeek("2026-11-30", 2)).toBe("2026-12-14");
  });

  it("returns the same date when amount is zero", () => {
    expect(shiftWeek("2026-11-30", 0)).toBe("2026-11-30");
  });

  it("handles year boundaries", () => {
    expect(shiftWeek("2026-12-28", 1)).toBe("2027-01-04");
  });

  it("handles daylight saving time transitions", () => {
    expect(shiftWeek("2026-03-23", 1)).toBe("2026-03-30");
  });

  it.each([
    "",
    "invalid-date",
    "2026-02-30",
    "2026-13-01",
    "2026-1-5",
    "2026-11-30T00:00:00Z",
  ])("rejects invalid date: %s", (value) => {
    expect(() => shiftWeek(value, 1)).toThrow(`Invalid date: ${value}`);
  });
});

describe("getWeekNumber", () => {
  it.each([
    ["2026-11-30", 49],
    ["2026-12-07", 50],
    ["2026-12-14", 51],
    ["2026-12-28", 53],
    ["2027-01-01", 53],
    ["2027-01-04", 1],
  ])("returns the ISO week number for %s", (date, expected) => {
    expect(getWeekNumber(date)).toBe(expected);
  });
});

describe("getWeekYear", () => {
  it("returns the ISO week year for a regular date", () => {
    expect(getWeekYear("2026-11-30")).toBe(2026);
  });

  it("handles dates belonging to the previous ISO week year", () => {
    expect(getWeekYear("2027-01-01")).toBe(2026);
  });

  it("handles dates belonging to the next ISO week year", () => {
    expect(getWeekYear("2025-12-29")).toBe(2026);
  });
});

describe("formatWeekRange", () => {
  it("formats a week within the same month", () => {
    expect(formatWeekRange("2026-12-07")).toBe("7 Dec 2026 – 13 Dec 2026");
  });

  it("formats a week crossing a month boundary", () => {
    expect(formatWeekRange("2026-11-30")).toBe("30 Nov 2026 – 6 Dec 2026");
  });

  it("formats a week crossing a year boundary", () => {
    expect(formatWeekRange("2026-12-28")).toBe("28 Dec 2026 – 3 Jan 2027");
  });
});

describe("getWeekDays", () => {
  it("returns seven consecutive dates", () => {
    expect(getWeekDays("2026-11-30")).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
  });

  it("handles year boundaries", () => {
    expect(getWeekDays("2026-12-28")).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });

  it("handles leap years", () => {
    expect(getWeekDays("2028-02-28")).toEqual([
      "2028-02-28",
      "2028-02-29",
      "2028-03-01",
      "2028-03-02",
      "2028-03-03",
      "2028-03-04",
      "2028-03-05",
    ]);
  });
});

describe("getHelsinkiDate", () => {
  it("returns the Helsinki date during winter", () => {
    expect(getHelsinkiDate("2026-12-01T10:00:00Z")).toBe("2026-12-01");
  });

  it("handles midnight boundaries during winter", () => {
    expect(getHelsinkiDate("2026-11-30T22:30:00Z")).toBe("2026-12-01");
  });

  it("handles midnight boundaries during summer", () => {
    expect(getHelsinkiDate("2026-07-01T21:30:00Z")).toBe("2026-07-02");
  });

  it("supports timestamps with explicit timezone offsets", () => {
    expect(getHelsinkiDate("2026-12-01T23:30:00+02:00")).toBe("2026-12-01");
  });

  it.each([
    "",
    "invalid-timestamp",
    "2026-12-01",
    "2026-12-01T10:00:00",
    "2026-13-01T10:00:00Z",
  ])("rejects invalid timestamp: %s", (value) => {
    expect(() => getHelsinkiDate(value)).toThrow(`Invalid timestamp: ${value}`);
  });
});

describe("formatHelsinkiTime", () => {
  it("converts UTC to Helsinki winter time", () => {
    expect(formatHelsinkiTime("2026-12-01T06:00:00Z")).toBe("08:00");
  });

  it("converts UTC to Helsinki summer time", () => {
    expect(formatHelsinkiTime("2026-07-01T06:00:00Z")).toBe("09:00");
  });

  it("formats midnight using the 24-hour clock", () => {
    expect(formatHelsinkiTime("2026-11-30T22:00:00Z")).toBe("00:00");
  });

  it("supports explicit timezone offsets", () => {
    expect(formatHelsinkiTime("2026-12-01T08:30:00+02:00")).toBe("08:30");
  });

  it("handles the transition to daylight saving time", () => {
    expect(formatHelsinkiTime("2026-03-29T00:59:00Z")).toBe("02:59");

    expect(formatHelsinkiTime("2026-03-29T01:00:00Z")).toBe("04:00");
  });

  it("handles the transition back to standard time", () => {
    expect(formatHelsinkiTime("2026-10-25T00:59:00Z")).toBe("03:59");

    expect(formatHelsinkiTime("2026-10-25T01:00:00Z")).toBe("03:00");
  });

  it("rejects timestamps without timezone information", () => {
    expect(() => formatHelsinkiTime("2026-12-01T10:00:00")).toThrow(
      "Invalid timestamp",
    );
  });
});

describe("formatDayName", () => {
  it.each([
    ["2026-11-30", "Mon"],
    ["2026-12-01", "Tue"],
    ["2026-12-02", "Wed"],
    ["2026-12-03", "Thu"],
    ["2026-12-04", "Fri"],
    ["2026-12-05", "Sat"],
    ["2026-12-06", "Sun"],
  ])("formats the weekday for %s", (date, expected) => {
    expect(formatDayName(date)).toBe(expected);
  });
});

describe("formatDayLabel", () => {
  it("formats a regular date", () => {
    expect(formatDayLabel("2026-12-07")).toBe("7 Dec");
  });

  it("formats a date at the end of a month", () => {
    expect(formatDayLabel("2026-11-30")).toBe("30 Nov");
  });
});

describe("formatShiftTimeRange", () => {
  it("formats a shift within the same Helsinki day", () => {
    expect(
      formatShiftTimeRange("2026-12-01T06:00:00Z", "2026-12-01T09:00:00Z"),
    ).toBe("08:00 – 11:00");
  });

  it("includes dates when a shift crosses midnight", () => {
    expect(
      formatShiftTimeRange("2026-12-01T20:00:00Z", "2026-12-01T23:00:00Z"),
    ).toBe("1 Dec 22:00 – 2 Dec 01:00");
  });

  it("handles shifts crossing a year boundary", () => {
    expect(
      formatShiftTimeRange("2026-12-31T20:00:00Z", "2026-12-31T23:00:00Z"),
    ).toBe("31 Dec 22:00 – 1 Jan 01:00");
  });

  it("uses Helsinki dates instead of UTC dates", () => {
    expect(
      formatShiftTimeRange("2026-12-01T22:00:00Z", "2026-12-02T02:00:00Z"),
    ).toBe("00:00 – 04:00");
  });

  it("rejects an invalid start timestamp", () => {
    expect(() =>
      formatShiftTimeRange("invalid", "2026-12-01T09:00:00Z"),
    ).toThrow("Invalid timestamp");
  });

  it("rejects an invalid end timestamp", () => {
    expect(() =>
      formatShiftTimeRange("2026-12-01T06:00:00Z", "invalid"),
    ).toThrow("Invalid timestamp");
  });
});
