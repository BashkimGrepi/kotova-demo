import { apiClient } from "@/api/client";
import { PLANNING_BOARD_TIMEOUT_MS } from "@/config/constants";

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
      timeout: PLANNING_BOARD_TIMEOUT_MS,
    },
  );

  return response.data;
}
