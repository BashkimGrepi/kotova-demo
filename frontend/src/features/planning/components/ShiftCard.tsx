import { useId, useState } from "react";
import {
  Clock,
  User,
  UserPlus,
  CheckCircle,
  CalendarX,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatShiftTimeRange } from "@/utils/dates";

import type {
  EmployeeResponse,
  FillStatus,
  ShiftResponse,
} from "../types/planning";
import type { ProposedAssignment } from "@/features/optimization/types/optimization";

import { calculateShiftPreview } from "@/features/optimization/utils/preview";

interface ShiftCardProps {
  shift: ShiftResponse;
  employeeById: ReadonlyMap<number, EmployeeResponse>;
  proposals?: readonly ProposedAssignment[];
}

const fillStatusStyles: Record<FillStatus, string> = {
  FILLED: "border-green-200 bg-green-50",
  PARTIALLY_FILLED: "border-amber-200 bg-amber-50",
  OPEN: "border-red-200 bg-red-50",
};

const fillStatusTextStyles: Record<FillStatus, string> = {
  FILLED: "text-green-700",
  PARTIALLY_FILLED: "text-amber-700",
  OPEN: "text-red-700",
};

export function ShiftCard({ shift, employeeById, proposals = [] }: ShiftCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const detailsId = useId();

  const isCancelled = shift.status === "CANCELLED";

  const cardStyle = isCancelled
    ? "border-slate-200 bg-slate-100"
    : fillStatusStyles[shift.fill_status];

  const statusTextStyle = isCancelled
    ? "text-slate-500"
    : fillStatusTextStyles[shift.fill_status];

    const preview = calculateShiftPreview(shift, proposals);
    const hasProposals = preview.proposedCount > 0;

  
  return (
    <article className={`rounded-lg border p-3 ${cardStyle}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          {hasProposals && (
            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
              Preview
            </span>
          )}
          <h4 className="break-words text-sm font-medium text-slate-900">
            {shift.customer.name}
          </h4>

          <div className="flex items-start gap-1.5 text-xs text-slate-600">
            <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />

            <span>
              {formatShiftTimeRange(shift.start_time, shift.end_time)}
            </span>
          </div>

          {!isCancelled && (
            <span className={`block text-xs font-semibold ${statusTextStyle}`}>
              {shift.assigned_employees}/{shift.required_employees} assigned
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-expanded={isExpanded}
          aria-controls={detailsId}
          aria-label={isExpanded ? "Hide shift details" : "Show shift details"}
          onClick={() => setIsExpanded((expanded) => !expanded)}
        >
          {isExpanded ? (
            <ChevronUp aria-hidden="true" />
          ) : (
            <ChevronDown aria-hidden="true" />
          )}
        </Button>
      </div>

      {isExpanded && (
        <div id={detailsId} className="mt-3 space-y-3">
          <span className="inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-medium text-slate-600">
            {shift.required_skill}
          </span>

          <div className="space-y-2 border-t border-slate-900/10 pt-2">
            {shift.assignment.length > 0 ? (
              <ul className="space-y-1.5">
                {shift.assignment.map((assignment) => {
                  const employee = employeeById.get(assignment.employee_id);

                  return (
                    <li
                      key={assignment.id}
                      className="flex items-start gap-1.5 text-xs text-slate-700"
                    >
                      <User
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden="true"
                      />

                      <span className="wrap-break-word">
                        {employee?.name ??
                          `Unknown employee (#${assignment.employee_id})`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No employees assigned</p>
            )}

            {isCancelled ? (
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <CalendarX className="size-3.5" aria-hidden="true" />
                Cancelled
              </div>
            ) : shift.open_slots > 0 ? (
              <div
                className={`flex items-center gap-1.5 text-xs font-medium ${statusTextStyle}`}
              >
                <UserPlus className="size-3.5" aria-hidden="true" />
                {shift.open_slots} open{" "}
                {shift.open_slots === 1 ? "slot" : "slots"}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs font-medium text-green-700">
                <CheckCircle className="size-3.5" aria-hidden="true" />
                Fully staffed
              </div>
            )}

            {shift.status === "COMPLETED" && (
              <p className="text-xs font-medium text-slate-600">Completed</p>
            )}
          </div>
        </div>
      )}
      { proposals.map((proposal) => {
        const employee = employeeById.get(proposal.employee_id);

        return (
          <div
            key={`proposed-${proposal.shift_id}-${proposal.employee_id}`}
            className="flex items-start gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2 py-1.5"
          >
            <UserPlus
              className="mt-0.5 size-3.5 shrink-0 text-blue-600"
              aria-hidden="true"
            />

            <div className="min-w-0">
              <p className="break-words text-xs font-medium text-blue-800">
                {employee?.name ??
                  `Unknown employee (#${proposal.employee_id})`}
              </p>

              <p className="text-[10px] text-blue-600">Proposed</p>
            </div>
          </div>
        );
      })}
    </article>
  );
}
