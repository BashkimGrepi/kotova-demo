import type { OptimizationResponse, SolverStatus } from "../types/optimization";

interface SolverStatusInfo {
  title: string;
  message: string;
  tone: "success" | "warning" | "error" | "neutral";
}

const solverStatusInfo: Record<SolverStatus, SolverStatusInfo> = {
  OPTIMAL: {
    title: "Optimal solution found",
    message: "The optimizer found an optimal solution.",
    tone: "success",
  },

  FEASIBLE: {
    title: "Feasible solution found",
    message: "A valid solution was found, but optimality was not proven.",
    tone: "warning",
  },

  NO_CANDIDATES: {
    title: "No candidates available",
    message: "No candidate assignments were available for optimization.",
    tone: "neutral",
  },

  UNKNOWN: {
    title: "No confirmed solution",
    message: "The optimizer could not confirm a solution.",
    tone: "warning",
  },

  INFEASIBLE: {
    title: "No feasible solution",
    message: "No solution satisfies all optimization constraints.",
    tone: "warning",
  },

  MODEL_INVALID: {
    title: "Optimization model error",
    message: "The optimization model could not be processed.",
    tone: "error",
  },
};

export function getSolverStatusInfo(status: SolverStatus): SolverStatusInfo {
  return (
    solverStatusInfo[status] ?? {
      title: "Unexpected solver status",
      message: "The optimizer returned an unrecognized status.",
      tone: "error",
    }
  );
}

export function canApplyOptimization(result: OptimizationResponse): boolean {
  const hasValidSolution =
    result.solver_status === "OPTIMAL" || result.solver_status === "FEASIBLE";

  return hasValidSolution && result.proposed_assignments.length > 0;
}
