import Dexie, { type Table } from 'dexie';
import type { CompanyEntry, CompanyKey, DayRecord } from './model';
import { emptyDay, entryIsEmpty } from './model';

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
  }
}

export const db = new TimesheetDB();

// Ask the browser not to evict our data under storage pressure.
if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
  navigator.storage.persist().catch(() => undefined);
}

export async function saveDay(d: DayRecord) {
  if (entryIsEmpty(d.kranji) && entryIsEmpty(d.mysep)) {
    await db.days.delete(d.date);
  } else {
    await db.days.put({ ...d, updatedAt: Date.now() });
  }
  await db.settings.put({ key: 'lastEdit', value: Date.now() });
}

/** Apply a patch to one company's entry, reading the latest stored record first. */
export async function updateEntry(date: string, key: CompanyKey, patch: Partial<CompanyEntry>) {
  await db.transaction('rw', db.days, db.settings, async () => {
    const cur = (await db.days.get(date)) ?? emptyDay(date);
    await saveDay({ ...cur, [key]: { ...cur[key], ...patch } });
  });
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const s = await db.settings.get(key);
  return (s?.value as T) ?? fallback;
}

export const setSetting = (key: string, value: unknown) => db.settings.put({ key, value });

export interface Backup {
  app: 'timesheet';
  version: 1;
  exportedAt: string;
  days: DayRecord[];
  settings: Setting[];
}

export async function makeBackup(): Promise<Backup> {
  return {
    app: 'timesheet',
    version: 1,
    exportedAt: new Date().toISOString(),
    days: await db.days.toArray(),
    settings: await db.settings.toArray(),
  };
}

export async function restoreBackup(b: Backup) {
  if (b?.app !== 'timesheet' || !Array.isArray(b.days)) throw new Error('This is not a Timesheet backup file.');
  await db.transaction('rw', db.days, db.settings, async () => {
    await db.days.clear();
    await db.days.bulkPut(b.days);
    await db.settings.bulkPut(b.settings ?? []);
  });
  await setSetting('lastBackup', Date.now());
}
