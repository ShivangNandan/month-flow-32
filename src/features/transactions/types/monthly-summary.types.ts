export type MonthlySummaryRow = {
  month: string;

  income: number;

  categories: Record<string, number>;

  totalExpenses: number;

  savings: number;

  savingsPercent: number;

  notes: string;
};

export type MonthlySummary = Record<string, MonthlySummaryRow>;