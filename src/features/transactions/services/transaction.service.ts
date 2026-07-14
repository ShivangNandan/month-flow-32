import {
  CATEGORIES,
  MONTHS,
  emptyYear,
  type CategoryKey,
  type Month,
  type YearData,
} from "@/lib/expense-store";
import { toBackendError } from "@/services/backend-error";

import { transactionRepository } from "../repository/transaction.repository";
import type {
  CreateTransactionInput,
  DeleteTransactionInput,
  ReplaceSpreadsheetYearInput,
  SetMonthlySummaryCellInput,
  Transaction,
  TransactionEditorInput,
  TransactionFilters,
  TransactionServiceResult,
  UpdateTransactionInput,
} from "../types/transaction.types";

const INCOME_CATEGORY_KEY = "__income";
const INCOME_CATEGORY_LABEL = "Income";
const CURRENT_YEAR = new Date().getFullYear();

function toFriendlyError(error: unknown): TransactionServiceResult<never> {
  const backendError = toBackendError(error);
  return { ok: false, error: { message: backendError.message } };
}

function monthDate(year: number, monthIndex: number) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-01`;
}

function monthEndDate(year: number, monthIndex: number) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
}

function readMonth(date: string): Month | null {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return MONTHS[parsed.getMonth()] ?? null;
}

function getCellCategory(field: string) {
  if (field === "income") {
    return { key: INCOME_CATEGORY_KEY, label: INCOME_CATEGORY_LABEL, type: "income" as const };
  }

  const category = CATEGORIES.find((item) => item.key === field);
  if (!category) return null;

  return { key: category.key, label: category.label, type: "expense" as const };
}

function getEditorCategory(categoryKey: TransactionEditorInput["categoryKey"]) {
  if (categoryKey === INCOME_CATEGORY_KEY) {
    return { key: INCOME_CATEGORY_KEY, label: INCOME_CATEGORY_LABEL, type: "income" as const };
  }

  const category = CATEGORIES.find((item) => item.key === categoryKey);
  if (!category) return null;

  return { key: category.key, label: category.label, type: "expense" as const };
}

function normalizeTags(tags: string[] = []) {
  return tags.map((tag) => tag.trim()).filter(Boolean);
}

/**
 * Transaction service for business logic and compatibility transformations.
 * Allowed callers: transaction hooks and the expense-store bridge.
 * Do not call from UI components directly or from repositories.
 */
export const transactionService = {
  currentYear: CURRENT_YEAR,

  async listTransactions(
    userId: string,
    filters: TransactionFilters = {},
  ): Promise<TransactionServiceResult<Transaction[]>> {
    const result = await transactionRepository.listTransactions(userId, filters);
    if (!result.ok) return toFriendlyError(result.error);
    return { ok: true, data: result.data };
  },

  async createTransaction(
    input: CreateTransactionInput,
  ): Promise<TransactionServiceResult<Transaction>> {
    const result = await transactionRepository.createTransaction(input);
    if (!result.ok) return toFriendlyError(result.error);
    return { ok: true, data: result.data };
  },

  async updateTransaction(
    input: UpdateTransactionInput,
  ): Promise<TransactionServiceResult<Transaction>> {
    const result = await transactionRepository.updateTransaction(input);
    if (!result.ok) return toFriendlyError(result.error);
    return { ok: true, data: result.data };
  },

  async deleteTransaction(input: DeleteTransactionInput): Promise<TransactionServiceResult<void>> {
    const result = await transactionRepository.deleteTransaction(input);
    if (!result.ok) return toFriendlyError(result.error);
    return { ok: true, data: undefined };
  },

  async saveEditorTransaction(
    input: TransactionEditorInput,
  ): Promise<TransactionServiceResult<Transaction>> {
    const editorCategory = getEditorCategory(input.categoryKey);
    if (!editorCategory) {
      return { ok: false, error: { message: "Choose a valid category." } };
    }

    const dependencies = await transactionRepository.ensureSpreadsheetDependencies(input.userId, [
      editorCategory,
    ]);

    if (!dependencies.ok) {
      return toFriendlyError(dependencies.error);
    }

    const categoryId = dependencies.data.categoryIdsByKey[editorCategory.key];
    if (!categoryId) {
      return { ok: false, error: { message: "Category could not be prepared." } };
    }

    let paymentMethodId = dependencies.data.paymentMethodId;
    if (input.paymentMethodName?.trim()) {
      const paymentResult = await transactionRepository.ensurePaymentMethod(
        input.userId,
        input.paymentMethodName,
      );

      if (!paymentResult.ok) return toFriendlyError(paymentResult.error);
      paymentMethodId = paymentResult.data;
    }

    const payload = {
      categoryId,
      paymentMethodId,
      date: input.date,
      type: editorCategory.type === "income" ? ("income" as const) : ("expense" as const),
      amount: Math.max(0, Number(input.amount) || 0),
      description: input.merchant?.trim() || editorCategory.label,
      merchant: input.merchant?.trim() || null,
      notes: input.notes?.trim() || null,
      receiptUrl: input.receiptUrl?.trim() || null,
      tags: normalizeTags(input.tags),
    };

    const result = input.id
      ? await transactionRepository.updateTransaction({
          id: input.id,
          userId: input.userId,
          ...payload,
        })
      : await transactionRepository.createTransaction({
          userId: input.userId,
          source: "manual",
          ...payload,
        });

    if (!result.ok) return toFriendlyError(result.error);
    return { ok: true, data: result.data };
  },

  async setMonthlySummaryCell(
    input: SetMonthlySummaryCellInput,
  ): Promise<TransactionServiceResult<void>> {
    const dateFrom = monthDate(input.year, input.monthIndex);
    const dateTo = monthEndDate(input.year, input.monthIndex);

    if (input.field === "notes") {
      const notesResult = await transactionRepository.updateMonthNotes({
        userId: input.userId,
        dateFrom,
        dateTo,
        notes: String(input.value ?? ""),
      });

      if (!notesResult.ok) return toFriendlyError(notesResult.error);
      return { ok: true, data: undefined };
    }

    const cellCategory = getCellCategory(input.field);
    if (!cellCategory) {
      return { ok: true, data: undefined };
    }

    const targetAmount = Math.max(0, Number(input.value) || 0);
    const dependencies = await transactionRepository.ensureSpreadsheetDependencies(input.userId, [
      cellCategory,
    ]);

    if (!dependencies.ok) {
      return toFriendlyError(dependencies.error);
    }

    const categoryId = dependencies.data.categoryIdsByKey[cellCategory.key];
    if (!categoryId) {
      return { ok: false, error: { message: "Category could not be prepared." } };
    }

    const type = cellCategory.type === "income" ? "income" : "expense";
    const transactionsResult = await transactionRepository.listTransactionsForSummaryCell({
      userId: input.userId,
      dateFrom,
      dateTo,
      type,
      categoryId,
    });

    if (!transactionsResult.ok) {
      return toFriendlyError(transactionsResult.error);
    }

    const currentRows = [...transactionsResult.data].sort((a, b) => {
      if (a.source === "spreadsheet" && b.source !== "spreadsheet") return -1;
      if (a.source !== "spreadsheet" && b.source === "spreadsheet") return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    const currentAmount = currentRows.reduce((sum, transaction) => sum + transaction.amount, 0);
    const delta = Number((targetAmount - currentAmount).toFixed(2));

    if (Math.abs(delta) < 0.01) {
      return { ok: true, data: undefined };
    }

    if (delta > 0) {
      const createResult = await transactionRepository.createTransaction({
        userId: input.userId,
        categoryId,
        paymentMethodId: dependencies.data.paymentMethodId,
        date: dateFrom,
        type,
        amount: delta,
        description: `Spreadsheet ${cellCategory.label}`,
        merchant: "Spreadsheet",
        notes: null,
        source: "spreadsheet",
        tags: ["spreadsheet"],
      });

      if (!createResult.ok) return toFriendlyError(createResult.error);
      return { ok: true, data: undefined };
    }

    let remainingReduction = Math.abs(delta);

    for (const transaction of currentRows) {
      if (remainingReduction <= 0.005) break;

      if (transaction.amount <= remainingReduction + 0.005) {
        const deleteResult = await transactionRepository.deleteTransaction({
          id: transaction.id,
          userId: input.userId,
        });

        if (!deleteResult.ok) return toFriendlyError(deleteResult.error);
        remainingReduction = Number((remainingReduction - transaction.amount).toFixed(2));
        continue;
      }

      const updateResult = await transactionRepository.updateTransaction({
        id: transaction.id,
        userId: input.userId,
        amount: Number((transaction.amount - remainingReduction).toFixed(2)),
      });

      if (!updateResult.ok) return toFriendlyError(updateResult.error);
      remainingReduction = 0;
    }

    return { ok: true, data: undefined };
  },

  transactionsToYearData(transactions: Transaction[]): YearData {
    const year = emptyYear();
    const categoryLabelToKey = new Map<string, CategoryKey>(
      CATEGORIES.map((category) => [category.label, category.key]),
    );

    for (const transaction of transactions) {
      const month = readMonth(transaction.date);
      if (!month || transaction.deletedAt) continue;

      if (transaction.type === "income") {
        year[month].income += transaction.amount;
        if (transaction.notes) year[month].notes = transaction.notes;
        continue;
      }

      const key = transaction.categoryName
        ? categoryLabelToKey.get(transaction.categoryName)
        : undefined;

      if (key) {
        year[month][key as CategoryKey] += transaction.amount;
      }

      if (transaction.notes) year[month].notes = transaction.notes;
    }

    return year;
  },

  async replaceSpreadsheetYear(
    input: ReplaceSpreadsheetYearInput,
  ): Promise<TransactionServiceResult<void>> {
    for (const [monthIndex, month] of MONTHS.entries()) {
      const row = input.data[month];
      const incomeResult = await this.setMonthlySummaryCell({
        userId: input.userId,
        year: input.year,
        monthIndex,
        field: "income",
        value: row.income,
      });

      if (!incomeResult.ok) return incomeResult;

      for (const category of CATEGORIES) {
        const result = await this.setMonthlySummaryCell({
          userId: input.userId,
          year: input.year,
          monthIndex,
          field: category.key,
          value: row[category.key],
        });

        if (!result.ok) return result;
      }

      if (row.notes) {
        const notesResult = await this.setMonthlySummaryCell({
          userId: input.userId,
          year: input.year,
          monthIndex,
          field: "notes",
          value: row.notes,
        });

        if (!notesResult.ok) return notesResult;
      }
    }

    return { ok: true, data: undefined };
  },
};
