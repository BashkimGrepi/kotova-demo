import { apiClient } from "@/api/client";

import type { PlanningBoardResponse } from "../types/planning";

export async function getPlanningBoard(
  weekStart: string,
): Promise<PlanningBoardResponse> {
  const response = await apiClient.get<PlanningBoardResponse>(
    "/api/planning-board",
    {
      params: {
        week_start: weekStart,
      },
    },
  );

  return response.data;
}
