import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";


interface OptimizationControlsProps {
  openSlots: number;
}

export function OptimizationControls({ openSlots }: OptimizationControlsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-5 text-blue-600" aria-hidden="true" />
          Optimization assistant
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        <div>
          <p className="text-3xl font-semibold text-slate-900">{openSlots}</p>

          <p className="mt-1 text-sm text-slate-500">Open employee slots</p>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          Generate employee assignments based on availability, required skills
          and weekly working hour limits.
        </p>

        <div className="border-t border-slate-200 pt-4">
          <h3 className="text-sm font-medium text-slate-900">
            Shifts requiring attention
          </h3>

          <p className="mt-3 text-sm text-slate-500">
            Planning data is not connected yet.
          </p>
        </div>

        <Button
          className="w-full bg-blue-600 text-white hover:bg-blue-700"
          disabled
        >
          <Sparkles className="size-4" />
          Run optimization
        </Button>
      </CardContent>
    </Card>
  );
}
