import type { Transaction } from "../types/transaction.types";

export type MonthlyCategory = {
  categoryId: string;
  categoryName: string;
  amount: number;
};

export type MonthlySummaryRow = {
  month: string;
  income: number;
  expense: number;
  savings: number;
  categories: Record<string, number>;
  savingsPercent: number;
  notes: string;
};

import { eachMonthOfInterval, format, startOfMonth } from "date-fns";

export const monthlySummaryService = {
  derive(transactions: Transaction[]): MonthlySummaryRow[] {
    const monthlySummaryMap = new Map<string, MonthlySummaryRow>();

    // Initialize monthly summary for the relevant period
    if (transactions.length > 0) {
      const minDate = new Date(Math.min(...transactions.map((t) => new Date(t.date).getTime())));
      const maxDate = new Date(Math.max(...transactions.map((t) => new Date(t.date).getTime())));

      const months = eachMonthOfInterval({
        start: startOfMonth(minDate),
        end: startOfMonth(maxDate),
      });

      months.forEach((date) => {
        const monthKey = format(date, "MMMM yyyy");
        monthlySummaryMap.set(monthKey, {
          month: monthKey,
          income: 0,
          expense: 0,
          categories: {},
          savings: 0,
          savingsPercent: 0,
          notes: "",
        });
      });
    }

    transactions.forEach((transaction) => {
      if (transaction.deletedAt) return;

      const monthKey = format(new Date(transaction.date), "MMMM yyyy");
      let summaryRow = monthlySummaryMap.get(monthKey);

      if (!summaryRow) {
        // This case should ideally not happen if initialization is correct, but as a fallback
        summaryRow = {
          month: monthKey,
          income: 0,
          expense: 0,
          categories: {},
          savings: 0,
          savingsPercent: 0,
          notes: "",
        };
        monthlySummaryMap.set(monthKey, summaryRow);
      }

      if (transaction.type === "income") {
        summaryRow.income += transaction.amount;
      } else {
        summaryRow.expense += transaction.amount;
        summaryRow.categories[transaction.categoryId] =
          (summaryRow.categories[transaction.categoryId] || 0) + transaction.amount;
      }

      if (transaction.notes) {
        summaryRow.notes = transaction.notes;
      }
    });

    monthlySummaryMap.forEach((row) => {
      row.savings = row.income - row.expense;
      row.savingsPercent = row.income === 0 ? 0 : (row.savings / row.income) * 100;
    });

    // Sort the summary rows by month (chronologically)
    const sortedSummary = Array.from(monthlySummaryMap.values()).sort((a, b) => {
      const dateA = new Date(a.month);
      const dateB = new Date(b.month);
      return dateA.getTime() - dateB.getTime();
    });

    return sortedSummary;
  },
};
