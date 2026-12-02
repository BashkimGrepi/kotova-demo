import { apiClient } from "@/api/client";

export async function resetDemo(): Promise<void> {
  await apiClient.post("/api/demo/reset");
}


