import { Card, CardContent } from "@/components/ui/card";

export function PlanningMetrics() {
  return (
    <Card>
      <CardContent className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <p className="text-sm text-slate-500">Shift coverage</p>

          <p className="mt-1 text-3xl font-semibold text-slate-900">—</p>

          <p className="mt-1 text-xs text-slate-500">
            Assigned / required slots
          </p>
        </div>

        <div>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <span className="size-2 rounded-full bg-green-500" />
            Filled shifts
          </p>

          <p className="mt-2 text-2xl font-semibold text-slate-900">—</p>
        </div>

        <div>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <span className="size-2 rounded-full bg-amber-500" />
            Partially filled
          </p>

          <p className="mt-2 text-2xl font-semibold text-slate-900">—</p>
        </div>

        <div>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <span className="size-2 rounded-full bg-red-500" />
            Open shifts
          </p>

          <p className="mt-2 text-2xl font-semibold text-slate-900">—</p>
        </div>
      </CardContent>
    </Card>
  );
}
