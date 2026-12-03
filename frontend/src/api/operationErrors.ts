import { ApiError } from "./errors";

export function isUncertainOperationOutcome(error: unknown): boolean {
  return (
    !(error instanceof ApiError) ||
    error.status === undefined ||
    error.status >= 500
  );
}

export function isStaleOptimizationError(error: unknown): boolean {
  return (
    error instanceof ApiError && (error.status === 404 || error.status === 409)
  );
}
