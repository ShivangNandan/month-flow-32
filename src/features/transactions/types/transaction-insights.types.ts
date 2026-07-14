export type RankedInsight = {
  label: string;
  value: number;
  count: number;
  share: number;
};

export type MonthlyInsight = {
  month: string;
  income: number;
  expenses: number;
  savings: number;
  cashFlow: number;
};

export type TrendInsight = {
  value: number;
  percent: number;
  direction: "up" | "down" | "flat";
};

export type LargestTransactionInsight = {
  id: string;
  date: string;
  amount: number;
  category: string;
  merchant: string;
};

export type UnusualExpenseInsight = LargestTransactionInsight & {
  multipleOfAverage: number;
};

export type SpendingPeriodInsight = {
  label: string;
  value: number;
};

export type CategoryGrowthInsight = {
  label: string;
  current: number;
  previous: number;
  change: number;
  percent: number;
};

export type TransactionInsights = {
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  savingsRate: number;
  averageDailySpending: number;
  averageMonthlySpending: number;
  averageTransactionValue: number;
  transactionCount: number;
  expenseTransactionCount: number;
  highestExpense: LargestTransactionInsight | null;
  highestSpendingCategory: RankedInsight | null;
  topCategories: RankedInsight[];
  topMerchants: RankedInsight[];
  paymentMethods: RankedInsight[];
  largestTransactions: LargestTransactionInsight[];
  monthly: MonthlyInsight[];
  incomeTrend: TrendInsight;
  expenseTrend: TrendInsight;
  savingsTrend: TrendInsight;
  spendingTrend: TrendInsight;
  categoryGrowth: CategoryGrowthInsight[];
  highestSpendingDay: SpendingPeriodInsight | null;
  highestSpendingWeek: SpendingPeriodInsight | null;
  mostFrequentCategory: RankedInsight | null;
  mostFrequentMerchant: RankedInsight | null;
  unusualExpenses: UnusualExpenseInsight[];
  spendingStreakDays: number;
  highestSavingsMonths: MonthlyInsight[];
};
