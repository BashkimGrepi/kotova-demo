import {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

import { describe, expect, it } from "vitest";

import { ApiError, normalizeApiError } from "./errors";

function createAxiosError(status: number, data: unknown): AxiosError<unknown> {
  const config: InternalAxiosRequestConfig = {
    headers: new AxiosHeaders(),
  };

  const response: AxiosResponse<unknown> = {
    status,
    data,
    statusText: "",
    headers: {},
    config,
  };

  return new AxiosError(
    `Request failed with status code ${status}`,
    status >= 500 ? "ERR_BAD_RESPONSE" : "ERR_BAD_REQUEST",
    config,
    undefined,
    response,
  );
}

describe("ApiError", () => {
  it("creates an Error instance with API-specific properties", () => {
    const error = new ApiError("SHIFT_FULL", "The shift is already full.", 409);

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.name).toBe("ApiError");
    expect(error.code).toBe("SHIFT_FULL");
    expect(error.message).toBe("The shift is already full.");
    expect(error.status).toBe(409);
    expect(error.details).toEqual([]);
  });

  it("supports errors without an HTTP status", () => {
    const error = new ApiError("NETWORK_ERROR", "Unable to reach the server.");

    expect(error.status).toBeUndefined();
    expect(error.details).toEqual([]);
  });

  it("preserves validation details", () => {
    const details = [
      {
        location: "body.employee_id",
        message: "Field required",
        type: "missing",
      },
    ];

    const error = new ApiError(
      "VALIDATION_ERROR",
      "The request contains invalid data.",
      422,
      details,
    );

    expect(error.details).toEqual(details);
  });
});

describe("normalizeApiError", () => {
  describe("existing ApiError instances", () => {
    it("returns an existing ApiError without wrapping it again", () => {
      const original = new ApiError(
        "SHIFT_FULL",
        "The shift is already full.",
        409,
      );

      expect(normalizeApiError(original)).toBe(original);
    });
  });

  describe("unexpected errors", () => {
    it.each([
      new Error("Unexpected failure"),
      "Something went wrong",
      null,
      undefined,
      123,
      {},
      [],
    ])("normalizes non-Axios errors", (value) => {
      const error = normalizeApiError(value);

      expect(error).toBeInstanceOf(ApiError);
      expect(error.code).toBe("UNEXPECTED_ERROR");
      expect(error.message).toBe("An unexpected error occurred.");
      expect(error.status).toBeUndefined();
      expect(error.details).toEqual([]);
    });
  });

  describe("cancelled requests", () => {
    it("normalizes a cancelled request", () => {
      const original = new AxiosError("Request cancelled", "ERR_CANCELED");

      const error = normalizeApiError(original);

      expect(error.code).toBe("REQUEST_CANCELLED");
      expect(error.message).toBe("The request was cancelled.");
      expect(error.status).toBeUndefined();
    });
  });

  describe("request timeouts", () => {
    it.each(["ECONNABORTED", "ETIMEDOUT"])(
      "normalizes timeout code %s",
      (code) => {
        const original = new AxiosError("Request timed out", code);

        const error = normalizeApiError(original);

        expect(error.code).toBe("REQUEST_TIMEOUT");
        expect(error.message).toBe("The request timed out. Please try again.");
        expect(error.status).toBeUndefined();
      },
    );
  });

  describe("network errors", () => {
    it("normalizes a network error without a response", () => {
      const original = new AxiosError("Network Error", "ERR_NETWORK");

      const error = normalizeApiError(original);

      expect(error.code).toBe("NETWORK_ERROR");
      expect(error.message).toBe(
        "Unable to reach the server. Check your connection.",
      );
      expect(error.status).toBeUndefined();
    });

    it("handles Axios errors without a response or error code", () => {
      const original = new AxiosError("Connection failed");

      const error = normalizeApiError(original);

      expect(error.code).toBe("NETWORK_ERROR");
    });
  });

  describe("server errors", () => {
    it.each([500, 502, 503, 504])(
      "normalizes HTTP %i as SERVER_ERROR",
      (status) => {
        const original = createAxiosError(status, {
          detail: "Internal server failure",
        });

        const error = normalizeApiError(original);

        expect(error.code).toBe("SERVER_ERROR");
        expect(error.message).toBe(
          "The server encountered an unexpected error.",
        );
        expect(error.status).toBe(status);
        expect(error.details).toEqual([]);
      },
    );

    it("does not expose internal backend error messages", () => {
      const original = createAxiosError(500, {
        code: "DATABASE_ERROR",
        message: "Internal database connection details",
      });

      const error = normalizeApiError(original);

      expect(error.code).toBe("SERVER_ERROR");
      expect(error.message).not.toContain("database");
    });

    it("handles an HTML server error response", () => {
      const original = createAxiosError(502, "<html>Bad Gateway</html>");

      const error = normalizeApiError(original);

      expect(error.code).toBe("SERVER_ERROR");
      expect(error.status).toBe(502);
    });
  });

  describe("business rule errors", () => {
    it.each([
      ["EMPLOYEE_INACTIVE", "The employee is inactive."],
      ["SHIFT_NOT_PENDING", "The shift is not pending."],
      ["SHIFT_FULL", "The shift is already full."],
      ["MISSING_SKILL", "The employee does not have the required skill."],
      ["ALREADY_ASSIGNED", "The employee is already assigned."],
      ["SHIFT_OVERLAP", "The employee has an overlapping shift."],
      ["EMPLOYEE_UNAVAILABLE", "The employee is unavailable."],
      ["WEEKLY_LIMIT_EXCEEDED", "The weekly working limit would be exceeded."],
    ])("preserves business rule error %s", (code, message) => {
      const original = createAxiosError(409, {
        code,
        message,
      });

      const error = normalizeApiError(original);

      expect(error.code).toBe(code);
      expect(error.message).toBe(message);
      expect(error.status).toBe(409);
      expect(error.details).toEqual([]);
    });

    it("preserves a structured not-found error", () => {
      const original = createAxiosError(404, {
        code: "NOT_FOUND",
        message: "Shift not found.",
      });

      const error = normalizeApiError(original);

      expect(error.code).toBe("NOT_FOUND");
      expect(error.message).toBe("Shift not found.");
      expect(error.status).toBe(404);
    });
  });

  describe("validation errors", () => {
    it("normalizes a FastAPI validation error", () => {
      const original = createAxiosError(422, {
        detail: [
          {
            loc: ["body", "employee_id"],
            msg: "Field required",
            type: "missing",
          },
        ],
      });

      const error = normalizeApiError(original);

      expect(error.code).toBe("VALIDATION_ERROR");
      expect(error.message).toBe("The request contains invalid data.");
      expect(error.status).toBe(422);

      expect(error.details).toEqual([
        {
          location: "body.employee_id",
          message: "Field required",
          type: "missing",
        },
      ]);
    });

    it("normalizes multiple validation errors", () => {
      const original = createAxiosError(422, {
        detail: [
          {
            loc: ["body", "employee_id"],
            msg: "Field required",
            type: "missing",
          },
          {
            loc: ["body", "shift_id"],
            msg: "Input should be a valid integer",
            type: "int_parsing",
          },
        ],
      });

      const error = normalizeApiError(original);

      expect(error.details).toEqual([
        {
          location: "body.employee_id",
          message: "Field required",
          type: "missing",
        },
        {
          location: "body.shift_id",
          message: "Input should be a valid integer",
          type: "int_parsing",
        },
      ]);
    });

    it("handles numeric indexes in validation locations", () => {
      const original = createAxiosError(422, {
        detail: [
          {
            loc: ["body", "proposed_assignments", 0, "employee_id"],
            msg: "Field required",
            type: "missing",
          },
        ],
      });

      const error = normalizeApiError(original);

      expect(error.details[0]?.location).toBe(
        "body.proposed_assignments.0.employee_id",
      );
    });

    it("handles missing validation details", () => {
      const original = createAxiosError(422, {});

      const error = normalizeApiError(original);

      expect(error.code).toBe("VALIDATION_ERROR");
      expect(error.details).toEqual([]);
    });

    it("handles validation details that are not arrays", () => {
      const original = createAxiosError(422, {
        detail: "Invalid request",
      });

      const error = normalizeApiError(original);

      expect(error.code).toBe("VALIDATION_ERROR");
      expect(error.details).toEqual([]);
    });

    it("ignores malformed validation detail entries", () => {
      const original = createAxiosError(422, {
        detail: [
          null,
          undefined,
          "invalid",
          123,
          [],
          {
            loc: ["body", "week_start"],
            msg: "Invalid date",
            type: "date_parsing",
          },
        ],
      });

      const error = normalizeApiError(original);

      expect(error.details).toEqual([
        {
          location: "body.week_start",
          message: "Invalid date",
          type: "date_parsing",
        },
      ]);
    });

    it("uses safe defaults for missing validation fields", () => {
      const original = createAxiosError(422, {
        detail: [{}],
      });

      const error = normalizeApiError(original);

      expect(error.details).toEqual([
        {
          location: "unknown",
          message: "Invalid value.",
          type: "validation_error",
        },
      ]);
    });

    it("uses safe defaults for invalid validation field types", () => {
      const original = createAxiosError(422, {
        detail: [
          {
            loc: "body.employee_id",
            msg: 123,
            type: null,
          },
        ],
      });

      const error = normalizeApiError(original);

      expect(error.details).toEqual([
        {
          location: "unknown",
          message: "Invalid value.",
          type: "validation_error",
        },
      ]);
    });
  });

  describe("HTTP errors with string details", () => {
    it.each([
      [400, "Bad request"],
      [401, "Not authenticated"],
      [403, "Forbidden"],
      [404, "Not found"],
      [405, "Method not allowed"],
      [409, "Conflict"],
    ])("normalizes HTTP %i", (status, detail) => {
      const original = createAxiosError(status, {
        detail,
      });

      const error = normalizeApiError(original);

      expect(error.code).toBe(`HTTP_${status}`);
      expect(error.message).toBe(detail);
      expect(error.status).toBe(status);
    });
  });

  describe("fallback HTTP errors", () => {
    it.each([
      null,
      undefined,
      "",
      "Bad request",
      "<html>Error</html>",
      [],
      123,
      {},
      { code: "INVALID_REQUEST" },
      { message: "Invalid request" },
      { code: 123, message: "Invalid request" },
      { code: "INVALID_REQUEST", message: null },
      { detail: { message: "Invalid request" } },
    ])("handles unsupported response bodies", (data) => {
      const original = createAxiosError(400, data);

      const error = normalizeApiError(original);

      expect(error.code).toBe("HTTP_400");
      expect(error.message).toBe("The request could not be completed.");
      expect(error.status).toBe(400);
      expect(error.details).toEqual([]);
    });
  });

  describe("error handling priority", () => {
    it("prioritizes server errors over structured error bodies", () => {
      const original = createAxiosError(500, {
        code: "SHIFT_FULL",
        message: "The shift is already full.",
      });

      const error = normalizeApiError(original);

      expect(error.code).toBe("SERVER_ERROR");
    });

    it("prioritizes structured errors over validation errors", () => {
      const original = createAxiosError(422, {
        code: "CUSTOM_VALIDATION_ERROR",
        message: "Custom validation message",
        detail: [
          {
            loc: ["body", "employee_id"],
            msg: "Field required",
            type: "missing",
          },
        ],
      });

      const error = normalizeApiError(original);

      expect(error.code).toBe("CUSTOM_VALIDATION_ERROR");
      expect(error.message).toBe("Custom validation message");
      expect(error.status).toBe(422);
      expect(error.details).toEqual([]);
    });

    it("prioritizes cancellation over missing responses", () => {
      const original = new AxiosError("Cancelled", "ERR_CANCELED");

      expect(normalizeApiError(original).code).toBe("REQUEST_CANCELLED");
    });

    it("prioritizes timeouts over missing responses", () => {
      const original = new AxiosError("Timeout", "ECONNABORTED");

      expect(normalizeApiError(original).code).toBe("REQUEST_TIMEOUT");
    });
  });
});
