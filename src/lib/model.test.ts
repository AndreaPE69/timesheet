import { describe, it, expect } from 'vitest';
import { blocks, emptyDay, hoursFor } from './model';

describe('model', () => {
  it('merges consecutive hours into blocks', () => {
    const d = emptyDay('2026-12-10');
    for (const h of [9, 10, 11]) d.slots[h] = { company: 'kranji', activity: 'Quotations & proposals', note: 'NMDC offer' };
    d.slots[12] = { company: 'kranji', activity: 'Quotations & proposals', note: 'other' };
    d.slots[14] = { company: 'mysep', activity: 'Technical support', note: '' };
    d.slots[15] = { company: 'mysep', activity: 'Technical support', note: '' };
    const b = blocks(d);
    expect(b.map((x) => [x.from, x.to, x.company])).toEqual([[9, 12, 'kranji'], [12, 13, 'kranji'], [14, 16, 'mysep']]);
    expect(hoursFor(d, 'kranji')).toBe(4);
    expect(hoursFor(d, 'mysep')).toBe(2);
  });
});
