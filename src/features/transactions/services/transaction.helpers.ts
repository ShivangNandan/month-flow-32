import type { Transaction } from "../types/transaction.types";

export function isIncomeTransaction(transaction: Transaction) {
  return transaction.type === "income";
}

export function isExpenseTransaction(transaction: Transaction) {
  return transaction.type === "expense";
}

export function monthKey(date: string) {
  return new Date(date).toLocaleString("en-US", {
    month: "long",
  });
}

export function startOfMonth(year: number, month: number) {
  return new Date(year, month, 1)
    .toISOString()
    .slice(0, 10);
}

export function endOfMonth(year: number, month: number) {
  return new Date(year, month + 1, 0)
    .toISOString()
    .slice(0, 10);
}

export function calculateSavings(
  income: number,
  expenses: number,
) {
  return income - expenses;
}

export function calculateSavingsPercent(
  income: number,
  expenses: number,
) {
  if (!income) return 0;

  return ((income - expenses) / income) * 100;
}