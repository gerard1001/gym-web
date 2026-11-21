import { describe, expect, it } from 'vitest';

import { type DayHours, WEEK, invalidDays, summarize, weekdaysMatch } from './hours';

const short = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const labels = { day: (d: number) => short[d]!, closed: 'closed', allDay: 'open 24 hours' };
const week = (f: (dow: number) => Partial<DayHours>): DayHours[] =>
  WEEK.map((dow) => ({ dayOfWeek: dow, isClosed: false, opensAt: '05:30', closesAt: '22:00', ...f(dow) }));

describe('opening hours summary', () => {
  it('groups runs of equal days, Monday first', () => {
    const days = week((d) =>
      d === 6 ? { opensAt: '07:00', closesAt: '20:00' } : d === 0 ? { isClosed: true } : {},
    );
    expect(summarize(days, labels)).toBe('Mon–Fri 05:30–22:00 · Sat 07:00–20:00 · Sun closed');
    expect(weekdaysMatch(days)).toBe(true);
  });

  it('says open 24 hours, and spots a weekday that differs', () => {
    expect(
      summarize(
        week(() => ({ opensAt: '00:00', closesAt: '23:59' })),
        labels,
      ),
    ).toBe('Mon–Sun open 24 hours');
    const days = week((d) => (d === 3 ? { closesAt: '18:00' } : {}));
    expect(weekdaysMatch(days)).toBe(false);
    expect(summarize(days, labels)).toBe('Mon–Tue 05:30–22:00 · Wed 05:30–18:00 · Thu–Sun 05:30–22:00');
  });

  it('flags closing before opening, but not closed days', () => {
    const days = week((d) =>
      d === 2 ? { closesAt: '05:00' } : d === 0 ? { isClosed: true, closesAt: '00:00' } : {},
    );
    expect(invalidDays(days)).toEqual([1]);
  });
});
