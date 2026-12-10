import { useEffect, useRef, useState } from 'react';
import { makeBackup, restoreBackup, setSetting } from './lib/db';
import { downloadBlob } from './lib/export';
import { todayIso } from './lib/dates';

export default function SettingsView({ consultant, lastBackup }: { consultant: string; lastBackup: number }) {
  const [name, setName] = useState(consultant);
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => setName(consultant), [consultant]);

  const backup = async () => {
    const b = await makeBackup();
    downloadBlob(new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' }), `Timesheet backup ${todayIso()}.json`);
    await setSetting('lastBackup', Date.now());
    setMsg(`Backup saved with ${b.days.length} days.`);
  };

  const restore = async (f: File) => {
    try {
      const b = JSON.parse(await f.text());
      if (!confirm(`Replace all data in this browser with the backup from ${b.exportedAt?.slice(0, 10) ?? 'unknown date'} (${b.days?.length ?? 0} days)?`)) return;
      await restoreBackup(b);
      setMsg('Backup restored.');
    } catch (e) {
      setMsg(`Could not restore: ${(e as Error).message}`);
    }
  };

  return (
    <section className="settings">
      <div className="panel">
        <h2>Consultant</h2>
        <p>Name printed on the PDF and Excel reports.</p>
        <input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && setSetting('consultant', name.trim())} />
      </div>
      <div className="panel">
        <h2>Backup</h2>
        <p>
          Your data is stored only in this browser on this PC. Save a backup now and then (for example once a month, with the reports) and keep it in OneDrive.
        </p>
        <p className="muted">Last backup: {lastBackup ? new Date(lastBackup).toLocaleString('en-GB') : 'never'}</p>
        <div className="btns">
          <button className="primary" onClick={backup}>Save backup</button>
          <button onClick={() => file.current?.click()}>Restore from backup…</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
        </div>
        {msg && <p className="ok">{msg}</p>}
      </div>
      <div className="panel">
        <h2>About</h2>
        <p className="muted">Works offline. Italian public holidays are marked automatically. Activities: Sales &amp; BD, Quotations &amp; proposals, Technical support, Travel, Admin. Vacation is set per day in the week view.</p>
      </div>
    </section>
  );
}
