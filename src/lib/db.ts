import Dexie, { type Table } from 'dexie';
import type { Activity, DayRecord, Slot } from './model';
import { ACTIVITIES, WORK_START, emptyDay, isEmptyDay } from './model';

export interface Setting {
  key: string;
  value: unknown;
}

class TimesheetDB extends Dexie {
  days!: Table<DayRecord, string>;
  settings!: Table<Setting, string>;
  constructor() {
    super('timesheet');
    this.version(1).stores({ days: 'date', settings: 'key' });
    // v2: hourly slots. Convert the first version's per-day hours into hours from 09:00.
    this.version(2)
      .stores({ days: 'date', settings: 'key' })
      .upgrade((tx) =>
        tx
          .table('days')
          .toCollection()
          .modify((rec: Record<string, unknown>) => {
            if (rec.slots) return;
            type Old = { hours: number | null; activities: string[]; description: string };
            const slots: Record<number, Slot> = {};
            let h = WORK_START;
            let vacation = false;
            for (const company of ['kranji', 'mysep'] as const) {
              const e = rec[company] as Old | undefined;
              if (!e) continue;
              if (e.activities?.includes('Vacation')) vacation = true;
              const act = (e.activities ?? []).find((a): a is Activity => (ACTIVITIES as readonly string[]).includes(a)) ?? 'Admin';
              for (let i = 0; i < Math.round(e.hours ?? 0) && h < 24; i++, h++) slots[h] = { company, activity: act, note: e.description ?? '' };
            }
            rec.slots = slots;
            rec.vacation = vacation;
            delete rec.kranji;
            delete rec.mysep;
          }),
      );
  }
}

export const db = new TimesheetDB();

if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
  navigator.storage.persist().catch(() => undefined);
}

async function put(d: DayRecord) {
  if (isEmptyDay(d)) await db.days.delete(d.date);
  else await db.days.put({ ...d, updatedAt: Date.now() });
}

/** Set (or clear, with slot = null) the given hours on the given days. */
export async function setSlots(cells: { date: string; hour: number }[], slot: Slot | null) {
  await db.transaction('rw', db.days, async () => {
    const byDate = new Map<string, number[]>();
    for (const c of cells) byDate.set(c.date, [...(byDate.get(c.date) ?? []), c.hour]);
    for (const [date, hours] of byDate) {
      const cur = (await db.days.get(date)) ?? emptyDay(date);
      const slots = { ...cur.slots };
      for (const h of hours) {
        if (slot) slots[h] = { ...slot };
        else delete slots[h];
      }
      await put({ ...cur, slots });
    }
  });
}

export async function setVacation(date: string, vacation: boolean) {
  await db.transaction('rw', db.days, async () => {
    const cur = (await db.days.get(date)) ?? emptyDay(date);
    await put({ ...cur, vacation });
  });
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const s = await db.settings.get(key);
  return (s?.value as T) ?? fallback;
}

export const setSetting = (key: string, value: unknown) => db.settings.put({ key, value });

export interface Backup {
  app: 'timesheet';
  version: 2;
  exportedAt: string;
  days: DayRecord[];
  settings: Setting[];
}

export async function makeBackup(): Promise<Backup> {
  return {
    app: 'timesheet',
    version: 2,
    exportedAt: new Date().toISOString(),
    days: await db.days.toArray(),
    settings: await db.settings.toArray(),
  };
}

export async function restoreBackup(b: Backup) {
  if (b?.app !== 'timesheet' || !Array.isArray(b.days)) throw new Error('This is not a Timesheet backup file.');
  if (b.days.some((d) => !('slots' in d))) throw new Error('This backup is from the old daily version and cannot be restored here.');
  await db.transaction('rw', db.days, db.settings, async () => {
    await db.days.clear();
    await db.days.bulkPut(b.days);
    await db.settings.bulkPut(b.settings ?? []);
  });
  await setSetting('lastBackup', Date.now());
}
