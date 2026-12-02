import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";

import { Button } from "@/components/ui/button";

export function AppHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-blue-600 text-white">
            <CalendarDays className="size-5" aria-hidden="true" />
          </div>

          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Smart Planner
            </h1>

            <p className="text-sm text-slate-500">Weekly planning</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous week"
              disabled
            >
              <ChevronLeft className="size-4" />
            </Button>

            <div className="min-w-32 text-center">
              <p className="text-sm font-semibold text-slate-900">
                Planning week
              </p>

              <p className="text-xs text-slate-500">Not selected</p>
            </div>

            <Button
              variant="outline"
              size="icon"
              aria-label="Next week"
              disabled
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <Button variant="outline" disabled>
            <RotateCcw className="size-4" />
            Reset demo
          </Button>
        </div>
      </div>
    </header>
  );
}
