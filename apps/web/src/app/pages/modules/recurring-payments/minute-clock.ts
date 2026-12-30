import { isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  PLATFORM_ID,
  type Signal,
  inject,
  signal,
} from '@angular/core';

/** Current time, updated every minute in the browser. */
export function injectMinuteClock(): Signal<Date> {
  const now = signal(new Date());

  if (isPlatformBrowser(inject(PLATFORM_ID))) {
    const intervalId = window.setInterval(() => now.set(new Date()), 60_000);
    inject(DestroyRef).onDestroy(() => window.clearInterval(intervalId));
  }

  return now.asReadonly();
}
