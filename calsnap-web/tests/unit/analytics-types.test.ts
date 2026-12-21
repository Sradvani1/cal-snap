import { describe, expect, it } from 'vitest';
import {
  AnalyticsDateRange,
  analyticsWindow,
} from '@/lib/analytics/analytics-types';

const REFERENCE = new Date(2026, 5, 15, 10, 30);

function day(offset: number): Date {
  return new Date(2026, 5, 15 + offset);
}

describe('analyticsWindow', () => {
  it('excludes today from preset ranges', () => {
    const { start, end } = analyticsWindow(AnalyticsDateRange.days(7), REFERENCE);

    expect(end).toEqual(day(-1));
    expect(start).toEqual(day(-7));
  });

  it('never inverts a single-day custom range that starts today', () => {
    const { start, end } = analyticsWindow(
      AnalyticsDateRange.custom(day(0), day(0)),
      REFERENCE,
    );

    expect(end).toEqual(day(-1));
    expect(start).toEqual(day(-1));
  });

  it('clamps a custom range ending today to the last completed day', () => {
    const { start, end } = analyticsWindow(
      AnalyticsDateRange.custom(day(-3), day(0)),
      REFERENCE,
    );

    expect(start).toEqual(day(-3));
    expect(end).toEqual(day(-1));
  });

  it('leaves a fully historical custom range unchanged', () => {
    const { start, end } = analyticsWindow(
      AnalyticsDateRange.custom(day(-5), day(-2)),
      REFERENCE,
    );

    expect(start).toEqual(day(-5));
    expect(end).toEqual(day(-2));
  });
});
