import { ApiError } from "@/api/errors";

interface PlanningErrorFeedback {
  title: string;
  description: string;
}

export function getPlanningErrorFeedback(
  error: unknown,
): PlanningErrorFeedback {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "REQUEST_TIMEOUT":
        return {
          title: "Server response timed out",
          description: "The server did not respond in time. Please try again.",
        };

      case "NETWORK_ERROR":
        return {
          title: "Unable to connect to the server",
          description: "Check your internet connection and try again.",
        };

      case "SERVER_ERROR":
        return {
          title: "Server temporarily unavailable",
          description:
            "The server encountered an error. Please try again shortly.",
        };

      case "REQUEST_CANCELLED":
        return {
          title: "Request cancelled",
          description: "The request was cancelled. Please try again.",
        };

      default:
        return {
          title: "Unable to load planning board",
          description: error.message,
        };
    }
  }

  return {
    title: "Something went wrong",
    description: "An unexpected error occurred. Please try again.",
  };
}
