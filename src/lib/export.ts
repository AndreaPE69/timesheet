import type { CompanyReport } from './report';
import { periodLabel, reportFileName } from './report';
import { formatDay } from './dates';
// Static imports: the export code is part of the main bundle, so it is always
// there (and cached for offline use) even right after an app update.
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

const hex = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

export async function exportPdf(r: CompanyReport) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 15;
  const color = hex(r.company.color);

  doc.setFillColor(...color);
  doc.rect(0, 0, W, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(20, 20, 20);
  doc.text('Monthly Timesheet', M, 20);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  const info: [string, string][] = [
    ['Company', r.company.legal],
    ['Consultant', r.consultant],
    ['Period', periodLabel(r)],
  ];
  let y = 30;
  for (const [k, v] of info) {
    doc.setTextColor(110, 110, 110);
    doc.text(k, M, y);
    doc.setTextColor(20, 20, 20);
    doc.text(v, M + 28, y);
    y += 6;
  }

  // Summary boxes
  const boxes: [string, string][] = [
    ['Total hours', fmt(r.totalHours)],
    ['Days worked', String(r.daysWorked)],
    ['Vacation days', String(r.vacationDays)],
  ];
  const bw = (W - 2 * M - 8) / 3;
  y += 2;
  boxes.forEach(([k, v], i) => {
    const x = M + i * (bw + 4);
    doc.setDrawColor(220, 220, 220);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, y, bw, 16, 2, 2, 'FD');
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    doc.text(k, x + 4, y + 6);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(20, 20, 20);
    doc.text(v, x + 4, y + 13);
    doc.setFont('helvetica', 'normal');
  });
  y += 24;

  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    head: [['Date', 'Time', 'Hours', 'Activity', 'Note']],
    body: r.rows.length
      ? r.rows.map((x) => [x.firstOfDay || x.vacation ? formatDay(x.date) : '', x.time, x.hours ? fmt(x.hours) : '', x.activity, x.note])
      : [['No entries this month', '', '', '', '']],
    foot: [['Total', '', { content: fmt(r.totalHours), styles: { halign: 'right' } }, '', '']],
    showFoot: 'lastPage',
    styles: { fontSize: 9, cellPadding: 2, valign: 'top', lineColor: [225, 225, 225], lineWidth: 0.1 },
    headStyles: { fillColor: color, textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [241, 245, 249], textColor: 20, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 24 },
      2: { cellWidth: 13, halign: 'right' },
      3: { cellWidth: 40 },
      4: { cellWidth: 'auto' },
    },
    didParseCell: (d) => {
      if (d.section === 'body' && r.rows[d.row.index]?.vacation) d.cell.styles.fillColor = [254, 226, 226];
    },
  });

  // Signatures
  let sy = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY ?? y) + 18;
  const H = doc.internal.pageSize.getHeight();
  if (sy + 30 > H - 15) {
    doc.addPage();
    sy = 30;
  }
  const sw = (W - 2 * M - 20) / 2;
  const sig: [string, string][] = [
    ['Consultant', r.consultant],
  ];
  sig.forEach(([label, name], i) => {
    const x = M + i * (sw + 20);
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    doc.text(label, x, sy);
    doc.setDrawColor(150, 150, 150);
    doc.line(x, sy + 16, x + sw, sy + 16);
    doc.setTextColor(20, 20, 20);
    doc.text(name, x, sy + 21);
    doc.setTextColor(110, 110, 110);
    doc.text('Date: ____________', x, sy + 27);
  });

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`${r.company.legal} - ${periodLabel(r)} - page ${p} of ${pages}`, M, H - 8);
  }
  downloadBlob(doc.output('blob'), reportFileName(r, 'pdf'));
}

export async function exportXlsx(r: CompanyReport) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(`${r.company.name} ${r.year}-${String(r.month).padStart(2, '0')}`);
  ws.columns = [{ width: 18 }, { width: 14 }, { width: 8 }, { width: 26 }, { width: 60 }];
  ws.addRow(['Monthly Timesheet']).font = { bold: true, size: 14 };
  ws.addRow(['Company', r.company.legal]);
  ws.addRow(['Consultant', r.consultant]);
  ws.addRow(['Period', periodLabel(r)]);
  ws.addRow([]);
  const head = ws.addRow(['Date', 'Time', 'Hours', 'Activity', 'Note']);
  const argb = 'FF' + r.company.color.slice(1).toUpperCase();
  head.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
  });
  const first = ws.rowCount + 1;
  for (const x of r.rows) {
    const [y, m, d] = x.date.split('-').map(Number);
    const row = ws.addRow([new Date(Date.UTC(y, m - 1, d)), x.time, x.hours || null, x.activity, x.note]);
    row.getCell(1).numFmt = 'ddd dd mmm yyyy';
    row.getCell(3).numFmt = '0';
    row.getCell(5).alignment = { wrapText: true, vertical: 'top' };
    if (x.vacation)
      row.eachCell({ includeEmpty: true }, (c) => {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      });
  }
  const last = ws.rowCount;
  const tot = ws.addRow(['Total', '', r.rows.length ? { formula: `SUM(C${first}:C${last})`, result: r.totalHours } : 0]);
  tot.font = { bold: true };
  ws.addRow(['Days worked', '', r.daysWorked]);
  ws.addRow(['Vacation days', '', r.vacationDays]);
  const buf = await wb.xlsx.writeBuffer();
  downloadBlob(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    reportFileName(r, 'xlsx'),
  );
}

function fmt(n: number) {
  return String(n);
}
