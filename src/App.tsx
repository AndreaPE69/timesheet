import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSetting } from './lib/db';
import { monthName, parseIso, todayIso } from './lib/dates';
import MonthView from './MonthView';
import YearView from './YearView';
import SettingsView from './SettingsView';

type Tab = 'month' | 'year' | 'settings';

export default function App() {
  const t = parseIso(todayIso());
  const [tab, setTab] = useState<Tab>('month');
  const [ym, setYm] = useState({ y: t.y, m: t.m });
  const consultant = useLiveQuery(() => getSetting('consultant', 'Andrea Luongo'), [], 'Andrea Luongo');
  const lastBackup = useLiveQuery(() => getSetting<number>('lastBackup', 0), [], 0);
  const dayCount = useLiveQuery(() => db.days.count(), [], 0);

  useEffect(() => {
    document.title = tab === 'month' ? `Timesheet - ${monthName(ym.m)} ${ym.y}` : 'Timesheet';
  }, [tab, ym]);

  const shift = (delta: number) =>
    setYm(({ y, m }) => {
      const n = (y * 12 + (m - 1) + delta);
      return { y: Math.floor(n / 12), m: (n % 12) + 1 };
    });

  const backupDue = dayCount > 0 && Date.now() - (lastBackup || 0) > 30 * 86400000;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" />
          <span>Timesheet</span>
        </div>
        <nav className="tabs">
          <button className={tab === 'month' ? 'on' : ''} onClick={() => setTab('month')}>Month</button>
          <button className={tab === 'year' ? 'on' : ''} onClick={() => setTab('year')}>Year</button>
          <button className={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>Settings</button>
        </nav>
        {tab !== 'settings' && (
          <div className="period">
            <button className="icon" onClick={() => shift(tab === 'month' ? -1 : -12)} aria-label="Previous">‹</button>
            <span className="label">{tab === 'month' ? `${monthName(ym.m)} ${ym.y}` : ym.y}</span>
            <button className="icon" onClick={() => shift(tab === 'month' ? 1 : 12)} aria-label="Next">›</button>
            <button className="ghost" onClick={() => setYm({ y: t.y, m: t.m })}>Today</button>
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
        {tab === 'month' && <MonthView year={ym.y} month={ym.m} consultant={consultant} />}
        {tab === 'year' && (
          <YearView
            year={ym.y}
            onOpen={(m) => {
              setYm({ y: ym.y, m });
              setTab('month');
            }}
          />
        )}
        {tab === 'settings' && <SettingsView consultant={consultant} lastBackup={lastBackup} />}
      </main>
    </div>
  );
}
