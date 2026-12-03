import {
  CalendarDays,
  RotateCcw,
} from "lucide-react";
import { WeekNavigator } from "@/features/planning/components/WeekNavigator";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/config/constants";

interface AppHeaderProps {
  weekStart: string;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
  isNavigationDisabled: boolean;
  onResetDemo: () => void;
  resetDisabled?: boolean;
}


    
export function AppHeader({
  weekStart,
  onPreviousWeek,
  onNextWeek,
  isNavigationDisabled,
  onResetDemo,
  resetDisabled = false,
}: AppHeaderProps) {
  const appName = APP_NAME;

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-white text-blue-600">
            <CalendarDays className="size-5" aria-hidden="true" />
          </div>

          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {appName}
            </h1>

            <p className="text-sm text-slate-500">Weekly planning</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <WeekNavigator
              weekStart={weekStart}
              onPreviousWeek={onPreviousWeek}
              onNextWeek={onNextWeek}
              disabled={isNavigationDisabled}
            />
          </div>
          <Button
            variant="destructive"
            onClick={onResetDemo}
            disabled={resetDisabled}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset demo
          </Button>
        </div>
      </div>
    </header>
  );
}
