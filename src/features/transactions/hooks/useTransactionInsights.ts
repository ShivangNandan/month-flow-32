import { useMemo } from "react";

import { useCategories } from "@/features/categories";
import { MONTHS } from "@/lib/constants/calendar";

import { monthlySummaryService } from "../services/monthly-summary.service";

import { transactionInsightsService } from "../services/transaction-insights.service";

import { useTransactions } from "./useTransactions";


export function useTransactionInsights() {
  const { data: transactions = [] } = useTransactions();

  const { data: categories = [] } = useCategories();

  const monthlySummary = useMemo(() => {
    const rows = monthlySummaryService.derive(transactions);

    type MonthlySummary = {
      month: string;
      income: number;
      categories: Record<string, number>;
      totalExpenses: number;
      savings: number;
      savingsPercent: number;
      notes: string;
    };

    const summary: Record<string, MonthlySummary> = {};

    MONTHS.forEach((month) => {
      summary[month] = {
        month,
        income: 0,
        categories: {},
        totalExpenses: 0,
        savings: 0,
        savingsPercent: 0,
        notes: "",
      };

      categories.forEach((category) => {
        summary[month].categories[category.id] = 0;
      });
    });

    rows.forEach((row) => {
      const month = row.month.split(" ")[0];

      if (!summary[month]) return;

      summary[month].income = row.income;
      summary[month].notes = row.notes;
      summary[month].savings = row.savings;
      summary[month].savingsPercent = row.savingsPercent;

      Object.entries(row.categories).forEach(([id, amount]) => {
        summary[month].categories[id] = Number(amount);
      });

      summary[month].totalExpenses = Object.values(summary[month].categories).reduce(
        (sum, value) => sum + Number(value),
        0,
      );
    });

    return summary;
  }, [transactions, categories]);

  const insights = useMemo(() => {
    return transactionInsightsService.derive(transactions);
  }, [transactions]);

 return {
  monthlySummary,
  insights,
} as const;
}