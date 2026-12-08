import { useQuery } from "@tanstack/react-query";

import { getPlanningBoard } from "../api/planningApi";
import { planningKeys } from "../api/planningKeys";
import { ApiError } from "@/api/errors";

export function usePlanningBoard(weekStart: string, enabled = true) {
  return useQuery({
    queryKey: planningKeys.week(weekStart),

    queryFn: () => getPlanningBoard(weekStart),

    enabled,

    staleTime: 30_000,
    retry: (failureCount, error) => {
      if (failureCount >= 1) {
        return false;
      }

      if (!(error instanceof ApiError)) {
        return false;
      }

      if (error.code === "NETWORK_ERROR") {
        return true;
      }

      return (
        error.status === 502 ||
        error.status === 503 ||
        error.status === 504
      );
    },
    retryDelay: 2_000,
    networkMode: "always",
    refetchOnWindowFocus: false,
  });
}
