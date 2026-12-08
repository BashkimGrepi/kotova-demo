import { useEffect, useState } from "react";

import { LOADING_TIMER_INTERVAL_MS } from "@/config/constants";

export function useLoadingDuration(): number {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();

    const intervalId = setInterval(() => {
      const elapsedMilliseconds = Date.now() - startedAt;

      setElapsedSeconds(Math.floor(elapsedMilliseconds / 1_000));
    }, LOADING_TIMER_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  return elapsedSeconds;
}
