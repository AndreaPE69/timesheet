import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, setSlots, setVacation, getSetting, setSetting } from './lib/db';
import { dayKind, formatDay, parseIso, todayIso, weekDates, weekdayShort } from './lib/dates';
import { ACTIVITIES, COMPANIES, WORK_END, WORK_START, type Activity, type CompanyKey, type DayRecord, emptyDay, hh, hoursFor } from './lib/model';

const HOURS = Array.from({ length: 24 }, (_, h) => h);
type Cell = { d: number; h: number };

export default function WeekView({ anchor }: { anchor: string }) {
  const dates = useMemo(() => weekDates(anchor), [anchor]);
  const records = useLiveQuery(() => db.days.where('date').between(dates[0], dates[6], true, true).toArray(), [dates[0]]);
  const days = useMemo(() => new Map((records ?? []).map((r) => [r.date, r])), [records]);
  const today = todayIso();
  const year = parseIso(anchor).y;
  const hoursPerDay = useLiveQuery(() => getSetting<number>('hoursPerDay', 8), [], 8) || 8;
  const allowance = useLiveQuery(() => getSetting<number>('vacationAllowance', 25), [], 25);
  const vacUsed = useLiveQuery(
    () =>
      db.days
        .where('date')
        .between(`${year}-01-01`, `${year}-12-31`, true, true)
        .filter((d) => d.vacation && dayKind(d.date).kind === 'workday')
        .count(),
    [year],
    0,
  );
  const yearHours = useLiveQuery(
    async () => {
      let k = 0, m = 0;
      await db.days.where('date').between(`${year}-01-01`, `${year}-12-31`, true, true).each((d) => {
        k += hoursFor(d, 'kranji');
        m += hoursFor(d, 'mysep');
      });
      return { k, m };
    },
    [year],
    { k: 0, m: 0 },
  );

  const [sel, setSel] = useState<{ a: Cell; b: Cell } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [company, setCompany] = useState<CompanyKey>('kranji');
  const [activity, setActivity] = useState<Activity>('Sales & BD');
  const [note, setNote] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);

  // Remember the last company and activity used.
  useEffect(() => {
    getSetting<{ company: CompanyKey; activity: Activity } | null>('lastSlot', null).then((s) => {
      if (s) {
        setCompany(s.company);
        if ((ACTIVITIES as readonly string[]).includes(s.activity)) setActivity(s.activity);
      }
    });
  }, []);

  // Start the view at 08:00 once the grid is on screen.
  const loaded = !!records;
  useEffect(() => {
    if (loaded && scroller.current) scroller.current.scrollTop = 8 * 30;
  }, [loaded]);

  useEffect(() => setSel(null), [anchor]);

  const rect = useMemo(() => {
    if (!sel) return null;
    return {
      d0: Math.min(sel.a.d, sel.b.d),
      d1: Math.max(sel.a.d, sel.b.d),
      h0: Math.min(sel.a.h, sel.b.h),
      h1: Math.max(sel.a.h, sel.b.h),
    };
  }, [sel]);

  const inSel = (d: number, h: number) => !!rect && d >= rect.d0 && d <= rect.d1 && h >= rect.h0 && h <= rect.h1;

  const cells = useCallback(() => {
    if (!rect) return [];
    const out: { date: string; hour: number }[] = [];
    for (let d = rect.d0; d <= rect.d1; d++) for (let h = rect.h0; h <= rect.h1; h++) out.push({ date: dates[d], hour: h });
    return out;
  }, [rect, dates]);

  // When a selection is made, prefill the editor from its first filled hour.
  const prefill = (r: { d0: number; h0: number; d1: number; h1: number }) => {
    for (let d = r.d0; d <= r.d1; d++)
      for (let h = r.h0; h <= r.h1; h++) {
        const s = days.get(dates[d])?.slots[h];
        if (s) {
          setCompany(s.company);
          setActivity(s.activity);
          setNote(s.note);
          return;
        }
      }
    setNote('');
  };

  useEffect(() => {
    const up = () => {
      if (!dragging) return;
      setDragging(false);
      if (rect) {
        prefill(rect);
        setTimeout(() => noteRef.current?.focus(), 0);
      }
    };
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  });

  const apply = async () => {
    if (!rect) return;
    await setSlots(cells(), { company, activity, note: note.trim() });
    await setSetting('lastSlot', { company, activity });
    setSel(null);
  };
  const clear = async () => {
    if (!rect) return;
    await setSlots(cells(), null);
    setSel(null);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!sel) return;
      const tag = (e.target as HTMLElement).tagName;
      if (e.key === 'Escape') setSel(null);
      if ((e.key === 'Delete' || e.key === 'Backspace') && tag !== 'INPUT') {
        e.preventDefault();
        clear();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  if (!records) return <div className="loading">Loading…</div>;

  const selHours = rect ? (rect.h1 - rect.h0 + 1) * (rect.d1 - rect.d0 + 1) : 0;
  const selLabel = rect
    ? `${rect.d0 === rect.d1 ? formatDay(dates[rect.d0]) : `${formatDay(dates[rect.d0])} to ${formatDay(dates[rect.d1])}`}, ${hh(rect.h0)}-${hh(rect.h1 + 1)}`
    : '';
  const weekK = dates.reduce((s, d) => s + hoursFor(days.get(d), 'kranji'), 0);
  const weekM = dates.reduce((s, d) => s + hoursFor(days.get(d), 'mysep'), 0);

  const weekT = weekK + weekM;
  const days1 = (h: number) => Math.round((h / hoursPerDay) * 10) / 10;
  const yK = yearHours.k, yM = yearHours.m, yT = yK + yM;
  const yPctK = yT ? Math.round((yK / yT) * 100) : 0;
  const yPctM = yT ? 100 - yPctK : 0;
  const Rows = ({ wh, yh, wp, yp }: { wh: number; yh: number; wp?: number; yp?: number }) => (
    <table className="dt">
      <tbody>
        <tr>
          <th>This week</th>
          <td className="d">{days1(wh)} d</td>
          <td>{wh} h</td>
          <td>{wp !== undefined ? `${wp}%` : ''}</td>
        </tr>
        <tr className="yr">
          <th>Year {year}</th>
          <td className="d">{days1(yh)} d</td>
          <td>{yh} h</td>
          <td>{yp !== undefined ? `${yp}%` : ''}</td>
        </tr>
      </tbody>
    </table>
  );
  const pctK = weekT ? Math.round((weekK / weekT) * 100) : 0;
  const pctM = weekT ? 100 - pctK : 0;
  const workdays = dates.filter((d) => dayKind(d).kind === 'workday' && !days.get(d)?.vacation).length;

  return (
    <>
    <section className="wdash">
      <div className="card kranji">
        <div className="k">Kranji</div>
        <Rows wh={weekK} yh={yK} wp={pctK} yp={yPctK} />
      </div>
      <div className="card mysep">
        <div className="k">MySep</div>
        <Rows wh={weekM} yh={yM} wp={pctM} yp={yPctM} />
      </div>
      <div className="card">
        <div className="k">Total</div>
        <Rows wh={weekT} yh={yT} />
        <div className="s">This week available: {workdays} {workdays === 1 ? 'day' : 'days'} ({workdays * hoursPerDay} h)</div>
      </div>
      <div className="card vacation">
        <div className="k">Vacation {year}</div>
        <div className="v">{vacUsed}/{allowance} <small>days</small></div>
        <div className="s">{Math.max(0, allowance - vacUsed)} left{vacUsed > allowance ? ` · ${vacUsed - allowance} over` : ''}</div>
      </div>
      <div className="card split">
        <div className="k">Split</div>
        <div className="bar" title={`Kranji ${pctK}% - MySep ${pctM}%`}>
          {weekT === 0 ? <div className="empty">No hours yet</div> : (
            <>
              {weekK > 0 && <div className="kranji" style={{ width: `${pctK}%` }}>{pctK >= 12 ? `${pctK}%` : ''}</div>}
              {weekM > 0 && <div className="mysep" style={{ width: `${pctM}%` }}>{pctM >= 12 ? `${pctM}%` : ''}</div>}
            </>
          )}
        </div>
        <div className="s"><span className="kk">Kranji</span> · <span className="mm">MySep</span> · 1 day = {hoursPerDay} h</div>
      </div>
    </section>
    <div className="week">
      <div className="grid-wrap">
        <div className="wk-head">
          <div className="corner">
            <div className="wk-tot kranji">K {weekK}h</div>
            <div className="wk-tot mysep">M {weekM}h</div>
          </div>
          {dates.map((date) => {
            const rec = days.get(date) ?? emptyDay(date);
            const k = dayKind(date);
            const red = rec.vacation || k.kind === 'sunday' || k.kind === 'holiday';
            const kh = hoursFor(rec, 'kranji'), mh = hoursFor(rec, 'mysep');
            return (
              <div key={date} className={`dh ${red ? 'red' : k.kind === 'saturday' ? 'blue' : ''} ${date === today ? 'today' : ''}`}>
                <div className="dname">
                  {weekdayShort(date)} <b>{parseIso(date).d}</b>
                </div>
                <div className="dsub">{rec.vacation ? 'Vacation' : k.holiday ?? ' '}</div>
                <div className="dtot">
                  {kh > 0 && <span className="kranji">K {kh}</span>}
                  {mh > 0 && <span className="mysep">M {mh}</span>}
                </div>
                <label className="vac" title="Mark the whole day as vacation">
                  <input type="checkbox" checked={rec.vacation} onChange={(e) => setVacation(date, e.target.checked)} /> Vacation
                </label>
              </div>
            );
          })}
        </div>
        <div className="grid-scroll" ref={scroller}>
          <div className="grid" onMouseLeave={() => undefined}>
            {HOURS.map((h) => (
              <div key={h} className={`hrow ${h >= WORK_START && h < WORK_END ? 'work' : 'off'}`}>
                <div className="hlabel">{hh(h)}</div>
                {dates.map((date, d) => {
                  const rec: DayRecord | undefined = days.get(date);
                  const s = rec?.slots[h];
                  const same = (x?: typeof s) => !!s && !!x && x.company === s.company && x.activity === s.activity && x.note === s.note;
                  const cont = same(rec?.slots[h - 1]);
                  const second = cont && !same(rec?.slots[h - 2]);
                  const single = !!s && !cont && !same(rec?.slots[h + 1]);
                  const k = dayKind(date).kind;
                  return (
                    <div
                      key={date}
                      className={`cell ${s ? `filled ${s.company}` : ''} ${cont ? 'cont' : ''} ${inSel(d, h) ? 'sel' : ''} ${rec?.vacation ? 'vacday' : k === 'sunday' || k === 'holiday' ? 'redday' : k === 'saturday' ? 'blueday' : ''}`}
                      data-cell={`${date} ${hh(h)}`}
                      title={s ? `${COMPANIES.find((c) => c.key === s.company)!.name} - ${s.activity}${s.note ? `\n${s.note}` : ''}` : undefined}
                      onMouseDown={(e) => {
                        if (e.button !== 0) return;
                        e.preventDefault();
                        setSel({ a: { d, h }, b: { d, h } });
                        setDragging(true);
                      }}
                      onMouseEnter={() => dragging && setSel((p) => (p ? { a: p.a, b: { d, h } } : p))}
                    >
                      {s && !cont && <span className="act">{s.activity}</span>}
                      {s && s.note && (single || second) && <span className="note">{s.note}</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <aside className="side">
        {!rect ? (
          <div className="side-help">
            <h3>Fill your hours</h3>
            <p>Click an hour, or drag over several hours (also across days), then choose company, activity and a short note.</p>
            <p className="muted">Working hours 09:00-18:00 are highlighted. Delete clears the selected hours. Esc cancels.</p>
            <div className="legend2">
              {COMPANIES.map((c) => (
                <div key={c.key}><span className={`sw ${c.key}`} /> {c.name}</div>
              ))}
            </div>
          </div>
        ) : (
          <div className="editor2">
            <div className="sel-label">{selLabel}</div>
            <div className="muted">{selHours} {selHours === 1 ? 'hour' : 'hours'}</div>
            <div className="seg">
              {COMPANIES.map((c) => (
                <button key={c.key} className={`${c.key} ${company === c.key ? 'on' : ''}`} onClick={() => setCompany(c.key)}>{c.name}</button>
              ))}
            </div>
            <div className="acts">
              {ACTIVITIES.map((a) => (
                <button key={a} className={`chip ${company} ${activity === a ? 'on' : ''}`} onClick={() => setActivity(a)}>{a}</button>
              ))}
            </div>
            <input
              ref={noteRef}
              placeholder="Note (e.g. call with NMDC, offer E26-09-009)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && apply()}
            />
            <div className="btns">
              <button className="primary" onClick={apply}>Save</button>
              <button onClick={clear}>Clear hours</button>
              <button className="ghost" onClick={() => setSel(null)}>Cancel</button>
            </div>
          </div>
        )}
      </aside>
    </div>
    </>
  );
}
