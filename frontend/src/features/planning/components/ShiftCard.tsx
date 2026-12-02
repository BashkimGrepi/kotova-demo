import { useId, useState } from "react";
import {
  Clock,
  User,
  UserPlus,
  CheckCircle,
  CalendarX,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Plus,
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

export function ShiftCard({
  shift,
  employeeById,
  proposals = [],
}: ShiftCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const detailsId = useId();

  const isCancelled = shift.status === "CANCELLED";

  const preview = calculateShiftPreview(shift, proposals);

  const hasProposals = !isCancelled && preview.proposedCount > 0;

  const cardStyle = isCancelled
    ? "border-slate-200 bg-slate-100"
    : hasProposals
      ? "border-blue-200 border-l-[3px] border-l-blue-600 bg-white"
      : fillStatusStyles[shift.fill_status];

  const statusTextStyle = isCancelled
    ? "text-slate-500"
    : fillStatusTextStyles[preview.fillStatus];

  return (
    <article className={`min-w-0 rounded-lg border p-2.5 ${cardStyle}`}>
      {/* Customer and expand button */}
      <div className="flex items-start justify-between gap-1">
        <h4 className="min-w-0 wrap-break-word text-sm font-normal leading-snug text-slate-900">
          {shift.customer.name}
        </h4>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="shrink-0"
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

      {/* Shift time */}
      <div className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-600">
        <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />

        <span className="tabular-nums">
          {formatShiftTimeRange(shift.start_time, shift.end_time)}
        </span>
      </div>

      {/* Assignment status */}
      {!isCancelled && (
        <div className="mt-2">
          {hasProposals ? (
            <div className="flex flex-wrap items-center justify-between gap-1">
              <div
                className="flex items-center gap-1 text-xs tabular-nums"
                aria-label={
                  `Current: ${shift.assigned_employees} of ` +
                  `${shift.required_employees}. ` +
                  `Proposed: ${preview.assignedEmployees} of ` +
                  `${shift.required_employees}.`
                }
              >
                <span className="text-slate-500">
                  {shift.assigned_employees}/{shift.required_employees}
                </span>

                <ArrowRight
                  className="size-3 shrink-0 text-slate-400"
                  aria-hidden="true"
                />

                <span className={`font-semibold ${statusTextStyle}`}>
                  {preview.assignedEmployees}/{shift.required_employees}
                </span>
              </div>

              <span className="text-xs font-semibold text-blue-600">
                +{preview.proposedCount}
              </span>
            </div>
          ) : (
            <span
              className={`text-xs font-semibold tabular-nums ${statusTextStyle}`}
            >
              {shift.assigned_employees}/{shift.required_employees} assigned
            </span>
          )}
        </div>
      )}

      {/* Compact proposed employees */}
      {hasProposals && (
        <div className="mt-2 border-t border-blue-100 pt-2">
          <span className="sr-only">Proposed employees</span>

          <ul className="space-y-1">
            {proposals.map((proposal) => {
              const employee = employeeById.get(proposal.employee_id);

              return (
                <li
                  key={`proposed-${proposal.shift_id}-${proposal.employee_id}`}
                  className="flex items-start gap-1 text-xs font-medium text-blue-700"
                >
                  <Plus className="mt-0.5 size-3 shrink-0" aria-hidden="true" />

                  <span className="min-w-0 wrap-break-word leading-snug">
                    {employee?.name ??
                      `Unknown employee (#${proposal.employee_id})`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Expanded details */}
      <div
        id={detailsId}
        hidden={!isExpanded}
        className="mt-3 space-y-3 border-t border-slate-200 pt-3"
      >
        {/* Required skill */}
        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Required skill
          </p>

          <span className="inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-medium text-slate-600">
            {shift.required_skill}
          </span>
        </div>

        {/* Existing assignments */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Current assignments
          </p>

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

                    <span className="min-w-0 wrap-break-word">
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
        </div>

        {/* Staffing status */}
        <div className="space-y-1.5">
          {isCancelled ? (
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <CalendarX className="size-3.5 shrink-0" aria-hidden="true" />
              Cancelled
            </div>
          ) : preview.openSlots > 0 ? (
            <div
              className={`flex items-center gap-1.5 text-xs font-medium ${statusTextStyle}`}
            >
              <UserPlus className="size-3.5 shrink-0" aria-hidden="true" />
              {preview.openSlots} open{" "}
              {preview.openSlots === 1 ? "slot" : "slots"}
              {hasProposals ? " after optimization" : ""}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs font-medium text-green-700">
              <CheckCircle className="size-3.5 shrink-0" aria-hidden="true" />

              {hasProposals
                ? "Fully staffed after optimization"
                : "Fully staffed"}
            </div>
          )}

          {shift.status === "COMPLETED" && (
            <p className="text-xs font-medium text-slate-600">Completed</p>
          )}

          {hasProposals && (
            <p className="text-xs text-slate-500">
              Proposed changes have not been saved.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
