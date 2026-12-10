# Timesheet

An offline-first web app (PWA) to record daily working hours for **Kranji Solutions** and **MySep**,
with activity type and description per company, and monthly PDF and Excel reports for each company.
It runs entirely in the browser. There is no login and no server: data stays in the browser on this PC.

## Using the app

1. Open the month. Type the hours for Kranji and MySep in the row of the day (decimals like `3.5` or `3,5`).
2. Click the day to choose activities (Sales & BD, Quotations & proposals, Technical support, Travel, Admin, Vacation) and write a short description for each company.
3. Saturdays are light blue. Sundays, Italian public holidays and vacation days are light red.
4. At month end use **Export** → Kranji or MySep → **PDF** or **Excel**. The PDF has signature lines.
5. **Year** shows the monthly totals and the split between the two companies.
6. **Settings → Save backup** once a month. Keep the file in OneDrive. **Restore from backup** brings everything back.

> Data lives only in the browser where you typed it. If you clear the browser's site data it is gone, so keep backups.

## Install on the PC

Open the app address in Chrome, then menu ⋮ → **Cast, save and share → Install page as app**.
It gets its own window and desktop icon, and works offline.

## Update the app after code changes

Every push to `main` rebuilds and republishes the site (GitHub Actions, about 2 minutes).

## For developers

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # unit tests (Vitest)
npm run build     # production build into dist/
npm run preview   # http://localhost:4173/timesheet/
```

Stack: Vite + React + TypeScript, vite-plugin-pwa, Dexie (IndexedDB), jsPDF + autotable, ExcelJS.
