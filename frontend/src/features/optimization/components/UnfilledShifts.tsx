import { AlertCircle, CheckCircle2 } from "lucide-react";
import { env } from "@/config/env";
import type { ShiftResponse } from "@/features/planning/types/planning";
import { TIMEZONE } from "@/config/constants";
import type { OptimizationResponse } from "../types/optimization";

interface UnfilledShiftsProps {
  unfilledShifts: OptimizationResponse["unfilled_shifts"];
  shifts: readonly ShiftResponse[];
  remainingOpenSlots: number;
}

const shiftDateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: TIMEZONE,
});

const shiftTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TIMEZONE,
});

export function UnfilledShifts({
  unfilledShifts,
  shifts,
  remainingOpenSlots,
}: UnfilledShiftsProps) {
  const shiftById = new Map(shifts.map((shift) => [shift.id, shift]));

  if (unfilledShifts.length === 0) {
    return (
      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Remaining unfilled shifts</h3>

        {remainingOpenSlots === 0 ? (
          <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-emerald-700">
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />

            <p className="text-sm">All required employee slots are covered.</p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            No detailed explanations are available. {remainingOpenSlots} open
            slots remain.
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <AlertCircle className="size-4 text-amber-600" aria-hidden="true" />

        <h3 className="text-sm font-semibold">Remaining unfilled shifts</h3>
      </div>

      <p className="text-xs text-slate-500">
        {unfilledShifts.length} shifts require attention.
      </p>

      <div className="max-h-96 space-y-3 overflow-y-auto">
        {unfilledShifts.map((item) => {
          const shift = shiftById.get(item.shift_id);

          return (
            <article
              key={item.shift_id}
              className="space-y-3 rounded-lg border border-slate-200 p-3"
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="wrap-break-words text-sm font-medium">
                    {shift?.customer.name ?? `Shift #${item.shift_id}`}
                  </h4>

                  <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                    {item.remaining_slots} open
                  </span>
                </div>

                {shift && (
                  <p className="text-xs text-slate-500">
                    {shiftDateFormatter.format(new Date(shift.start_time))}
                    {" · "}
                    {shiftTimeFormatter.format(new Date(shift.start_time))}
                    {" – "}
                    {shiftTimeFormatter.format(new Date(shift.end_time))}
                    {" · "}
                    {shift.required_skill}
                  </p>
                )}
              </div>

              <p className="text-xs text-slate-600">
                {item.assigned_before + item.proposed_count}
                {" / "}
                {item.required_employees} employees covered
              </p>

              <p className="wrap-break-words text-sm text-slate-700">
                {item.explanation}
              </p>

              <p className="text-xs text-slate-500">
                Eligible candidates: {item.eligible_candidate_count}
              </p>

              {item.rejection_reasons.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="text-xs font-medium text-slate-700">
                    Rejection reasons
                  </p>

                  {item.rejection_reasons.map((reason) => (
                    <div
                      key={reason.code}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="min-w-0 wrap-break-words text-xs text-slate-600">
                        {reason.message}
                      </span>

                      <span className="shrink-0 text-xs font-medium">
                        {reason.employee_count}
                      </span>
                    </div>
                  ))}

                  <p className="text-[11px] text-slate-500">
                    Employees may appear under multiple rejection reasons.
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
