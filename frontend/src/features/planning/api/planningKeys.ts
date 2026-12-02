export const planningKeys = {
  all: ["planning-board"] as const,

  week: (weekStart: string) => ["planning-board", weekStart] as const,
};
