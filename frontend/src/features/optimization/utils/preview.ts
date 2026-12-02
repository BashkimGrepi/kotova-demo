import type { ProposedAssignment } from "../types/optimization";
import type {
  ShiftResponse,
  FillStatus,
} from "@/features/planning/types/planning";



export interface ShiftPreview {
  assignedEmployees: number;
  openSlots: number;
  fillStatus: FillStatus;
  proposedCount: number;
}

export function calculateShiftPreview(
  shift: ShiftResponse,
  proposals: readonly ProposedAssignment[],
): ShiftPreview {
  if (proposals.length === 0) {
    return {
      assignedEmployees: shift.assigned_employees,
      openSlots: shift.open_slots,
      fillStatus: shift.fill_status,
      proposedCount: 0,
    };
  }

  const assignedEmployees = shift.assigned_employees + proposals.length;

  const openSlots = Math.max(0, shift.required_employees - assignedEmployees);

  const fillStatus: FillStatus =
    openSlots === 0
      ? "FILLED"
      : assignedEmployees > 0
        ? "PARTIALLY_FILLED"
        : "OPEN";

  return {
    assignedEmployees,
    openSlots,
    fillStatus,
    proposedCount: proposals.length,
  };
}


export function groupProposalsByShift(
  proposals: readonly ProposedAssignment[],
): ReadonlyMap<number, readonly ProposedAssignment[]> {
  const grouped = new Map<number, ProposedAssignment[]>();

  for (const proposal of proposals) {
    const existing = grouped.get(proposal.shift_id);

    if (existing) {
      existing.push(proposal);
    } else {
      grouped.set(proposal.shift_id, [proposal]);
    }
  }

  return grouped;
}
