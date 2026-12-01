import axios from "axios";

export interface ApiErrorDetail {
  location: string;
  message: string;
  type: string;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly details: ApiErrorDetail[];

  constructor(
    code: string,
    message: string,
    status?: number,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);

    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseValidationDetails(value: unknown): ApiErrorDetail[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isRecord).map((item) => ({
    location: Array.isArray(item.loc)
      ? item.loc.map(String).join(".")
      : "unknown",

    message: typeof item.msg === "string" ? item.msg : "Invalid value.",

    type: typeof item.type === "string" ? item.type : "validation_error",
  }));
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (!axios.isAxiosError<unknown>(error)) {
    return new ApiError("UNEXPECTED_ERROR", "An unexpected error occurred.");
  }

  if (error.code === "ERR_CANCELED") {
    return new ApiError("REQUEST_CANCELLED", "The request was cancelled.");
  }

  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return new ApiError(
      "REQUEST_TIMEOUT",
      "The request timed out. Please try again.",
    );
  }

  if (!error.response) {
    return new ApiError(
      "NETWORK_ERROR",
      "Unable to reach the server. Check your connection.",
    );
  }

  const { status, data } = error.response;

  if (status >= 500) {
    return new ApiError(
      "SERVER_ERROR",
      "The server encountered an unexpected error.",
      status,
    );
  }

  if (isRecord(data)) {
    if (typeof data.code === "string" && typeof data.message === "string") {
      return new ApiError(data.code, data.message, status);
    }

    if (status === 422) {
      return new ApiError(
        "VALIDATION_ERROR",
        "The request contains invalid data.",
        status,
        parseValidationDetails(data.detail),
      );
    }

    if (typeof data.detail === "string") {
      return new ApiError(`HTTP_${status}`, data.detail, status);
    }
  }

  return new ApiError(
    `HTTP_${status}`,
    "The request could not be completed.",
    status,
  );
}
