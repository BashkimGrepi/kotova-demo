import { ArrowRight } from "lucide-react";

interface MetricComparisonProps {
  label: string;
  before: number;
  after: number;
  suffix?: string;
  decimals?: number;
  lowerIsBetter?: boolean;
}

export function MetricComparison({
  label,
  before,
  after,
  suffix = "",
  decimals = 0,
  lowerIsBetter = false,
}: MetricComparisonProps) {
  const difference = after - before;

  const isImprovement = lowerIsBetter ? difference < 0 : difference > 0;

  const isWorse = lowerIsBetter ? difference > 0 : difference < 0;

  const valueClassName = isImprovement
    ? "text-emerald-700"
    : isWorse
      ? "text-red-700"
      : "text-slate-900";

  function formatValue(value: number): string {
    return `${value.toFixed(decimals)}${suffix}`;
  }

  return (
    <div className="flex items-center justify-between gap-2 py-2">
      <span className="text-sm text-slate-600">{label}</span>

      <div className="flex items-center gap-2 text-sm tabular-nums">
        <span className="text-slate-500">{formatValue(before)}</span>

        <ArrowRight className="size-3.5 text-slate-400" aria-hidden="true" />

        <span className={`font-semibold ${valueClassName}`}>
          {formatValue(after)}
        </span>
      </div>
    </div>
  );
}
