import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSetting } from './lib/db';
import { dayKind, formatDay, iso, daysInMonth, monthDates, todayIso, monthName } from './lib/dates';
import { COMPANIES, blocks, hoursFor, hh } from './lib/model';
import { buildReport } from './lib/report';
import { exportPdf, exportXlsx } from './lib/export';

export default function MonthView({ year, month, consultant, onOpenDay }: { year: number; month: number; consultant: string; onOpenDay: (date: string) => void }) {
  const from = iso(year, month, 1);
  const to = iso(year, month, daysInMonth(year, month));
  const records = useLiveQuery(() => db.days.where('date').between(from, to, true, true).toArray(), [from, to]);
  const days = useMemo(() => new Map((records ?? []).map((d) => [d.date, d])), [records]);
  const today = todayIso();
  const [busy, setBusy] = useState('');
  const hpd = useLiveQuery(() => getSetting<number>('hoursPerDay', 8), [], 8) || 8;
  const d1 = (h: number) => Math.round((h / hpd) * 10) / 10;

  const totals = useMemo(() => {
    let k = 0, m = 0, worked = 0, vac = 0;
    for (const d of days.values()) {
      const a = hoursFor(d, 'kranji'), b = hoursFor(d, 'mysep');
      k += a; m += b;
      if (a + b > 0) worked++;
      if (d.vacation) vac++;
    }
    return { k, m, worked, vac };
  }, [days]);

  const doExport = async (key: 'kranji' | 'mysep', kind: 'pdf' | 'xlsx') => {
    setBusy(`${key}-${kind}`);
    try {
      const r = buildReport(days, key, year, month, consultant);
      await (kind === 'pdf' ? exportPdf(r) : exportXlsx(r));
    } catch (e) {
      alert(`Export failed: ${(e as Error).message}`);
    } finally {
      setBusy('');
    }
  };

  if (!records) return <div className="loading">Loading…</div>;
  const pct = (x: number) => (totals.k + totals.m > 0 ? Math.round((x / (totals.k + totals.m)) * 100) : 0);
  const pl = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

  return (
    <>
      <section className="cards">
        <div className="card kranji"><div className="k">Kranji</div><div className="v">{d1(totals.k)} d <small>{totals.k} h</small></div><div className="s">{pct(totals.k)}% of total</div></div>
        <div className="card mysep"><div className="k">MySep</div><div className="v">{d1(totals.m)} d <small>{totals.m} h</small></div><div className="s">{pct(totals.m)}% of total</div></div>
        <div className="card"><div className="k">Total</div><div className="v">{d1(totals.k + totals.m)} d <small>{totals.k + totals.m} h</small></div><div className="s">{pl(totals.worked, 'day')} worked</div></div>
        <div className="card"><div className="k">Vacation</div><div className="v">{totals.vac}</div><div className="s">{totals.vac === 1 ? 'day' : 'days'}</div></div>
      </section>

      <section className="exports">
        <span className="title">Export {monthName(month)} {year}</span>
        {COMPANIES.map((c) => (
          <div key={c.key} className={`exp ${c.key}`}>
            <span>{c.name}</span>
            <button disabled={!!busy} onClick={() => doExport(c.key, 'pdf')}>{busy === `${c.key}-pdf` ? '…' : 'PDF'}</button>
            <button disabled={!!busy} onClick={() => doExport(c.key, 'xlsx')}>{busy === `${c.key}-xlsx` ? '…' : 'Excel'}</button>
          </div>
        ))}
      </section>

      <section className="mtable">
        <div className="mhead">
          <div>Date</div><div className="num kranji">Kranji h</div><div className="num mysep">MySep h</div><div className="num">Total</div><div>Hours</div>
        </div>
        {monthDates(year, month).map((date) => {
          const d = days.get(date);
          const k = dayKind(date);
          const kh = hoursFor(d, 'kranji'), mh = hoursFor(d, 'mysep');
          const red = d?.vacation || k.kind === 'sunday' || k.kind === 'holiday';
          return (
            <div key={date} className={`mrow ${red ? 'red' : k.kind === 'saturday' ? 'blue' : ''} ${date === today ? 'today' : ''}`} onClick={() => onOpenDay(date)} title="Open this week">
              <div className="date">{formatDay(date)}{(d?.vacation || k.holiday) && <span className="hol">{d?.vacation ? 'Vacation' : k.holiday}</span>}</div>
              <div className="num">{kh || ''}</div>
              <div className="num">{mh || ''}</div>
              <div className="num total">{kh + mh || ''}</div>
              <div className="tags">
                {blocks(d).map((b, i) => (
                  <span key={i} className={`tag ${b.company}`} title={b.note}>{hh(b.from)}-{hh(b.to)} {b.activity}</span>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}
