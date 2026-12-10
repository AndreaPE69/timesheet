import type { CompanyKey, DayRecord } from './model';
import { COMPANIES } from './model';
import { formatDay, monthDates, monthName, pad, dayKind } from './dates';

export interface ReportRow {
  date: string;
  hours: number;
  activities: string;
  description: string;
  vacation: boolean;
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

export function buildReport(
  days: Map<string, DayRecord>,
  key: CompanyKey,
  year: number,
  month: number,
  consultant: string,
): CompanyReport {
  const company = COMPANIES.find((c) => c.key === key)!;
  const rows: ReportRow[] = [];
  for (const date of monthDates(year, month)) {
    const e = days.get(date)?.[key];
    if (!e) continue;
    const hours = e.hours ?? 0;
    const vacation = e.activities.includes('Vacation');
    if (hours === 0 && e.activities.length === 0 && !e.description.trim()) continue;
    rows.push({ date, hours, activities: e.activities.join(', '), description: e.description.trim(), vacation });
  }
  return {
    company,
    year,
    month,
    consultant,
    rows,
    totalHours: rows.reduce((s, r) => s + r.hours, 0),
    daysWorked: rows.filter((r) => r.hours > 0).length,
    vacationDays: rows.filter((r) => r.vacation).length,
  };
}

export const periodLabel = (r: { year: number; month: number }) => `${monthName(r.month)} ${r.year}`;

export function reportFileName(r: CompanyReport, ext: string) {
  return `Timesheet ${r.year}-${pad(r.month)} ${r.company.legal.replace(' Pte Ltd', '')} - ${r.consultant}.${ext}`;
}

export { formatDay, dayKind };
