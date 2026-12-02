import type {
  PlanningMetrics,
  EmployeeWorkload,
  AssignmentResponse,
} from "@/features/planning/types/planning";

export type SolverStatus =
  | "OPTIMAL"
  | "FEASIBLE"
  | "INFEASIBLE"
  | "UNKNOWN"
  | "MODEL_INVALID"
  | "NO_CANDIDATES";

export interface OptimizationRequest {
  week_start: string;
}

export interface ProposedAssignment {
  shift_id: number;
  employee_id: number;
}

export interface RejectionReason {
  code: string;
  message: string;
  employee_count: number;
}

export interface UnfilledShift {
  shift_id: number;
  required_employees: number;
  assigned_before: number;
  proposed_count: number;
  remaining_slots: number;
  eligible_candidate_count: number;
  rejection_reasons: RejectionReason[];
  explanation: string;
}

export interface OptimizationMetrics {
  before: PlanningMetrics;
  after: PlanningMetrics;
}

export interface OptimizationWorkloads {
  before: EmployeeWorkload[];
  after: EmployeeWorkload[];
}

export interface OptimizationResponse {
  solver_status: SolverStatus;
  week_start: string;
  proposed_assignments: ProposedAssignment[];
  unfilled_shifts: UnfilledShift[];
  metrics: OptimizationMetrics;
  workloads: OptimizationWorkloads;
  decision_variable_count: number;
  execution_time_seconds: number;
}

export interface OptimizationApplyRequest {
  week_start: string;
  proposed_assignments: ProposedAssignment[];
}

export interface OptimizationApplyResponse {
  created_count: number;
  assignments: AssignmentResponse[];
}