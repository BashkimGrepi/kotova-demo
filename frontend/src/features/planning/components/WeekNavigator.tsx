import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

import { formatWeekRange, getWeekNumber, getWeekYear } from "@/utils/dates";

interface WeekNavigatorProps {
  weekStart: string;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
  disabled?: boolean;
}

export function WeekNavigator({
  weekStart,
  onPreviousWeek,
  onNextWeek,
  disabled = false,
}: WeekNavigatorProps) {
  const weekNumber = getWeekNumber(weekStart);
  const weekYear = getWeekYear(weekStart);
  const weekRange = formatWeekRange(weekStart);

  return (
    <div className="flex items-center gap-3">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={onPreviousWeek}
        disabled={disabled}
        aria-label="Previous week"
      >
        <ChevronLeft className="size-4" />
      </Button>

      <div className="min-w-52 text-center">
        <p className="font-semibold text-slate-900">
          Week {weekNumber}, {weekYear}
        </p>

        <p className="text-sm text-slate-500">{weekRange}</p>
      </div>

      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={onNextWeek}
        disabled={disabled}
        aria-label="Next week"
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}
