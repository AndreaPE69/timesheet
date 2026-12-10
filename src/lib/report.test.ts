import { describe, it, expect } from 'vitest';
import { buildReport } from './report';
import { emptyDay } from './model';

describe('buildReport', () => {
  it('lists time blocks for one company and sums hours', () => {
    const a = emptyDay('2026-12-01');
    for (const h of [9, 10, 11]) a.slots[h] = { company: 'kranji', activity: 'Sales & BD', note: 'Call NMDC' };
    for (const h of [14, 15]) a.slots[h] = { company: 'mysep', activity: 'Technical support', note: '' };
    const b = emptyDay('2026-12-02');
    b.slots[10] = { company: 'mysep', activity: 'Admin', note: '' };
    const c = emptyDay('2026-12-03');
    c.vacation = true;
    const m = new Map([a, b, c].map((d) => [d.date, d]));
    const k = buildReport(m, 'kranji', 2026, 12, 'Andrea Luongo');
    expect(k.rows.map((r) => [r.date, r.time, r.hours])).toEqual([
      ['2026-12-01', '09:00-12:00', 3],
      ['2026-12-03', '', 0],
    ]);
    expect(k.totalHours).toBe(3);
    expect(k.daysWorked).toBe(1);
    expect(k.vacationDays).toBe(1);
    const s = buildReport(m, 'mysep', 2026, 12, 'Andrea Luongo');
    expect(s.totalHours).toBe(3);
    expect(s.daysWorked).toBe(2);
  });
});
