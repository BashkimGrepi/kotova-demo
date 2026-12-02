import { ApiError } from "@/api/errors";
import {
  isStaleOptimizationError,
  isUncertainOperationOutcome,
} from "@/api/operationErrors";

import type { OperationFeedback } from "../types/planningPage";

function getErrorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "An unexpected error occurred.";
}

function getRejectedOperationFeedback(
  error: unknown,
  refreshed: boolean,
): OperationFeedback {
  const message = getErrorMessage(error);

  return {
    type: "error",
    message: refreshed ? message : `${message} Unable to refresh the schedule.`,
  };
}

export function getApplySuccessFeedback(
  createdCount: number,
  expectedCount: number,
  refreshed: boolean,
): OperationFeedback {
  if (!refreshed) {
    return {
      type: "warning",
      message:
        `${createdCount} assignments were saved, ` +
        "but the schedule could not be refreshed. " +
        "Reload the planning board.",
    };
  }

  if (createdCount !== expectedCount) {
    return {
      type: "warning",
      message:
        `The backend reported ${createdCount} saved ` +
        `assignments instead of ${expectedCount}. ` +
        "Review the refreshed schedule.",
    };
  }

  return {
    type: "success",
    message: `${createdCount} assignments successfully saved.`,
  };
}

export function getApplyErrorFeedback(
  error: unknown,
  refreshed: boolean,
): OperationFeedback {
  if (isStaleOptimizationError(error)) {
    const message = getErrorMessage(error);

    return {
      type: "warning",
      message: refreshed
        ? `${message} The schedule has been refreshed. Run optimization again.`
        : `${message} Unable to refresh the schedule. Reload the planning board before optimizing again.`,
    };
  }

  if (isUncertainOperationOutcome(error)) {
    return {
      type: "warning",
      message: refreshed
        ? "The save result could not be confirmed. The schedule has been refreshed. Review the current assignments before running optimization again."
        : "The save result could not be confirmed, and the schedule could not be refreshed. Reload the planning board before continuing.",
    };
  }

  return getRejectedOperationFeedback(error, refreshed);
}

export function getResetSuccessFeedback(refreshed: boolean): OperationFeedback {
  return {
    type: refreshed ? "success" : "warning",
    message: refreshed
      ? "Demo data successfully restored."
      : "Demo data was restored, but the schedule could not be refreshed. Reload the planning board.",
  };
}

export function getResetErrorFeedback(
  error: unknown,
  refreshed: boolean,
): OperationFeedback {
  if (isUncertainOperationOutcome(error)) {
    return {
      type: "warning",
      message: refreshed
        ? "The reset result could not be confirmed. Review the refreshed schedule before continuing."
        : "The reset result could not be confirmed, and the schedule could not be refreshed. Reload the planning board.",
    };
  }

  return getRejectedOperationFeedback(error, refreshed);
}
