export type FillStatus = "OPEN" | "PARTIALLY_FILLED" | "FILLED";

export interface EmployeeResponse {
  id: number;
  name: string;
  email: string;
  target_weekly_minutes: number;
  max_weekly_minutes: number;
  skills: string[];
  is_active: boolean;
}

export interface CustomerSummary {
  id: number;
  name: string;
  address: string;
}

export interface AssignmentResponse {
  id: number;
  shift_id: number;
  employee_id: number;
  created_at: string;
}

export interface ShiftResponse {
  id: number;
  customer_id: number;
  start_time: string;
  end_time: string;
  required_employees: number;
  required_skill: string;
  status: string;

  customer: CustomerSummary;
  assignment: AssignmentResponse[];

  duration_minutes: number;
  assigned_employees: number;
  open_slots: number;
  fill_status: FillStatus;
}

export interface EmployeeWorkload {
  employee_id: number;
  assigned_minutes: number;
  target_weekly_minutes: number;
  max_weekly_minutes: number;
  remaining_minutes: number;
}

export interface PlanningMetrics {
  total_shifts: number;
  fully_filled_shifts: number;
  partially_filled_shifts: number;
  open_shifts: number;
  required_slots: number;
  assigned_slots: number;
  open_slots: number;
  fill_rate: number;
}

export interface PlanningBoardResponse {
  week_start: string;
  week_end: string;

  employees: EmployeeResponse[];
  shifts: ShiftResponse[];
  unavailabilities: unknown[];
  workloads: EmployeeWorkload[];
  metrics: PlanningMetrics;
}

export interface PlanningMetrics {
  total_shifts: number;
  fully_filled_shifts: number;
  partially_filled_shifts: number;
  open_shifts: number;
  required_slots: number;
  assigned_slots: number;
  open_slots: number;
  fill_rate: number;
}

export interface EmployeeWorkload {
  employee_id: number;
  assigned_minutes: number;
  target_weekly_minutes: number;
  max_weekly_minutes: number;
  remaining_minutes: number;
}