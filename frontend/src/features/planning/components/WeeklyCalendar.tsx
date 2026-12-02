import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export function WeeklyCalendar() {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">Weekly schedule</CardTitle>
      </CardHeader>

      <CardContent className="min-w-0">
        <div className="overflow-x-auto">
          <div className="grid min-w-[840px] grid-cols-7 gap-2">
            {WEEKDAYS.map((day) => (
              <section
                key={day}
                aria-label={day}
                className="min-h-[320px] min-w-0 rounded-lg border border-slate-200 bg-slate-50"
              >
                <div className="border-b border-slate-200 px-3 py-3">
                  <h3 className="text-sm font-semibold text-slate-700">
                    {day}
                  </h3>
                </div>

                <div className="space-y-2 p-2" />
              </section>
            ))}
          </div>
        </div>

        <p className="mt-4 text-center text-sm text-slate-500">
          Planning data is not connected yet.
        </p>
      </CardContent>
    </Card>
  );
}
