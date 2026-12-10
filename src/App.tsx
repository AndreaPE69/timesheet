import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSetting } from './lib/db';
import { addDays, monthName, parseIso, todayIso, weekLabel, iso } from './lib/dates';
import WeekView from './WeekView';
import MonthView from './MonthView';
import YearView from './YearView';
import SettingsView from './SettingsView';

type Tab = 'week' | 'month' | 'year' | 'settings';

export default function App() {
  const [tab, setTab] = useState<Tab>('week');
  const [anchor, setAnchor] = useState(todayIso());
  const consultant = useLiveQuery(() => getSetting('consultant', 'Andrea Luongo'), [], 'Andrea Luongo');
  const lastBackup = useLiveQuery(() => getSetting<number>('lastBackup', 0), [], 0);
  const dayCount = useLiveQuery(() => db.days.count(), [], 0);
  const { y, m } = parseIso(anchor);

  useEffect(() => {
    document.title = 'Timesheet';
  }, []);

  const shift = (dir: number) => {
    if (tab === 'week') setAnchor(addDays(anchor, 7 * dir));
    else if (tab === 'month') {
      const n = y * 12 + (m - 1) + dir;
      setAnchor(iso(Math.floor(n / 12), (n % 12) + 1, 1));
    } else setAnchor(iso(y + dir, m, 1));
  };

  const wl = weekLabel(anchor);
  const label = tab === 'week' ? `Week ${wl.week} · ${wl.range}` : tab === 'month' ? `${monthName(m)} ${y}` : String(y);
  const backupDue = dayCount > 0 && Date.now() - (lastBackup || 0) > 30 * 86400000;

  return (
    <div className={`app ${tab === 'week' ? 'wide' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" />
          <span>Timesheet</span>
        </div>
        <nav className="tabs">
          {(['week', 'month', 'year', 'settings'] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        {tab !== 'settings' && (
          <div className="period">
            <button className="icon" onClick={() => shift(-1)} aria-label="Previous">‹</button>
            <span className="label">{label}</span>
            <button className="icon" onClick={() => shift(1)} aria-label="Next">›</button>
            <button className="ghost" onClick={() => setAnchor(todayIso())}>Today</button>
          </div>
        )}
      </header>

      {backupDue && tab !== 'settings' && (
        <div className="banner">
          Your data is stored only in this browser. Last backup: {lastBackup ? new Date(lastBackup).toLocaleDateString('en-GB') : 'never'}.{' '}
          <button className="link" onClick={() => setTab('settings')}>Make a backup</button>
        </div>
      )}

      <main>
        {tab === 'week' && <WeekView anchor={anchor} />}
        {tab === 'month' && (
          <MonthView
            year={y}
            month={m}
            consultant={consultant}
            onOpenDay={(d) => {
              setAnchor(d);
              setTab('week');
            }}
          />
        )}
        {tab === 'year' && (
          <YearView
            year={y}
            onOpen={(mm) => {
              setAnchor(iso(y, mm, 1));
              setTab('month');
            }}
          />
        )}
        {tab === 'settings' && <SettingsView consultant={consultant} lastBackup={lastBackup} />}
      </main>
    </div>
  );
}
