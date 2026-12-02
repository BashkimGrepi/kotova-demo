export function PlanningBoardEmpty() {
  return (
    <div
      role="status"
      className="rounded-lg border border-slate-200 bg-white p-4"
    >
      <p className="font-medium text-slate-900">No shifts scheduled</p>

      <p className="mt-1 text-sm text-slate-500">
        There are no scheduled shifts for this week.
      </p>
    </div>
  );
}
