import { LoaderCircle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

export function PlanningBoardLoading() {
  return (
    <Card>
      <CardContent
        role="status"
        className="flex min-h-64 flex-col items-center justify-center gap-3"
      >
        <LoaderCircle
          className="size-8 animate-spin text-blue-600"
          aria-hidden="true"
        />

        <p className="font-medium text-slate-900">Loading planning board</p>

        <p className="text-sm text-slate-500">
          Retrieving weekly planning data...
        </p>
      </CardContent>
    </Card>
  );
}
