import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { CATEGORIES, MONTHS, type YearData } from "./expense-store";
import { rowSavings, rowSavingsPct, rowTotal, yearTotals } from "./expense-utils";

export function exportExcel(y: YearData) {
  const headers = ["Month", "Income", ...CATEGORIES.map((c) => c.label), "Total Expenses", "Savings", "Savings %"];
  const rows = MONTHS.map((m) => {
    const r = y[m];
    return [m, r.income, ...CATEGORIES.map((c) => r[c.key]), rowTotal(r), rowSavings(r), Number(rowSavingsPct(r).toFixed(2))];
  });
  const t = yearTotals(y);
  const totalRow = ["Total", t.income, ...CATEGORIES.map((c) => t.byCategory[c.key]), t.expenses, t.savings, Number(t.pct.toFixed(2))];
  const avgRow = ["Average", Math.round(t.income / 12), ...CATEGORIES.map((c) => Math.round(t.byCategory[c.key] / 12)), Math.round(t.expenses / 12), Math.round(t.savings / 12), Number((t.pct).toFixed(2))];

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows, totalRow, avgRow]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Expenses");
  XLSX.writeFile(wb, "expense-tracker.xlsx");
}

export function exportPDF(y: YearData) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  doc.setFontSize(18);
  doc.text("Monthly Expense Tracker", 40, 40);
  const t = yearTotals(y);
  doc.setFontSize(11);
  doc.text(
    `Income: Rs ${Math.round(t.income).toLocaleString("en-IN")}   |   Expenses: Rs ${Math.round(t.expenses).toLocaleString("en-IN")}   |   Savings: Rs ${Math.round(t.savings).toLocaleString("en-IN")} (${t.pct.toFixed(1)}%)`,
    40, 62,
  );

  const head = [["Month", "Income", ...CATEGORIES.map((c) => c.label.split(" / ")[0]), "Expenses", "Savings", "%"]];
  const body = MONTHS.map((m) => {
    const r = y[m];
    return [m, r.income, ...CATEGORIES.map((c) => r[c.key]), rowTotal(r), rowSavings(r), rowSavingsPct(r).toFixed(1)];
  });
  body.push(["Total", t.income, ...CATEGORIES.map((c) => t.byCategory[c.key]), t.expenses, t.savings, t.pct.toFixed(1)]);

  autoTable(doc, {
    head, body, startY: 80,
    styles: { fontSize: 7, cellPadding: 3 },
    headStyles: { fillColor: [59, 130, 246], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 249, 255] },
  });
  doc.save("expense-tracker.pdf");
}

export function printReport() {
  window.print();
}
