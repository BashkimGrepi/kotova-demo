import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function EmployeeWorkloads() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Employee workloads</CardTitle>

        <p className="text-sm text-slate-500">
          Assigned hours, weekly targets and maximum working hours.
        </p>
      </CardHeader>

      <CardContent>
        <div className="flex min-h-24 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-500">
            Employee workload data is not connected yet.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
