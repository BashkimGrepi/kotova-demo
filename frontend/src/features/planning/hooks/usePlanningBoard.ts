import { useQuery } from "@tanstack/react-query";

import { getPlanningBoard } from "../api/planningApi";
import { planningKeys } from "../api/planningKeys";

export function usePlanningBoard(weekStart: string) {
  return useQuery({
    queryKey: planningKeys.week(weekStart),

    queryFn: () => getPlanningBoard(weekStart),

    staleTime: 30_000,

    retry: false,

    refetchOnWindowFocus: false,
  });
}
