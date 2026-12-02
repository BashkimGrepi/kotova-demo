import { describe, expect, it } from "vitest";

import type {
  ShiftResponse,
  AssignmentResponse,
  FillStatus,
} from "@/features/planning/types/planning";

import type { ProposedAssignment } from "../types/optimization";

import { calculateShiftPreview, groupProposalsByShift } from "./preview";

function createShift(overrides: Partial<ShiftResponse> = {}): ShiftResponse {
  return {
    id: 1,
    customer_id: 1,
    start_time: "2026-11-30T06:00:00Z",
    end_time: "2026-11-30T09:00:00Z",
    required_employees: 2,
    required_skill: "BASIC",
    status: "PENDING",

    customer: {
      id: 1,
      name: "Test Customer",
      address: "Test Street 1, Helsinki",
    },

    assignment: [],

    duration_minutes: 180,
    assigned_employees: 0,
    open_slots: 2,
    fill_status: "OPEN",

    ...overrides,
  };
}

function createProposal(employeeId: number, shiftId = 1): ProposedAssignment {
  return {
    shift_id: shiftId,
    employee_id: employeeId,
  };
}

function createAssignment(employeeId: number, shiftId = 1): AssignmentResponse {
  return {
    id: employeeId,
    employee_id: employeeId,
    shift_id: shiftId,
    created_at: "2026-11-29T10:00:00Z",
  };
}

describe("calculateShiftPreview", () => {
  describe("without proposals", () => {
    it("preserves an open shift", () => {
      const shift = createShift();

      const result = calculateShiftPreview(shift, []);

      expect(result).toEqual({
        assignedEmployees: 0,
        openSlots: 2,
        fillStatus: "OPEN",
        proposedCount: 0,
      });
    });

    it("preserves a partially filled shift", () => {
      const shift = createShift({
        assignment: [createAssignment(10)],
        assigned_employees: 1,
        open_slots: 1,
        fill_status: "PARTIALLY_FILLED",
      });

      const result = calculateShiftPreview(shift, []);

      expect(result).toEqual({
        assignedEmployees: 1,
        openSlots: 1,
        fillStatus: "PARTIALLY_FILLED",
        proposedCount: 0,
      });
    });

    it("preserves a fully filled shift", () => {
      const shift = createShift({
        assignment: [createAssignment(10), createAssignment(11)],
        assigned_employees: 2,
        open_slots: 0,
        fill_status: "FILLED",
      });

      const result = calculateShiftPreview(shift, []);

      expect(result).toEqual({
        assignedEmployees: 2,
        openSlots: 0,
        fillStatus: "FILLED",
        proposedCount: 0,
      });
    });
  });

  describe("open shifts", () => {
    it("changes an open shift to partially filled", () => {
      const shift = createShift();

      const proposals = [createProposal(10)];

      const result = calculateShiftPreview(shift, proposals);

      expect(result).toEqual({
        assignedEmployees: 1,
        openSlots: 1,
        fillStatus: "PARTIALLY_FILLED",
        proposedCount: 1,
      });
    });

    it("changes an open shift to fully filled", () => {
      const shift = createShift();

      const proposals = [createProposal(10), createProposal(11)];

      const result = calculateShiftPreview(shift, proposals);

      expect(result).toEqual({
        assignedEmployees: 2,
        openSlots: 0,
        fillStatus: "FILLED",
        proposedCount: 2,
      });
    });

    it("fills a shift requiring only one employee", () => {
      const shift = createShift({
        required_employees: 1,
        open_slots: 1,
      });

      const result = calculateShiftPreview(shift, [createProposal(10)]);

      expect(result).toEqual({
        assignedEmployees: 1,
        openSlots: 0,
        fillStatus: "FILLED",
        proposedCount: 1,
      });
    });

    it("supports shifts requiring multiple employees", () => {
      const shift = createShift({
        required_employees: 5,
        open_slots: 5,
      });

      const proposals = [
        createProposal(10),
        createProposal(11),
        createProposal(12),
      ];

      const result = calculateShiftPreview(shift, proposals);

      expect(result).toEqual({
        assignedEmployees: 3,
        openSlots: 2,
        fillStatus: "PARTIALLY_FILLED",
        proposedCount: 3,
      });
    });
  });

  describe("partially filled shifts", () => {
    it("combines existing and proposed assignments", () => {
      const shift = createShift({
        required_employees: 4,
        assignment: [createAssignment(10)],
        assigned_employees: 1,
        open_slots: 3,
        fill_status: "PARTIALLY_FILLED",
      });

      const proposals = [createProposal(11), createProposal(12)];

      const result = calculateShiftPreview(shift, proposals);

      expect(result).toEqual({
        assignedEmployees: 3,
        openSlots: 1,
        fillStatus: "PARTIALLY_FILLED",
        proposedCount: 2,
      });
    });

    it("fills the final open slot", () => {
      const shift = createShift({
        assignment: [createAssignment(10)],
        assigned_employees: 1,
        open_slots: 1,
        fill_status: "PARTIALLY_FILLED",
      });

      const result = calculateShiftPreview(shift, [createProposal(11)]);

      expect(result).toEqual({
        assignedEmployees: 2,
        openSlots: 0,
        fillStatus: "FILLED",
        proposedCount: 1,
      });
    });

    it("fills multiple remaining slots", () => {
      const shift = createShift({
        required_employees: 4,
        assignment: [createAssignment(10), createAssignment(11)],
        assigned_employees: 2,
        open_slots: 2,
        fill_status: "PARTIALLY_FILLED",
      });

      const proposals = [createProposal(12), createProposal(13)];

      const result = calculateShiftPreview(shift, proposals);

      expect(result).toEqual({
        assignedEmployees: 4,
        openSlots: 0,
        fillStatus: "FILLED",
        proposedCount: 2,
      });
    });
  });

  describe("fill status transitions", () => {
    const cases: {
      assignedEmployees: number;
      proposedCount: number;
      expectedStatus: FillStatus;
      expectedOpenSlots: number;
    }[] = [
      {
        assignedEmployees: 0,
        proposedCount: 0,
        expectedStatus: "OPEN",
        expectedOpenSlots: 3,
      },
      {
        assignedEmployees: 0,
        proposedCount: 1,
        expectedStatus: "PARTIALLY_FILLED",
        expectedOpenSlots: 2,
      },
      {
        assignedEmployees: 0,
        proposedCount: 2,
        expectedStatus: "PARTIALLY_FILLED",
        expectedOpenSlots: 1,
      },
      {
        assignedEmployees: 0,
        proposedCount: 3,
        expectedStatus: "FILLED",
        expectedOpenSlots: 0,
      },
      {
        assignedEmployees: 1,
        proposedCount: 1,
        expectedStatus: "PARTIALLY_FILLED",
        expectedOpenSlots: 1,
      },
      {
        assignedEmployees: 1,
        proposedCount: 2,
        expectedStatus: "FILLED",
        expectedOpenSlots: 0,
      },
      {
        assignedEmployees: 2,
        proposedCount: 1,
        expectedStatus: "FILLED",
        expectedOpenSlots: 0,
      },
    ];

    it.each(cases)(
      "returns $expectedStatus with $assignedEmployees existing and $proposedCount proposed employees",
      ({
        assignedEmployees,
        proposedCount,
        expectedStatus,
        expectedOpenSlots,
      }) => {
        const shift = createShift({
          required_employees: 3,
          assigned_employees: assignedEmployees,
          open_slots: 3 - assignedEmployees,

          assignment: Array.from({ length: assignedEmployees }, (_, index) =>
            createAssignment(index + 1),
          ),

          fill_status: assignedEmployees === 0 ? "OPEN" : "PARTIALLY_FILLED",
        });

        const proposals = Array.from({ length: proposedCount }, (_, index) =>
          createProposal(index + 100),
        );

        const result = calculateShiftPreview(shift, proposals);

        expect(result).toEqual({
          assignedEmployees: assignedEmployees + proposedCount,

          openSlots: expectedOpenSlots,
          fillStatus: expectedStatus,
          proposedCount,
        });
      },
    );
  });

  describe("immutability", () => {
    it("does not mutate the original shift", () => {
      const shift = createShift({
        assignment: [createAssignment(10)],
        assigned_employees: 1,
        open_slots: 1,
        fill_status: "PARTIALLY_FILLED",
      });

      const original = structuredClone(shift);

      calculateShiftPreview(shift, [createProposal(11)]);

      expect(shift).toEqual(original);
    });

    it("does not add proposals to existing assignments", () => {
      const shift = createShift({
        assignment: [createAssignment(10)],
        assigned_employees: 1,
        open_slots: 1,
        fill_status: "PARTIALLY_FILLED",
      });

      calculateShiftPreview(shift, [createProposal(11)]);

      expect(shift.assignment).toHaveLength(1);
      expect(shift.assignment[0]?.employee_id).toBe(10);
    });

    it("does not mutate proposed assignments", () => {
      const shift = createShift();

      const proposals = [createProposal(10), createProposal(11)];

      const original = structuredClone(proposals);

      calculateShiftPreview(shift, proposals);

      expect(proposals).toEqual(original);
    });

    it("supports frozen input data", () => {
      const shift = Object.freeze(createShift());

      const proposals = Object.freeze([
        Object.freeze(createProposal(10)),
        Object.freeze(createProposal(11)),
      ]);

      const result = calculateShiftPreview(shift, proposals);

      expect(result.fillStatus).toBe("FILLED");
      expect(result.assignedEmployees).toBe(2);
    });

    it("returns independent preview objects", () => {
      const shift = createShift();

      const proposals = [createProposal(10)];

      const first = calculateShiftPreview(shift, proposals);

      const second = calculateShiftPreview(shift, proposals);

      expect(first).toEqual(second);
      expect(first).not.toBe(second);
    });
  });

  describe("discarding a preview", () => {
    it("returns the original state when proposals are removed", () => {
      const shift = createShift({
        assignment: [createAssignment(10)],
        assigned_employees: 1,
        open_slots: 1,
        fill_status: "PARTIALLY_FILLED",
      });

      const preview = calculateShiftPreview(shift, [createProposal(11)]);

      expect(preview.fillStatus).toBe("FILLED");
      expect(preview.assignedEmployees).toBe(2);

      const discarded = calculateShiftPreview(shift, []);

      expect(discarded).toEqual({
        assignedEmployees: 1,
        openSlots: 1,
        fillStatus: "PARTIALLY_FILLED",
        proposedCount: 0,
      });
    });
  });
});

describe("groupProposalsByShift", () => {
  it("returns an empty map for empty proposals", () => {
    const result = groupProposalsByShift([]);

    expect(result).toBeInstanceOf(Map);
    expect(result.size).toBe(0);
  });

  it("groups a single proposal", () => {
    const proposal = createProposal(10, 1);

    const result = groupProposalsByShift([proposal]);

    expect(result.size).toBe(1);
    expect(result.get(1)).toEqual([proposal]);
  });

  it("groups multiple proposals belonging to one shift", () => {
    const proposals = [
      createProposal(10, 1),
      createProposal(11, 1),
      createProposal(12, 1),
    ];

    const result = groupProposalsByShift(proposals);

    expect(result.size).toBe(1);
    expect(result.get(1)).toEqual(proposals);
  });

  it("separates proposals belonging to different shifts", () => {
    const first = createProposal(10, 1);
    const second = createProposal(11, 2);
    const third = createProposal(12, 3);

    const result = groupProposalsByShift([first, second, third]);

    expect(result.size).toBe(3);
    expect(result.get(1)).toEqual([first]);
    expect(result.get(2)).toEqual([second]);
    expect(result.get(3)).toEqual([third]);
  });

  it("groups proposals regardless of input order", () => {
    const first = createProposal(10, 1);
    const second = createProposal(11, 2);
    const third = createProposal(12, 1);
    const fourth = createProposal(13, 3);
    const fifth = createProposal(14, 2);

    const result = groupProposalsByShift([first, second, third, fourth, fifth]);

    expect(result.size).toBe(3);

    expect(result.get(1)).toEqual([first, third]);

    expect(result.get(2)).toEqual([second, fifth]);

    expect(result.get(3)).toEqual([fourth]);
  });

  it("preserves proposal order within each shift", () => {
    const proposals = [
      createProposal(15, 1),
      createProposal(10, 1),
      createProposal(12, 1),
    ];

    const result = groupProposalsByShift(proposals);

    expect(result.get(1)?.map((proposal) => proposal.employee_id)).toEqual([
      15, 10, 12,
    ]);
  });

  it("supports the same employee across different shifts", () => {
    const proposals = [createProposal(10, 1), createProposal(10, 2)];

    const result = groupProposalsByShift(proposals);

    expect(result.size).toBe(2);

    expect(result.get(1)).toEqual([proposals[0]]);

    expect(result.get(2)).toEqual([proposals[1]]);
  });

  it("returns undefined for a shift without proposals", () => {
    const result = groupProposalsByShift([createProposal(10, 1)]);

    expect(result.get(999)).toBeUndefined();
  });

  it("does not mutate the input proposals", () => {
    const proposals = [
      createProposal(10, 1),
      createProposal(11, 2),
      createProposal(12, 1),
    ];

    const original = structuredClone(proposals);

    groupProposalsByShift(proposals);

    expect(proposals).toEqual(original);
  });

  it("supports frozen proposal arrays", () => {
    const proposals = Object.freeze([
      Object.freeze(createProposal(10, 1)),
      Object.freeze(createProposal(11, 1)),
    ]);

    const result = groupProposalsByShift(proposals);

    expect(result.get(1)).toHaveLength(2);
  });

  it("returns independent maps on subsequent calls", () => {
    const proposals = [createProposal(10, 1)];

    const first = groupProposalsByShift(proposals);

    const second = groupProposalsByShift(proposals);

    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.get(1)).not.toBe(second.get(1));
  });
});

describe("optimization preview workflow", () => {
  it("calculates previews for multiple shifts independently", () => {
    const firstShift = createShift({
      id: 1,
      required_employees: 2,
      open_slots: 2,
    });

    const secondShift = createShift({
      id: 2,
      required_employees: 3,
      assigned_employees: 1,
      open_slots: 2,
      fill_status: "PARTIALLY_FILLED",
      assignment: [createAssignment(20, 2)],
    });

    const thirdShift = createShift({
      id: 3,
      required_employees: 1,
      open_slots: 1,
    });

    const proposals = [
      createProposal(10, 1),
      createProposal(11, 1),
      createProposal(21, 2),
    ];

    const grouped = groupProposalsByShift(proposals);

    const firstPreview = calculateShiftPreview(
      firstShift,
      grouped.get(firstShift.id) ?? [],
    );

    const secondPreview = calculateShiftPreview(
      secondShift,
      grouped.get(secondShift.id) ?? [],
    );

    const thirdPreview = calculateShiftPreview(
      thirdShift,
      grouped.get(thirdShift.id) ?? [],
    );

    expect(firstPreview).toEqual({
      assignedEmployees: 2,
      openSlots: 0,
      fillStatus: "FILLED",
      proposedCount: 2,
    });

    expect(secondPreview).toEqual({
      assignedEmployees: 2,
      openSlots: 1,
      fillStatus: "PARTIALLY_FILLED",
      proposedCount: 1,
    });

    expect(thirdPreview).toEqual({
      assignedEmployees: 0,
      openSlots: 1,
      fillStatus: "OPEN",
      proposedCount: 0,
    });

    expect(firstShift.assigned_employees).toBe(0);
    expect(secondShift.assigned_employees).toBe(1);
    expect(thirdShift.assigned_employees).toBe(0);
  });
});
