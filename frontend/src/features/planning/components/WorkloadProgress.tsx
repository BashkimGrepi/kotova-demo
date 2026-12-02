import { formatDuration } from "@/utils/duration";

interface WorkloadProgressProps {
  assignedMinutes: number;
  targetMinutes: number;
  maxMinutes: number;
  previousMinutes?: number;
}

export function WorkloadProgress({
  assignedMinutes,
  targetMinutes,
  maxMinutes,
  previousMinutes, 
}: WorkloadProgressProps) {
  if (maxMinutes <= 0) {
    return <p className="text-xs text-red-600">Invalid maximum capacity</p>;
  }

  
  const isPreview = previousMinutes !== undefined;

  const assignedPercentage = (assignedMinutes / maxMinutes) * 100;

  const targetPercentage = (targetMinutes / maxMinutes) * 100;

  const progressWidth = Math.min(100, Math.max(0, assignedPercentage));

  const targetPosition = Math.min(100, Math.max(0, targetPercentage));

  
  const originalPercentage =
    previousMinutes === undefined
      ? progressWidth
      : Math.min(100, Math.max(0, (previousMinutes / maxMinutes) * 100));

  
  const basePercentage = Math.min(originalPercentage, progressWidth);

  const addedPercentage = Math.max(0, progressWidth - basePercentage);

  const isOverCapacity = assignedMinutes > maxMinutes;

  const isAtCapacity = assignedMinutes === maxMinutes;

  const progressColor = isOverCapacity
    ? "bg-red-500"
    : isAtCapacity
      ? "bg-amber-500"
      : "bg-blue-600";

  return (
    <div className="min-w-32 space-y-2">
      <div className="relative py-1">
        <div
          role="progressbar"
          aria-label="Weekly workload"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressWidth}
          aria-valuetext={
            isPreview
              ? `${formatDuration(previousMinutes)} originally assigned, ${formatDuration(assignedMinutes)} predicted, maximum ${formatDuration(maxMinutes)}`
              : `${formatDuration(assignedMinutes)} assigned, maximum ${formatDuration(maxMinutes)}`
          }
          className="flex h-2.5 overflow-hidden rounded-full bg-slate-200"
        >
  
          <div
            className={`h-full transition-all duration-300 ${
              isPreview ? "bg-slate-400" : progressColor
            }`}
            style={{
              width: `${basePercentage}%`,
            }}
          />

  
          {isPreview && addedPercentage > 0 && (
            <div
              className={`h-full transition-all duration-300 ${
                isOverCapacity ? "bg-red-500" : "bg-blue-600"
              }`}
              style={{
                width: `${addedPercentage}%`,
              }}
            />
          )}
        </div>

        <div
          aria-hidden="true"
          title={`Target: ${formatDuration(targetMinutes)}`}
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-slate-700"
          style={{
            left: `${targetPosition}%`,
          }}
        />
      </div>

      <div className="flex justify-between gap-2 text-xs text-slate-500">
        <span>{Math.round(assignedPercentage)}% used</span>

        <span>Max {formatDuration(maxMinutes)}</span>
      </div>

      {isOverCapacity && (
        <p className="text-xs font-medium text-red-600">
          Maximum capacity exceeded
        </p>
      )}
    </div>
  );
}
