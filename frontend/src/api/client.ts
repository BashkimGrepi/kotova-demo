import axios from "axios";

import { normalizeApiError } from "./errors";
import { env } from "@/config/env";
import { DEFAULT_API_TIMEOUT_MS } from "@/config/constants";

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: DEFAULT_API_TIMEOUT_MS,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeApiError(error)),
);
