import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getLoadingFeedback } from "../utils/loadingFeedback";
import { useLoadingDuration } from "../hooks/useLoadingDuration";
import { LoaderCircle } from "lucide-react";

export function PlanningBoardLoading() {

    const elapsedSeconds = useLoadingDuration();
    const feedback = getLoadingFeedback(elapsedSeconds);
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label="Loading planning board"
      className="space-y-6"
    >
      <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border bg-white p-8">
        <LoaderCircle
          className="mb-5 h-8 w-8 animate-spin text-slate-500 motion-reduce:animate-none"
          aria-hidden="true"
        />

        <div
          role="status"
          aria-live="polite"
          className="max-w-md space-y-2 text-center"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            {feedback.title}
          </h2>

          <p className="text-sm leading-relaxed text-slate-500">
            {feedback.description}
          </p>
        </div>

        <p className="mt-4 text-xs tabular-nums text-slate-400">
          Elapsed time: {elapsedSeconds}s
        </p>
      </div>
      <div aria-hidden="true" className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-6">
            {/* Coverage */}
            <Card>
              <CardContent className="space-y-4 p-5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-9 w-24" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-4 w-48" />
              </CardContent>
            </Card>

            {/* Metrics */}
            <div className="grid gap-3 sm:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => (
                <Card key={index}>
                  <CardContent className="space-y-3 p-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-12" />
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Weekly calendar */}
            <Card>
              <CardContent className="space-y-4 p-4">
                <Skeleton className="h-6 w-40" />

                <div className="overflow-x-auto">
                  <div className="grid min-w-[1050px] grid-cols-7 gap-3">
                    {Array.from({ length: 7 }, (_, index) => (
                      <div
                        key={index}
                        className="space-y-3 rounded-lg bg-slate-50 p-2"
                      >
                        <Skeleton className="h-5 w-16" />
                        <Skeleton className="h-28 w-full" />
                        <Skeleton className="h-28 w-full" />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Optimization assistant */}
          <Card className="h-fit">
            <CardContent className="space-y-4 p-5">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-10 w-16" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>

        {/* Employee workloads */}
        <Card>
          <CardContent className="space-y-4 p-5">
            <Skeleton className="h-6 w-48" />

            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex items-center gap-4">
                <Skeleton className="size-9 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 flex-1" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
