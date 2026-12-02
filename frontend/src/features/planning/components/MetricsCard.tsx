import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

interface MetricCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  variant: "success" | "warning" | "danger";
}

const variantStyles = {
  success: "bg-green-50 text-green-600",
  warning: "bg-amber-50 text-amber-600",
  danger: "bg-red-50 text-red-600",
} as const;

export function MetricCard({
  label,
  value,
  icon: Icon,
  variant,
}: MetricCardProps) {
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className={`inline-flex rounded-lg p-2 ${variantStyles[variant]}`}>
          <Icon className="size-5" aria-hidden="true" />
        </div>

        <div>
          <p className="text-sm text-slate-500">{label}</p>

          <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
