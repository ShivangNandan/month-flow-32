import { CATEGORIES, MONTHS, type CategoryKey, type Month, type MonthRow, type YearData } from "./expense-store";

export const fmtINR = (n: number) =>
  "₹" + Math.round(n).toLocaleString("en-IN");

export function rowTotal(row: MonthRow): number {
  let t = 0;
  for (const c of CATEGORIES) t += Number(row[c.key]) || 0;
  return t;
}
export function rowSavings(row: MonthRow): number {
  return (Number(row.income) || 0) - rowTotal(row);
}
export function rowSavingsPct(row: MonthRow): number {
  const inc = Number(row.income) || 0;
  if (!inc) return 0;
  return (rowSavings(row) / inc) * 100;
}

export function yearTotals(y: YearData) {
  let income = 0, expenses = 0;
  const byCategory: Record<CategoryKey, number> = {} as any;
  for (const c of CATEGORIES) byCategory[c.key] = 0;
  const monthly = MONTHS.map((m) => {
    const r = y[m];
    const total = rowTotal(r);
    income += Number(r.income) || 0;
    expenses += total;
    for (const c of CATEGORIES) byCategory[c.key] += Number(r[c.key]) || 0;
    return { month: m, income: Number(r.income) || 0, expenses: total, savings: (Number(r.income) || 0) - total };
  });
  const savings = income - expenses;
  const pct = income ? (savings / income) * 100 : 0;
  return { income, expenses, savings, pct, byCategory, monthly };
}

export function categoryStats(y: YearData, key: CategoryKey) {
  const vals = MONTHS.map((m) => ({ month: m, value: Number(y[m][key]) || 0 }));
  const total = vals.reduce((s, v) => s + v.value, 0);
  const nonZero = vals.filter((v) => v.value > 0);
  const avg = total / 12;
  const highest = vals.reduce((a, b) => (b.value > a.value ? b : a), vals[0]);
  const lowest = nonZero.length
    ? nonZero.reduce((a, b) => (b.value < a.value ? b : a))
    : { month: "—" as Month, value: 0 };
  return { total, avg, highest, lowest, vals };
}

export function highestExpenseMonth(y: YearData) {
  const t = yearTotals(y).monthly;
  return t.reduce((a, b) => (b.expenses > a.expenses ? b : a), t[0]);
}
export function lowestExpenseMonth(y: YearData) {
  const t = yearTotals(y).monthly.filter((m) => m.expenses > 0);
  if (!t.length) return { month: "—", expenses: 0, income: 0, savings: 0 };
  return t.reduce((a, b) => (b.expenses < a.expenses ? b : a));
}
