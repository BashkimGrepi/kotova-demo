import { describe, expect, it } from "vitest";

import { ApiError } from "./errors";
import {
  isUncertainOperationOutcome,
  isStaleOptimizationError,
} from "./operationErrors";

describe("isUncertainOperationOutcome", () => {
  describe("uncertain outcomes", () => {
    it.each([
      "NETWORK_ERROR",
      "REQUEST_TIMEOUT",
      "REQUEST_CANCELLED",
      "UNEXPECTED_ERROR",
    ])("returns true for %s without HTTP status", (code) => {
      const error = new ApiError(
        code,
        "Request outcome could not be confirmed.",
      );

      expect(isUncertainOperationOutcome(error)).toBe(true);
    });

    it.each([500, 501, 502, 503, 504, 599])(
      "returns true for HTTP %i",
      (status) => {
        const error = new ApiError("SERVER_ERROR", "Server error.", status);

        expect(isUncertainOperationOutcome(error)).toBe(true);
      },
    );

    it.each([
      { label: "native Error", value: new Error("Failure") },
      { label: "TypeError", value: new TypeError("Failure") },
      { label: "string", value: "Unexpected error" },
      { label: "number", value: 123 },
      { label: "null", value: null },
      { label: "undefined", value: undefined },
      { label: "plain object", value: {} },
      { label: "array", value: [] },
    ])("returns true for $label", ({ value }) => {
      expect(isUncertainOperationOutcome(value)).toBe(true);
    });
  });

  describe("known outcomes", () => {
    it.each([400, 401, 403, 404, 409, 422, 429, 499])(
      "returns false for HTTP %i",
      (status) => {
        const error = new ApiError(
          `HTTP_${status}`,
          "Request rejected.",
          status,
        );

        expect(isUncertainOperationOutcome(error)).toBe(false);
      },
    );
  });
});

describe("isStaleOptimizationError", () => {
  describe("stale optimization errors", () => {
    it("returns true for HTTP 404", () => {
      const error = new ApiError("NOT_FOUND", "Shift not found.", 404);

      expect(isStaleOptimizationError(error)).toBe(true);
    });

    it("returns true for HTTP 409", () => {
      const error = new ApiError("SHIFT_FULL", "Shift is already full.", 409);

      expect(isStaleOptimizationError(error)).toBe(true);
    });
  });

  describe("other API errors", () => {
    it.each([400, 401, 403, 405, 422, 429, 500, 503])(
      "returns false for HTTP %i",
      (status) => {
        const error = new ApiError(`HTTP_${status}`, "Request failed.", status);

        expect(isStaleOptimizationError(error)).toBe(false);
      },
    );

    it("returns false when HTTP status is missing", () => {
      const error = new ApiError(
        "NETWORK_ERROR",
        "Unable to reach the server.",
      );

      expect(isStaleOptimizationError(error)).toBe(false);
    });
  });

  describe("non-API errors", () => {
    it.each([
      { label: "native Error", value: new Error("Failure") },
      { label: "string", value: "Unexpected error" },
      { label: "null", value: null },
      { label: "undefined", value: undefined },
      { label: "plain object", value: {} },
      { label: "array", value: [] },
      {
        label: "object containing status 409",
        value: { status: 409 },
      },
    ])("returns false for $label", ({ value }) => {
      expect(isStaleOptimizationError(value)).toBe(false);
    });
  });
});
