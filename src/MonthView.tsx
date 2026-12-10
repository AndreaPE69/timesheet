import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './lib/db';
import { dayKind, fmtHours, formatDay, iso, daysInMonth, monthDates, todayIso, monthName } from './lib/dates';
import { COMPANIES, type DayRecord, emptyDay, isVacation, dayTotal } from './lib/model';
import { buildReport } from './lib/report';
import { exportPdf, exportXlsx } from './lib/export';
import DayRow from './DayRow';

export default function MonthView({ year, month, consultant }: { year: number; month: number; consultant: string }) {
  const from = iso(year, month, 1);
  const to = iso(year, month, daysInMonth(year, month));
  const records = useLiveQuery(() => db.days.where('date').between(from, to, true, true).toArray(), [from, to]);
  const days = useMemo(() => new Map((records ?? []).map((d) => [d.date, d])), [records]);
  const today = todayIso();
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState('');

  const totals = useMemo(() => {
    let k = 0, m = 0, worked = 0, vac = 0;
    for (const d of days.values()) {
      k += d.kranji.hours ?? 0;
      m += d.mysep.hours ?? 0;
      if (dayTotal(d) > 0) worked++;
      if (isVacation(d)) vac++;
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

  return (
    <>
      <section className="cards">
        <div className="card kranji">
          <div className="k">Kranji</div>
          <div className="v">{fmtHours(totals.k)} h</div>
          <div className="s">{pct(totals.k)}% of total</div>
        </div>
        <div className="card mysep">
          <div className="k">MySep</div>
          <div className="v">{fmtHours(totals.m)} h</div>
          <div className="s">{pct(totals.m)}% of total</div>
        </div>
        <div className="card">
          <div className="k">Total</div>
          <div className="v">{fmtHours(totals.k + totals.m)} h</div>
          <div className="s">{totals.worked} {totals.worked === 1 ? "day" : "days"} worked</div>
        </div>
        <div className="card">
          <div className="k">Vacation</div>
          <div className="v">{totals.vac}</div>
          <div className="s">{totals.vac === 1 ? "day" : "days"}</div>
        </div>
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

      <div className="legend">
        <span className="sw saturday" /> Saturday
        <span className="sw sunday" /> Sunday, public holiday or vacation
        <span className="hint">Click a day to add activities and descriptions.</span>
      </div>

      <section className="table">
        <div className="thead">
          <div>Date</div>
          <div className="num kranji">Kranji h</div>
          <div className="num mysep">MySep h</div>
          <div className="num">Total</div>
          <div>Activities</div>
        </div>
        {monthDates(year, month).map((date) => {
          const rec: DayRecord = days.get(date) ?? emptyDay(date);
          const kind = dayKind(date);
          return (
            <DayRow
              key={date}
              rec={rec}
              label={formatDay(date)}
              holiday={kind.holiday}
              kind={isVacation(rec) || kind.kind === 'holiday' ? 'sunday' : kind.kind}
              isToday={date === today}
              open={open === date}
              onToggle={() => setOpen(open === date ? null : date)}
            />
          );
        })}
      </section>
    </>
  );
}
