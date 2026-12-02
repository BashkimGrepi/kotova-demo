import { apiClient } from "@/api/client";

import type {
  OptimizationRequest,
  OptimizationResponse,
  OptimizationApplyRequest,
  OptimizationApplyResponse,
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

export async function applyOptimization(
  request: OptimizationApplyRequest,
): Promise<OptimizationApplyResponse> {
  const response = await apiClient.post<OptimizationApplyResponse>(
    "/api/optimization/apply",
    request,
  );

  return response.data;
}
