import { transactionRepository } from "../repository/transaction.repository";

import type {
  CreateTransactionInput,
  DeleteTransactionInput,
  Transaction,
  TransactionFilters,
  UpdateTransactionInput,
} from "../types/transaction.types";

export const transactionService = {
  async listTransactions(
    userId: string,
    filters?: TransactionFilters,
  ) {
    return transactionRepository.listTransactions(userId, filters);
  },

  async createTransaction(
    input: CreateTransactionInput,
  ) {
    return transactionRepository.createTransaction(input);
  },

  async updateTransaction(
    input: UpdateTransactionInput,
  ) {
    return transactionRepository.updateTransaction(input);
  },

  async deleteTransaction(
    input: DeleteTransactionInput,
  ) {
    return transactionRepository.deleteTransaction(input);
  },

  async updateMonthNotes(input: {
    userId: string;
    dateFrom: string;
    dateTo: string;
    notes: string;
  }) {
    return transactionRepository.updateMonthNotes(input);
  },

  async listTransactionsForSummaryCell(input: {
    userId: string;
    dateFrom: string;
    dateTo: string;
    type: "income" | "expense";
    categoryId: string;
  }) {
    return transactionRepository.listTransactionsForSummaryCell(input);
  },

  async replaceSummaryCell(input: {
    userId: string;
    dateFrom: string;
    dateTo: string;
    type: "income" | "expense";
    categoryId: string;
    amount: number;
  }) {
    const existing =
      await transactionRepository.listTransactionsForSummaryCell(input);

    if (!existing.ok) return existing;

    const rows = existing.data;

    if (rows.length === 0) {
      return transactionRepository.createTransaction({
        userId: input.userId,
        categoryId: input.categoryId,
        paymentMethodId: null,
        amount: input.amount,
        date: input.dateFrom,
        type: input.type,
        description: "",
        notes: "",
        merchant: "",
        source: "manual",
      });
    }

    const first = rows[0];

    const update =
      await transactionRepository.updateTransaction({
        id: first.id,
        userId: input.userId,
        amount: input.amount,
      });

    if (!update.ok) return update;

    await Promise.all(
      rows.slice(1).map((row) =>
        transactionRepository.deleteTransaction({
          id: row.id,
          userId: input.userId,
        }),
      ),
    );

    return update;
  },
};