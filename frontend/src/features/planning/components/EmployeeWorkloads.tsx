import { Users } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { EmployeeResponse, EmployeeWorkload } from "../types/planning";

import { createEmployeeLookup } from "../utils/employees";

import { EmployeeWorkloadRow } from "./EmployeeWorkloadRow";

interface EmployeeWorkloadsProps {
  employees: readonly EmployeeResponse[];
  workloads: readonly EmployeeWorkload[];
  previousWorkloads?: readonly EmployeeWorkload[];
}

const employeeNameCollator = new Intl.Collator("fi-FI");

export function EmployeeWorkloads({
  employees,
  workloads,
  previousWorkloads,
}: EmployeeWorkloadsProps) {
  const employeeById = createEmployeeLookup(employees);

  //  Index previous workloads by employee ID.
  const previousWorkloadByEmployeeId = new Map(
    previousWorkloads?.map((workload) => [workload.employee_id, workload]) ??
      [],
  );

  //  Determine whether preview is active.
  const isPreview = previousWorkloads !== undefined;

  //  Sort workloads by employee name.
  const sortedWorkloads = [...workloads].sort((first, second) => {
    const firstName = employeeById.get(first.employee_id)?.name ?? "";

    const secondName = employeeById.get(second.employee_id)?.name ?? "";

    return (
      employeeNameCollator.compare(firstName, secondName) ||
      first.employee_id - second.employee_id
    );
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <Users className="size-5 text-slate-500" aria-hidden="true" />
            Employee workloads
          </CardTitle>

          <div className="flex items-center gap-3">
            {isPreview && (
              <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                Optimization preview
              </span>
            )}

            <span className="text-sm text-slate-500">
              {workloads.length}{" "}
              {workloads.length === 1 ? "employee" : "employees"}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="min-w-0 space-y-4">
        {workloads.length === 0 ? (
          <div
            role="status"
            className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg bg-slate-50"
          >
            <Users className="size-6 text-slate-300" aria-hidden="true" />

            <p className="text-sm text-slate-500">
              No employee workload data available.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[760px] text-left">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr className="text-xs font-medium text-slate-500">
                    <th scope="col" className="px-4 py-3">
                      Employee
                    </th>

                    <th scope="col" className="w-1/3 px-4 py-3">
                      Weekly workload
                    </th>

                    <th scope="col" className="px-4 py-3 text-right">
                      Assigned
                    </th>

                    <th scope="col" className="px-4 py-3 text-right">
                      Target
                    </th>

                    <th scope="col" className="px-4 py-3 text-right">
                      Remaining
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {sortedWorkloads.map((workload) => (
                    <EmployeeWorkloadRow
                      key={workload.employee_id}
                      workload={workload}
                      employee={employeeById.get(workload.employee_id)}
                      previousWorkload={previousWorkloadByEmployeeId.get(
                        workload.employee_id,
                      )}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-slate-500">
              {isPreview && (
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-slate-400" />
                  Current workload
                </div>
              )}

              {/* UPDATED: Label depends on preview state */}
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-blue-600" />

                {isPreview ? "Proposed hours" : "Assigned hours"}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="h-3 w-0.5 bg-slate-700" />
                Target hours
              </div>

              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-slate-200" />
                Maximum capacity
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
