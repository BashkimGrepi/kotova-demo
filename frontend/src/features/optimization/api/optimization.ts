import { apiClient } from "@/api/client";

import type {
  OptimizationRequest,
  OptimizationResponse,
} from "../types/optimization";

const OPTIMIZATION_TIMEOUT_MS = 60_000;

export async function runOptimization(
  request: OptimizationRequest,
): Promise<OptimizationResponse> {
  const response = await apiClient.post<OptimizationResponse>(
    "/api/optimization/run",
    request,
    {
      timeout: OPTIMIZATION_TIMEOUT_MS,
    },
  );

  return response.data;
}
