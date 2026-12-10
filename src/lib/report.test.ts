import { describe, it, expect } from 'vitest';
import { buildReport } from './report';
import { emptyDay } from './model';

describe('buildReport', () => {
  it('keeps only the chosen company and sums hours', () => {
    const a = emptyDay('2026-12-01');
    a.kranji = { hours: 3, activities: ['Sales & BD'], description: 'Call NMDC' };
    a.mysep = { hours: 5, activities: ['Technical support'], description: '' };
    const b = emptyDay('2026-12-02');
    b.mysep = { hours: 2.5, activities: [], description: '' };
    const c = emptyDay('2026-12-03');
    c.kranji = { hours: null, activities: ['Vacation'], description: '' };
    c.mysep = { hours: null, activities: ['Vacation'], description: '' };
    const m = new Map([a, b, c].map((d) => [d.date, d]));
    const k = buildReport(m, 'kranji', 2026, 12, 'Andrea Luongo');
    expect(k.rows.map((r) => r.date)).toEqual(['2026-12-01', '2026-12-03']);
    expect(k.totalHours).toBe(3);
    expect(k.daysWorked).toBe(1);
    expect(k.vacationDays).toBe(1);
    const ms = buildReport(m, 'mysep', 2026, 12, 'Andrea Luongo');
    expect(ms.totalHours).toBe(7.5);
    expect(ms.daysWorked).toBe(2);
  });
});
