import { useMutation } from "@tanstack/react-query";

import type { ApiError } from "@/api/errors";

import { runOptimization } from "../api/optimization";

import type {
  OptimizationRequest,
  OptimizationResponse,
} from "../types/optimization";

export function useRunOptimization() {
  return useMutation<OptimizationResponse, ApiError, OptimizationRequest>({
    mutationFn: runOptimization,
    retry: false,
  });
}
