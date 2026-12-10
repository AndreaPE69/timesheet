import { useEffect, useState } from 'react';
import { updateEntry } from './lib/db';
import { ACTIVITIES, COMPANIES, type Activity, type CompanyEntry, type CompanyKey, type DayRecord, dayTotal } from './lib/model';
import { fmtHours } from './lib/dates';

interface Props {
  rec: DayRecord;
  label: string;
  holiday?: string;
  kind: string;
  isToday: boolean;
  open: boolean;
  onToggle: () => void;
}

const parseHours = (s: string): number | null => {
  const t = s.replace(',', '.').trim();
  if (t === '') return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(24, Math.round(n * 100) / 100);
};

function HoursInput({ value, onCommit, label }: { value: number | null; onCommit: (v: number | null) => void; label: string }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  useEffect(() => setText(value == null ? '' : String(value)), [value]);
  return (
    <input
      className="hours"
      inputMode="decimal"
      aria-label={label}
      value={text}
      placeholder="–"
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        const v = parseHours(text);
        setText(v == null ? '' : String(v));
        if (v !== value) onCommit(v);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
      }}
    />
  );
}

export default function DayRow({ rec, label, holiday, kind, isToday, open, onToggle }: Props) {
  const update = (key: CompanyKey, patch: Partial<CompanyEntry>) => updateEntry(rec.date, key, patch);

  const total = dayTotal(rec);
  const tags = COMPANIES.flatMap((c) => rec[c.key].activities.map((a) => ({ c: c.key, a })));

  return (
    <div className={`day ${kind} ${isToday ? 'today' : ''} ${open ? 'open' : ''}`}>
      <div className="row" onClick={onToggle}>
        <div className="date">
          <span className="chev">{open ? '▾' : '▸'}</span>
          {label}
          {holiday && <span className="hol">{holiday}</span>}
        </div>
        <div className="num"><HoursInput label={`Kranji hours ${label}`} value={rec.kranji.hours} onCommit={(v) => update('kranji', { hours: v })} /></div>
        <div className="num"><HoursInput label={`MySep hours ${label}`} value={rec.mysep.hours} onCommit={(v) => update('mysep', { hours: v })} /></div>
        <div className="num total">{total ? fmtHours(total) : ''}</div>
        <div className="tags">
          {tags.map((t, i) => (
            <span key={i} className={`tag ${t.c} ${t.a === 'Vacation' ? 'vac' : ''}`}>{t.a}</span>
          ))}
          {!tags.length && (rec.kranji.description || rec.mysep.description) && <span className="muted">notes</span>}
        </div>
      </div>
      {open && (
        <div className="editor">
          {COMPANIES.map((c) => (
            <CompanyEditor key={c.key} name={c.name} cls={c.key} entry={rec[c.key]} onChange={(p) => update(c.key, p)} />
          ))}
        </div>
      )}
    </div>
  );
}

function CompanyEditor({ name, cls, entry, onChange }: { name: string; cls: string; entry: CompanyEntry; onChange: (p: Partial<CompanyEntry>) => void }) {
  const [desc, setDesc] = useState(entry.description);
  useEffect(() => setDesc(entry.description), [entry.description]);
  const toggle = (a: Activity) =>
    onChange({
      activities: entry.activities.includes(a)
        ? entry.activities.filter((x) => x !== a)
        : ACTIVITIES.filter((x) => x === a || entry.activities.includes(x)),
    });
  return (
    <div className={`ce ${cls}`}>
      <div className="ce-head">
        <strong>{name}</strong>
        <label>
          Hours <HoursInput label={`${name} hours`} value={entry.hours} onCommit={(v) => onChange({ hours: v })} />
        </label>
      </div>
      <div className="chips">
        {ACTIVITIES.map((a) => (
          <button key={a} className={`chip ${entry.activities.includes(a) ? 'on' : ''} ${a === 'Vacation' ? 'vac' : ''}`} onClick={() => toggle(a)}>
            {a}
          </button>
        ))}
      </div>
      <textarea
        placeholder={`What did you do for ${name}?`}
        value={desc}
        rows={3}
        onChange={(e) => setDesc(e.target.value)}
        onBlur={() => desc !== entry.description && onChange({ description: desc })}
      />
    </div>
  );
}
