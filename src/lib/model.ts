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
  'Vacation',
] as const;
export type Activity = (typeof ACTIVITIES)[number];

export interface CompanyEntry {
  hours: number | null;
  activities: Activity[];
  description: string;
}

export interface DayRecord {
  date: string; // YYYY-MM-DD
  kranji: CompanyEntry;
  mysep: CompanyEntry;
  updatedAt: number;
}

export const emptyEntry = (): CompanyEntry => ({ hours: null, activities: [], description: '' });

export const emptyDay = (date: string): DayRecord => ({
  date,
  kranji: emptyEntry(),
  mysep: emptyEntry(),
  updatedAt: 0,
});

export const isVacation = (d: DayRecord | undefined) =>
  !!d && (d.kranji.activities.includes('Vacation') || d.mysep.activities.includes('Vacation'));

export const dayTotal = (d: DayRecord | undefined) =>
  d ? (d.kranji.hours ?? 0) + (d.mysep.hours ?? 0) : 0;

export const entryIsEmpty = (e: CompanyEntry) =>
  (e.hours ?? 0) === 0 && e.activities.length === 0 && e.description.trim() === '';
