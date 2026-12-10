import type { CompanyKey, DayRecord } from './model';
import { COMPANIES, blocks, hh } from './model';
import { monthDates, monthName, pad } from './dates';

export interface ReportRow {
  date: string;
  time: string;
  hours: number;
  activity: string;
  note: string;
  vacation: boolean;
  firstOfDay: boolean;
}

export interface CompanyReport {
  company: (typeof COMPANIES)[number];
  year: number;
  month: number;
  consultant: string;
  rows: ReportRow[];
  totalHours: number;
  daysWorked: number;
  vacationDays: number;
}

export function buildReport(days: Map<string, DayRecord>, key: CompanyKey, year: number, month: number, consultant: string): CompanyReport {
  const company = COMPANIES.find((c) => c.key === key)!;
  const rows: ReportRow[] = [];
  let daysWorked = 0;
  let vacationDays = 0;
  for (const date of monthDates(year, month)) {
    const d = days.get(date);
    if (!d) continue;
    const bs = blocks(d).filter((b) => b.company === key);
    if (d.vacation) {
      vacationDays++;
      rows.push({ date, time: '', hours: 0, activity: 'Vacation', note: '', vacation: true, firstOfDay: true });
    }
    if (bs.length) daysWorked++;
    bs.forEach((b, i) =>
      rows.push({
        date,
        time: `${hh(b.from)}-${hh(b.to === 24 ? 24 : b.to)}`,
        hours: b.to - b.from,
        activity: b.activity,
        note: b.note,
        vacation: false,
        firstOfDay: i === 0 && !d.vacation,
      }),
    );
  }
  return { company, year, month, consultant, rows, totalHours: rows.reduce((s, r) => s + r.hours, 0), daysWorked, vacationDays };
}

export const periodLabel = (r: { year: number; month: number }) => `${monthName(r.month)} ${r.year}`;

export function reportFileName(r: CompanyReport, ext: string) {
  return `Timesheet ${r.year}-${pad(r.month)} ${r.company.legal.replace(' Pte Ltd', '')} - ${r.consultant}.${ext}`;
}
