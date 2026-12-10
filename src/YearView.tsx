import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './lib/db';
import { fmtHours, iso, monthName } from './lib/dates';
import { hoursFor } from './lib/model';

export default function YearView({ year, onOpen }: { year: number; onOpen: (m: number) => void }) {
  const records = useLiveQuery(() => db.days.where('date').between(iso(year, 1, 1), iso(year, 12, 31), true, true).toArray(), [year]);
  const rows = useMemo(() => {
    const r = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, k: 0, s: 0, worked: 0, vac: 0 }));
    for (const d of records ?? []) {
      const x = r[Number(d.date.slice(5, 7)) - 1];
      const a = hoursFor(d, 'kranji'), b = hoursFor(d, 'mysep');
      x.k += a;
      x.s += b;
      if (a + b > 0) x.worked++;
      if (d.vacation) x.vac++;
    }
    return r;
  }, [records]);
  const tot = rows.reduce((a, x) => ({ k: a.k + x.k, s: a.s + x.s, worked: a.worked + x.worked, vac: a.vac + x.vac }), { k: 0, s: 0, worked: 0, vac: 0 });
  const pct = (a: number, b: number) => (a + b > 0 ? `${Math.round((a / (a + b)) * 100)}%` : '');
  if (!records) return <div className="loading">Loading…</div>;
  return (
    <section className="year">
      <table>
        <thead>
          <tr>
            <th>Month</th>
            <th className="num kranji">Kranji h</th>
            <th className="num mysep">MySep h</th>
            <th className="num">Total h</th>
            <th className="num">Kranji %</th>
            <th className="num">MySep %</th>
            <th className="num">Days worked</th>
            <th className="num">Vacation</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.m} onClick={() => onOpen(x.m)} title="Open this month">
              <td>{monthName(x.m)}</td>
              <td className="num">{x.k ? fmtHours(x.k) : ''}</td>
              <td className="num">{x.s ? fmtHours(x.s) : ''}</td>
              <td className="num strong">{x.k + x.s ? fmtHours(x.k + x.s) : ''}</td>
              <td className="num">{pct(x.k, x.s)}</td>
              <td className="num">{pct(x.s, x.k)}</td>
              <td className="num">{x.worked || ''}</td>
              <td className="num">{x.vac || ''}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total {year}</td>
            <td className="num">{fmtHours(tot.k)}</td>
            <td className="num">{fmtHours(tot.s)}</td>
            <td className="num">{fmtHours(tot.k + tot.s)}</td>
            <td className="num">{pct(tot.k, tot.s)}</td>
            <td className="num">{pct(tot.s, tot.k)}</td>
            <td className="num">{tot.worked}</td>
            <td className="num">{tot.vac}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
