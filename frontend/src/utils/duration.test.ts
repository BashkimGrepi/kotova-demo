import { describe, expect, it } from "vitest";

import { formatDuration } from "./duration";

describe("formatDuration", () => {
  describe("zero duration", () => {
    it("formats zero minutes", () => {
      expect(formatDuration(0)).toBe("0 h");
    });
  });

  describe("minutes only", () => {
    it.each([
      [1, "1 min"],
      [15, "15 min"],
      [30, "30 min"],
      [59, "59 min"],
    ])("formats %i minutes as %s", (minutes, expected) => {
      expect(formatDuration(minutes)).toBe(expected);
    });
  });

  describe("whole hours", () => {
    it.each([
      [60, "1 h"],
      [120, "2 h"],
      [180, "3 h"],
      [480, "8 h"],
      [2400, "40 h"],
    ])("formats %i minutes as %s", (minutes, expected) => {
      expect(formatDuration(minutes)).toBe(expected);
    });
  });

  describe("hours and minutes", () => {
    it.each([
      [61, "1 h 1 min"],
      [75, "1 h 15 min"],
      [90, "1 h 30 min"],
      [119, "1 h 59 min"],
      [150, "2 h 30 min"],
      [2250, "37 h 30 min"],
    ])("formats %i minutes as %s", (minutes, expected) => {
      expect(formatDuration(minutes)).toBe(expected);
    });
  });

  describe("negative durations", () => {
    it.each([
      [-1, "-1 min"],
      [-30, "-30 min"],
      [-60, "-1 h"],
      [-90, "-1 h 30 min"],
      [-2250, "-37 h 30 min"],
    ])("formats %i minutes as %s", (minutes, expected) => {
      expect(formatDuration(minutes)).toBe(expected);
    });
  });

  describe("employee weekly workloads", () => {
    it("formats a full-time weekly target", () => {
      expect(formatDuration(2250)).toBe("37 h 30 min");
    });

    it("formats a full-time weekly maximum", () => {
      expect(formatDuration(2400)).toBe("40 h");
    });

    it("formats a part-time weekly target", () => {
      expect(formatDuration(900)).toBe("15 h");
    });

    it("formats remaining weekly working time", () => {
      const maxWeeklyMinutes = 2400;
      const assignedMinutes = 2175;

      const remainingMinutes = maxWeeklyMinutes - assignedMinutes;

      expect(formatDuration(remainingMinutes)).toBe("3 h 45 min");
    });
  });
});
