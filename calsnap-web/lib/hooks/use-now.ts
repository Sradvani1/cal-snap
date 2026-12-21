'use client';

import { useEffect, useState } from 'react';
import { localDayKey, msUntilNextLocalMidnight } from '@/lib/dashboard/date-window';

const MIDNIGHT_BUFFER_MS = 1000;

function msUntilNextHour(date: Date): number {
  const next = new Date(date);
  next.setHours(date.getHours() + 1, 0, 0, 0);
  return Math.max(0, next.getTime() - date.getTime());
}

export function useNow(): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const scheduleTick = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      // Refresh at the next hour (greetings, time-of-day copy) or at midnight
      // (day-keyed queries), whichever comes first.
      const delay =
        Math.min(msUntilNextLocalMidnight(now), msUntilNextHour(now)) + MIDNIGHT_BUFFER_MS;
      timer = setTimeout(() => setNow(new Date()), delay);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setNow((current) =>
          localDayKey(new Date()) === localDayKey(current) ? current : new Date(),
        );
      }
    };

    scheduleTick();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [now]);

  return now;
}
