import {
  SLOW_LOADING_THRESHOLD_SECONDS,
  SERVER_STARTUP_THRESHOLD_SECONDS,
} from "@/config/constants";

interface LoadingFeedback {
  title: string;
  description: string;
}

export function getLoadingFeedback(elapsedSeconds: number): LoadingFeedback {
  if (elapsedSeconds >= SERVER_STARTUP_THRESHOLD_SECONDS) {
    return {
      title: "Waiting for server to start",
      description:
        "The server may be waking up after a period of inactivity. This can take a minute or longer.",
    };
  }

  if (elapsedSeconds >= SLOW_LOADING_THRESHOLD_SECONDS) {
    return {
      title: "Connecting to server",
      description: "The connection is taking longer than usual.",
    };
  }

  return {
    title: "Loading planning board",
    description: "Retrieving shifts and employee workloads.",
  };
}
