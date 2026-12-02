import type { EmployeeResponse } from "../types/planning";

export function createEmployeeLookup(
  employees: readonly EmployeeResponse[],
): ReadonlyMap<number, EmployeeResponse> {
  return new Map(employees.map((employee) => [employee.id, employee]));
}
