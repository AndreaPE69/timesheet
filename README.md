# Timesheet

An offline-first web app (PWA) to record daily working hours for **Kranji Solutions** and **MySep**,
with activity type and description per company, and monthly PDF and Excel reports for each company.
It runs entirely in the browser. There is no login and no server: data stays in the browser on this PC.

## Using the app

1. **Week** shows 7 days x 24 hours. Working hours 09:00-18:00 are highlighted.
2. Click an hour, or drag over several hours (also across days). On the right choose **Kranji** or **MySep**, the activity (Sales & BD, Quotations & proposals, Technical support, Travel, Admin) and a short note, then **Save** (or Enter).
3. **Delete** clears the selected hours. **Esc** cancels the selection.
4. Tick **Vacation** under a day to mark it as vacation. Saturdays are light blue. Sundays, Italian public holidays and vacation days are light red.
5. **Month** shows totals per company and per day. Export **PDF** or **Excel** for Kranji or MySep. The report lists each time block with activity and note, and has a signature line for the consultant.
6. **Year** shows the monthly totals and the split between the two companies.
7. **Settings → Save backup** once a month. Keep the file in OneDrive. **Restore from backup** brings everything back.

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
