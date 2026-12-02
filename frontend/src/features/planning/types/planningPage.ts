export interface OperationFeedback {
  type: "success" | "warning" | "error";
  message: string;
}

export type PlanningOperation =
  | "idle"
  | "optimizing"
  | "applying"
  | "resetting";
