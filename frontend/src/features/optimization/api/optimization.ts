import { apiClient } from "@/api/client";

import type {
  OptimizationRequest,
  OptimizationResponse,
  OptimizationApplyRequest,
  OptimizationApplyResponse,
} from "../types/optimization";
import { MUTATION_TIMEOUT_MS, OPTIMIZATION_TIMEOUT_MS } from "@/config/constants";


export async function runOptimization(
  request: OptimizationRequest,
): Promise<OptimizationResponse> {
  const response = await apiClient.post<OptimizationResponse>(
    "/api/optimization/run",
    request,
    {
      timeout: MUTATION_TIMEOUT_MS,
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
    {
      timeout: OPTIMIZATION_TIMEOUT_MS,
    }
  );

  return response.data;
}
