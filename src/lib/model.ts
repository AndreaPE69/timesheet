export type CompanyKey = 'kranji' | 'mysep';

export const COMPANIES: { key: CompanyKey; name: string; legal: string; color: string }[] = [
  { key: 'kranji', name: 'Kranji', legal: 'Kranji Solutions Pte Ltd', color: '#0f766e' },
  { key: 'mysep', name: 'MySep', legal: 'MySep Pte Ltd', color: '#1d4ed8' },
];

export const ACTIVITIES = [
  'Sales & BD',
  'Quotations & proposals',
  'Technical support',
  'Travel',
  'Admin',
] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** Working hours that are highlighted in the grid: 09:00 to 18:00. */
export const WORK_START = 9;
export const WORK_END = 18;

export interface Slot {
  company: CompanyKey;
  activity: Activity;
  note: string;
}

export interface DayRecord {
  date: string; // YYYY-MM-DD
  /** key = hour 0..23 (the hour that starts at that time) */
  slots: Record<number, Slot>;
  vacation: boolean;
  updatedAt: number;
}

export const emptyDay = (date: string): DayRecord => ({ date, slots: {}, vacation: false, updatedAt: 0 });

export const isEmptyDay = (d: DayRecord) => !d.vacation && Object.keys(d.slots).length === 0;

export function hoursFor(d: DayRecord | undefined, key: CompanyKey) {
  if (!d) return 0;
  return Object.values(d.slots).filter((s) => s.company === key).length;
}

export const dayTotal = (d: DayRecord | undefined) => (d ? Object.keys(d.slots).length : 0);

export interface Block {
  from: number; // hour
  to: number; // exclusive
  company: CompanyKey;
  activity: Activity;
  note: string;
}

/** Merge consecutive hours with the same company, activity and note. */
export function blocks(d: DayRecord | undefined): Block[] {
  if (!d) return [];
  const out: Block[] = [];
  for (let h = 0; h < 24; h++) {
    const s = d.slots[h];
    if (!s) continue;
    const last = out[out.length - 1];
    if (last && last.to === h && last.company === s.company && last.activity === s.activity && last.note === s.note) last.to = h + 1;
    else out.push({ from: h, to: h + 1, company: s.company, activity: s.activity, note: s.note });
  }
  return out;
}

export const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
