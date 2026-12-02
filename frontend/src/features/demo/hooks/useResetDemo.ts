import { useMutation } from "@tanstack/react-query";

import type { ApiError } from "@/api/errors";

import { resetDemo } from "../api/demoApi";

export function useResetDemo() {
  return useMutation<void, ApiError, void>({
    mutationFn: resetDemo,
    retry: false,
  });
}
