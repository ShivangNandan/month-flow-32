import { MONTHS } from "@/lib/constants/calendar";

import type { Transaction } from "../types/transaction.types";
import type {
  CategoryGrowthInsight,
  LargestTransactionInsight,
  MonthlyInsight,
  RankedInsight,
  SpendingPeriodInsight,
  TransactionInsights,
  TrendInsight,
  UnusualExpenseInsight,
} from "../types/transaction-insights.types";

type Aggregate = {
  value: number;
  count: number;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function emptyMonthly(): MonthlyInsight[] {
  return MONTHS.map((month) => ({
    month,
    income: 0,
    expenses: 0,
    savings: 0,
    cashFlow: 0,
  }));
}

function monthIndex(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return -1;
  return parsed.getMonth();
}

function addAggregate(map: Map<string, Aggregate>, label: string, amount: number) {
  const current = map.get(label) ?? { value: 0, count: 0 };
  current.value += amount;
  current.count += 1;
  map.set(label, current);
}

function ranked(map: Map<string, Aggregate>, total: number, limit?: number): RankedInsight[] {
  const rows = [...map.entries()]
    .map(([label, aggregate]) => ({
      label,
      value: aggregate.value,
      count: aggregate.count,
      share: total ? (aggregate.value / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);

  return typeof limit === "number" ? rows.slice(0, limit) : rows;
}

function trend(current: number, previous: number): TrendInsight {
  const value = current - previous;
  const percent = previous ? (value / previous) * 100 : current ? 100 : 0;
  return {
    value,
    percent,
    direction: value > 0 ? "up" : value < 0 ? "down" : "flat",
  };
}

function toLargestTransaction(transaction: Transaction): LargestTransactionInsight {
  return {
    id: transaction.id,
    date: transaction.date,
    amount: transaction.amount,
    category: transaction.categoryName ?? "Uncategorized",
    merchant: transaction.merchant || transaction.description || "Unspecified",
  };
}

function weekStartLabel(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  const day = parsed.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  parsed.setDate(parsed.getDate() + mondayOffset);
  return parsed.toISOString().slice(0, 10);
}

function highestPeriod(map: Map<string, Aggregate>): SpendingPeriodInsight | null {
  const top = [...map.entries()].sort((a, b) => b[1].value - a[1].value)[0];
  if (!top) return null;
  return { label: top[0], value: top[1].value };
}

function spendingStreakDays(expenseDates: Set<string>) {
  const dates = [...expenseDates].sort();
  let best = 0;
  let current = 0;
  let previousTime = 0;

  for (const date of dates) {
    const time = new Date(`${date}T00:00:00`).getTime();
    if (!previousTime || time - previousTime === MS_PER_DAY) current += 1;
    else current = 1;
    best = Math.max(best, current);
    previousTime = time;
  }

  return best;
}

function elapsedDaysInYear(year: number) {
  const now = new Date();
  if (now.getFullYear() !== year) return 365;
  const start = new Date(year, 0, 1);
  return Math.max(1, Math.floor((now.getTime() - start.getTime()) / MS_PER_DAY) + 1);
}

function currentMonthPair(monthly: MonthlyInsight[]) {
  const nowIndex = new Date().getMonth();
  const currentIndex = Math.min(Math.max(nowIndex, 0), monthly.length - 1);
  const previousIndex = Math.max(0, currentIndex - 1);
  return {
    current: monthly[currentIndex],
    previous: monthly[previousIndex],
    currentIndex,
    previousIndex,
  };
}

/**
 * Pure transaction analytics domain service.
 * Allowed callers: transaction insight hooks and other transaction services.
 * Do not call from UI components, repositories, auth context, or routes directly.
 */
export const transactionInsightsService = {
  derive(transactions: Transaction[], year = new Date().getFullYear()): TransactionInsights {
    const activeTransactions = transactions.filter((transaction) => !transaction.deletedAt);
    const expenseTransactions = activeTransactions.filter(
      (transaction) => transaction.type === "expense",
    );
    const monthly = emptyMonthly();
    const categoryTotals = new Map<string, Aggregate>();
    const merchantTotals = new Map<string, Aggregate>();
    const paymentMethodTotals = new Map<string, Aggregate>();
    const dayTotals = new Map<string, Aggregate>();
    const weekTotals = new Map<string, Aggregate>();
    const expenseDates = new Set<string>();
    let totalIncome = 0;
    let totalExpenses = 0;

    for (const transaction of activeTransactions) {
      const index = monthIndex(transaction.date);
      if (index < 0) continue;

      if (transaction.type === "income") {
        totalIncome += transaction.amount;
        monthly[index].income += transaction.amount;
        continue;
      }

      totalExpenses += transaction.amount;
      monthly[index].expenses += transaction.amount;
      expenseDates.add(transaction.date);
      addAggregate(categoryTotals, transaction.categoryName ?? "Uncategorized", transaction.amount);
      addAggregate(
        merchantTotals,
        transaction.merchant || transaction.description || "Unspecified",
        transaction.amount,
      );
      addAggregate(
        paymentMethodTotals,
        transaction.paymentMethodName ?? "Unspecified",
        transaction.amount,
      );
      addAggregate(dayTotals, transaction.date, transaction.amount);
      addAggregate(weekTotals, weekStartLabel(transaction.date), transaction.amount);
    }

    for (const month of monthly) {
      month.savings = month.income - month.expenses;
      month.cashFlow = month.savings;
    }

    const { current, previous, currentIndex, previousIndex } = currentMonthPair(monthly);
    const averageExpense = expenseTransactions.length
      ? totalExpenses / expenseTransactions.length
      : 0;
    const variance = expenseTransactions.length
      ? expenseTransactions.reduce(
          (sum, transaction) => sum + Math.pow(transaction.amount - averageExpense, 2),
          0,
        ) / expenseTransactions.length
      : 0;
    const standardDeviation = Math.sqrt(variance);
    const unusualThreshold = averageExpense + standardDeviation * 2;
    const categoryRankings = ranked(categoryTotals, totalExpenses);
    const merchantRankings = ranked(merchantTotals, totalExpenses);
    const paymentMethods = ranked(paymentMethodTotals, totalExpenses);
    const largestTransactions = [...expenseTransactions]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map(toLargestTransaction);
   const categoryGrowth = [...new Set(
  expenseTransactions.map(
    (transaction) => transaction.categoryName ?? "Uncategorized",
  ),
)]
  .map<CategoryGrowthInsight>((categoryName) => {
    const currentAmount = expenseTransactions
      .filter(
        (transaction) =>
          (transaction.categoryName ?? "Uncategorized") === categoryName &&
          monthIndex(transaction.date) === currentIndex,
      )
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    const previousAmount = expenseTransactions
      .filter(
        (transaction) =>
          (transaction.categoryName ?? "Uncategorized") === categoryName &&
          monthIndex(transaction.date) === previousIndex,
      )
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    const change = currentAmount - previousAmount;

    return {
      label: categoryName,
      current: currentAmount,
      previous: previousAmount,
      change,
      percent:
        previousAmount > 0
          ? (change / previousAmount) * 100
          : currentAmount > 0
            ? 100
            : 0,
    };
  })
  .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
  .slice(0, 5);
    const unusualExpenses: UnusualExpenseInsight[] = expenseTransactions
      .filter((transaction) => unusualThreshold > 0 && transaction.amount > unusualThreshold)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3)
      .map((transaction) => ({
        ...toLargestTransaction(transaction),
        multipleOfAverage: averageExpense ? transaction.amount / averageExpense : 0,
      }));

    return {
      totalIncome,
      totalExpenses,
      netSavings: totalIncome - totalExpenses,
      savingsRate: totalIncome ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0,
      averageDailySpending: totalExpenses / elapsedDaysInYear(year),
      averageMonthlySpending: totalExpenses / 12,
      averageTransactionValue: averageExpense,
      transactionCount: activeTransactions.length,
      expenseTransactionCount: expenseTransactions.length,
      highestExpense: largestTransactions[0] ?? null,
      highestSpendingCategory: categoryRankings[0] ?? null,
      topCategories: categoryRankings.slice(0, 5),
      topMerchants: merchantRankings.slice(0, 5),
      paymentMethods,
      largestTransactions,
      monthly,
      incomeTrend: trend(current.income, previous.income),
      expenseTrend: trend(current.expenses, previous.expenses),
      savingsTrend: trend(current.savings, previous.savings),
      spendingTrend: trend(current.expenses, previous.expenses),
      categoryGrowth,
      highestSpendingDay: highestPeriod(dayTotals),
      highestSpendingWeek: highestPeriod(weekTotals),
      mostFrequentCategory: [...categoryRankings].sort((a, b) => b.count - a.count)[0] ?? null,
      mostFrequentMerchant: [...merchantRankings].sort((a, b) => b.count - a.count)[0] ?? null,
      unusualExpenses,
      spendingStreakDays: spendingStreakDays(expenseDates),
      highestSavingsMonths: [...monthly].sort((a, b) => b.savings - a.savings).slice(0, 3),
    };
  },
};
