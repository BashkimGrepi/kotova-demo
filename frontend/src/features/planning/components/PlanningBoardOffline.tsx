import { WifiOff } from "lucide-react";

export function PlanningBoardOffline() {
  return (
    <div
      role="status"
      className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white p-8"
    >
      <WifiOff className="size-8 text-slate-400" aria-hidden="true" />

      <h2 className="font-semibold text-slate-900">
        Waiting for network connection
      </h2>

      <p className="text-sm text-slate-500">
        The schedule will load when the connection is available.
      </p>
    </div>
  );
}
