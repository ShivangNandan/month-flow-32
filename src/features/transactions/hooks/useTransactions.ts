import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth";

import { transactionService } from "../services/transaction.service";
import type {
    CreateTransactionInput,
    DeleteTransactionInput,
    Transaction,
    TransactionEditorInput,
    TransactionFilters,
    UpdateTransactionInput,
} from "../types/transaction.types";

export const transactionKeys = {
  all: ["transactions"] as const,
  list: (userId: string, filters: TransactionFilters = {}) =>
    [
      ...transactionKeys.all,
      userId,
      filters.dateFrom ?? null,
      filters.dateTo ?? null,
      filters.includeDeleted ?? false,
    ] as const,
};

/**
 * Fetches authenticated user's transactions through the transaction service.
 * Allowed callers: React UI/bridge components and future route loaders.
 * Do not call from repositories, services, or non-React modules.
 */
export function useTransactions(filters: TransactionFilters = {}) {
  const { user, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: transactionKeys.list(user?.id ?? "anonymous", filters),
    enabled: isAuthenticated && Boolean(user?.id),
    queryFn: async () => {
      const result = await transactionService.listTransactions(user!.id, filters);
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
  });
}

/**
 * Creates a transaction with optimistic cache updates.
 * Allowed callers: React UI/bridge components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useCreateTransaction() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<CreateTransactionInput, "userId">) => {
      if (!user) throw new Error("You must be signed in to create transactions.");
      const result = await transactionService.createTransaction({ ...input, userId: user.id });
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    onSuccess: (transaction) => {
      queryClient.setQueriesData<Transaction[]>({ queryKey: transactionKeys.all }, (current) =>
        current ? [...current, transaction] : current,
      );
    },
  });
}

/**
 * Updates a transaction with optimistic cache replacement.
 * Allowed callers: React UI/bridge components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useUpdateTransaction() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<UpdateTransactionInput, "userId">) => {
      if (!user) throw new Error("You must be signed in to update transactions.");
      const result = await transactionService.updateTransaction({ ...input, userId: user.id });
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    onSuccess: (transaction) => {
      queryClient.setQueriesData<Transaction[]>(
        { queryKey: transactionKeys.all },
        (current) =>
          current?.map((item) => (item.id === transaction.id ? transaction : item)) ?? current,
      );
    },
  });
}

/**
 * Creates or updates a transaction from spreadsheet-friendly editor fields.
 * Allowed callers: React transaction UI components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useSaveEditorTransaction() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<TransactionEditorInput, "userId">) => {
      if (!user) throw new Error("You must be signed in to save transactions.");
      const result = await transactionService.saveEditorTransaction({ ...input, userId: user.id });
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    onSuccess: (transaction) => {
      queryClient.setQueriesData<Transaction[]>({ queryKey: transactionKeys.all }, (current) => {
        if (!current) return current;
        const exists = current.some((item) => item.id === transaction.id);
        return exists
          ? current.map((item) => (item.id === transaction.id ? transaction : item))
          : [...current, transaction];
      });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}

/**
 * Soft-deletes a transaction with optimistic cache removal.
 * Allowed callers: React UI/bridge components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useDeleteTransaction() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<DeleteTransactionInput, "userId">) => {
      if (!user) throw new Error("You must be signed in to delete transactions.");
      const result = await transactionService.deleteTransaction({ ...input, userId: user.id });
      if (!result.ok) throw new Error(result.error.message);
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: transactionKeys.all });
      const previous = queryClient.getQueriesData<Transaction[]>({ queryKey: transactionKeys.all });

      queryClient.setQueriesData<Transaction[]>(
        { queryKey: transactionKeys.all },
        (current) => current?.filter((transaction) => transaction.id !== input.id) ?? current,
      );

      return { previous };
    },
    onError: (_error, _input, context) => {
      for (const [queryKey, data] of context?.previous ?? []) {
        queryClient.setQueryData(queryKey, data);
      }
    },
  });
}
