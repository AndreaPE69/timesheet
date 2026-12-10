export const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

export function parseIso(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d };
}

export function daysInMonth(y: number, m: number) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(s: string) {
  const { y, m, d } = parseIso(s);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON3 = MONTHS.map((m) => m.slice(0, 3));

export const monthName = (m: number) => MONTHS[m - 1];
export const weekdayShort = (s: string) => WD[weekdayIndex(s)];
export function formatDay(s: string) {
  const { y, m, d } = parseIso(s);
  return `${WD[weekdayIndex(s)]} ${pad(d)} ${MON3[m - 1]} ${y}`;
}
export function formatDayShort(s: string) {
  const { m, d } = parseIso(s);
  return `${pad(d)}/${pad(m)}`;
}

/** Easter Sunday (Gregorian), Meeus/Jones/Butcher algorithm. */
export function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

/** Italian national public holidays for a year: map ISO date -> name. */
export function italianHolidays(y: number): Map<string, string> {
  const h = new Map<string, string>([
    [iso(y, 1, 1), "New Year's Day"],
    [iso(y, 1, 6), 'Epiphany'],
    [iso(y, 4, 25), 'Liberation Day'],
    [iso(y, 5, 1), 'Labour Day'],
    [iso(y, 6, 2), 'Republic Day'],
    [iso(y, 8, 15), 'Ferragosto'],
    [iso(y, 11, 1), "All Saints' Day"],
    [iso(y, 12, 8), 'Immaculate Conception'],
    [iso(y, 12, 25), 'Christmas Day'],
    [iso(y, 12, 26), "St Stephen's Day"],
  ]);
  const e = easter(y);
  const es = new Date(Date.UTC(y, e.month - 1, e.day));
  const em = new Date(es.getTime() + 86400000);
  h.set(iso(y, e.month, e.day), 'Easter Sunday');
  h.set(iso(em.getUTCFullYear(), em.getUTCMonth() + 1, em.getUTCDate()), 'Easter Monday');
  return h;
}

export type DayKind = 'workday' | 'saturday' | 'sunday' | 'holiday';

export function dayKind(s: string): { kind: DayKind; holiday?: string } {
  const { y } = parseIso(s);
  const hol = italianHolidays(y).get(s);
  if (hol) return { kind: 'holiday', holiday: hol };
  const wd = weekdayIndex(s);
  if (wd === 6) return { kind: 'sunday' };
  if (wd === 5) return { kind: 'saturday' };
  return { kind: 'workday' };
}

export function monthDates(y: number, m: number) {
  return Array.from({ length: daysInMonth(y, m) }, (_, i) => iso(y, m, i + 1));
}

export function todayIso() {
  const t = new Date();
  return iso(t.getFullYear(), t.getMonth() + 1, t.getDate());
}

export const fmtHours = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ''));
