import { describe, expect, it } from "vitest";

import { ApiError } from "@/api/errors";

import {
  getApplySuccessFeedback,
  getApplyErrorFeedback,
  getResetSuccessFeedback,
  getResetErrorFeedback,
} from "./operationFeedback";

describe("getApplySuccessFeedback", () => {
  it("returns success when all assignments are saved and data is refreshed", () => {
    expect(getApplySuccessFeedback(12, 12, true)).toEqual({
      type: "success",
      message: "12 assignments successfully saved.",
    });
  });

  it("returns a warning when assignments are saved but refresh fails", () => {
    expect(getApplySuccessFeedback(12, 12, false)).toEqual({
      type: "warning",
      message:
        "12 assignments were saved, but the schedule could not be refreshed. Reload the planning board.",
    });
  });

  it.each([
    { created: 8, expected: 12 },
    { created: 15, expected: 12 },
    { created: 0, expected: 12 },
  ])(
    "returns a warning when $created assignments are saved instead of $expected",
    ({ created, expected }) => {
      expect(getApplySuccessFeedback(created, expected, true)).toEqual({
        type: "warning",
        message:
          `The backend reported ${created} saved ` +
          `assignments instead of ${expected}. ` +
          "Review the refreshed schedule.",
      });
    },
  );

  it("prioritizes refresh failure over assignment count mismatch", () => {
    expect(getApplySuccessFeedback(8, 12, false)).toEqual({
      type: "warning",
      message:
        "8 assignments were saved, but the schedule could not be refreshed. Reload the planning board.",
    });
  });
});

describe("getApplyErrorFeedback", () => {
  describe("stale optimization errors", () => {
    it.each([404, 409])(
      "returns a warning for HTTP %i after successful refresh",
      (status) => {
        const error = new ApiError(
          "STALE_PREVIEW",
          "The schedule has changed.",
          status,
        );

        expect(getApplyErrorFeedback(error, true)).toEqual({
          type: "warning",
          message:
            "The schedule has changed. The schedule has been refreshed. Run optimization again.",
        });
      },
    );

    it.each([404, 409])(
      "returns a warning for HTTP %i when refresh fails",
      (status) => {
        const error = new ApiError(
          "STALE_PREVIEW",
          "The schedule has changed.",
          status,
        );

        expect(getApplyErrorFeedback(error, false)).toEqual({
          type: "warning",
          message:
            "The schedule has changed. Unable to refresh the schedule. Reload the planning board before optimizing again.",
        });
      },
    );
  });

  describe("uncertain outcomes", () => {
    const uncertainErrors = [
      {
        label: "network error",
        error: new ApiError("NETWORK_ERROR", "Network unavailable."),
      },
      {
        label: "timeout",
        error: new ApiError("REQUEST_TIMEOUT", "Request timed out."),
      },
      {
        label: "server error",
        error: new ApiError("SERVER_ERROR", "Server error.", 500),
      },
      {
        label: "unknown error",
        error: new Error("Unexpected failure."),
      },
    ];

    it.each(uncertainErrors)(
      "returns a warning for $label after successful refresh",
      ({ error }) => {
        expect(getApplyErrorFeedback(error, true)).toEqual({
          type: "warning",
          message:
            "The save result could not be confirmed. The schedule has been refreshed. Review the current assignments before running optimization again.",
        });
      },
    );

    it.each(uncertainErrors)(
      "returns a warning for $label when refresh fails",
      ({ error }) => {
        expect(getApplyErrorFeedback(error, false)).toEqual({
          type: "warning",
          message:
            "The save result could not be confirmed, and the schedule could not be refreshed. Reload the planning board before continuing.",
        });
      },
    );
  });

  describe("rejected operations", () => {
    it("preserves the API error message after successful refresh", () => {
      const error = new ApiError(
        "VALIDATION_ERROR",
        "Invalid assignments.",
        422,
      );

      expect(getApplyErrorFeedback(error, true)).toEqual({
        type: "error",
        message: "Invalid assignments.",
      });
    });

    it("includes refresh failure in the error message", () => {
      const error = new ApiError(
        "VALIDATION_ERROR",
        "Invalid assignments.",
        422,
      );

      expect(getApplyErrorFeedback(error, false)).toEqual({
        type: "error",
        message: "Invalid assignments. Unable to refresh the schedule.",
      });
    });
  });
});

describe("getResetSuccessFeedback", () => {
  it("returns success when demo data is restored and refreshed", () => {
    expect(getResetSuccessFeedback(true)).toEqual({
      type: "success",
      message: "Demo data successfully restored.",
    });
  });

  it("returns a warning when demo data is restored but refresh fails", () => {
    expect(getResetSuccessFeedback(false)).toEqual({
      type: "warning",
      message:
        "Demo data was restored, but the schedule could not be refreshed. Reload the planning board.",
    });
  });
});

describe("getResetErrorFeedback", () => {
  describe("uncertain outcomes", () => {
    const uncertainErrors = [
      {
        label: "network error",
        error: new ApiError("NETWORK_ERROR", "Network unavailable."),
      },
      {
        label: "server error",
        error: new ApiError("SERVER_ERROR", "Server error.", 503),
      },
      {
        label: "unknown error",
        error: null,
      },
    ];

    it.each(uncertainErrors)(
      "returns a warning for $label after successful refresh",
      ({ error }) => {
        expect(getResetErrorFeedback(error, true)).toEqual({
          type: "warning",
          message:
            "The reset result could not be confirmed. Review the refreshed schedule before continuing.",
        });
      },
    );

    it.each(uncertainErrors)(
      "returns a warning for $label when refresh fails",
      ({ error }) => {
        expect(getResetErrorFeedback(error, false)).toEqual({
          type: "warning",
          message:
            "The reset result could not be confirmed, and the schedule could not be refreshed. Reload the planning board.",
        });
      },
    );
  });

  describe("rejected operations", () => {
    it("preserves the API error message after successful refresh", () => {
      const error = new ApiError(
        "DEMO_DISABLED",
        "Demo reset is disabled.",
        403,
      );

      expect(getResetErrorFeedback(error, true)).toEqual({
        type: "error",
        message: "Demo reset is disabled.",
      });
    });

    it("includes refresh failure in the error message", () => {
      const error = new ApiError(
        "DEMO_DISABLED",
        "Demo reset is disabled.",
        403,
      );

      expect(getResetErrorFeedback(error, false)).toEqual({
        type: "error",
        message: "Demo reset is disabled. Unable to refresh the schedule.",
      });
    });

    it.each([404, 409])(
      "does not treat HTTP %i as a stale optimization error",
      (status) => {
        const error = new ApiError("RESET_REJECTED", "Reset rejected.", status);

        expect(getResetErrorFeedback(error, true)).toEqual({
          type: "error",
          message: "Reset rejected.",
        });
      },
    );
  });
});
