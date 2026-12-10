import { describe, it, expect } from 'vitest';
import { easter, italianHolidays, dayKind, daysInMonth, weekdayIndex } from './dates';

describe('dates', () => {
  it('computes Easter', () => {
    expect(easter(2026)).toEqual({ month: 4, day: 5 });
    expect(easter(2027)).toEqual({ month: 3, day: 28 });
    expect(easter(2028)).toEqual({ month: 4, day: 16 });
  });
  it('lists 12 Italian holidays', () => {
    const h = italianHolidays(2027);
    expect(h.size).toBe(12);
    expect(h.get('2027-03-29')).toBe('Easter Monday');
  });
  it('classifies days', () => {
    expect(dayKind('2027-01-02').kind).toBe('saturday');
    expect(dayKind('2027-01-03').kind).toBe('sunday');
    expect(dayKind('2027-01-06').kind).toBe('holiday');
    expect(dayKind('2027-12-25').kind).toBe('holiday');
    expect(dayKind('2027-01-04').kind).toBe('workday');
  });
  it('month lengths and weekdays', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(weekdayIndex('2026-12-01')).toBe(1);
  });
});

import { weekStart, isoWeek, addDays, weekLabel } from './dates';
describe('weeks', () => {
  it('works out weeks', () => {
    expect(weekStart('2026-12-10')).toBe('2026-12-07');
    expect(isoWeek('2026-12-10')).toBe(50);
    expect(isoWeek('2027-01-01')).toBe(53);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(weekLabel('2026-12-31').range).toBe('28 Dec 2026 - 3 Jan 2027');
  });
});
