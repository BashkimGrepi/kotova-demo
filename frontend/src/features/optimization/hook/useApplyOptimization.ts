import { useMutation } from "@tanstack/react-query";

import type { ApiError } from "@/api/errors";

import { applyOptimization } from "../api/optimization";

import type {
  OptimizationApplyRequest,
  OptimizationApplyResponse,
} from "../types/optimization";

export function useApplyOptimization() {
  return useMutation<
    OptimizationApplyResponse,
    ApiError,
    OptimizationApplyRequest
  >({
    mutationFn: applyOptimization,
    retry: false,
  });
}
