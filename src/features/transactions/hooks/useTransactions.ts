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

import { invalidateTransactionQueries } from "@/lib/query-invalidation";

export const transactionKeys = {
  all: ["transactions"] as const,

  lists: () =>
    [...transactionKeys.all, "list"] as const,

  list: (
    userId: string,
    filters: TransactionFilters = {},
  ) =>
    [
      ...transactionKeys.lists(),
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
 * Creates a new transaction.
 * Allowed callers: React UI components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useCreateTransaction() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: Omit<CreateTransactionInput, "userId">,
    ) => {
      if (!user) {
        throw new Error(
          "You must be signed in to create transactions.",
        );
      }

      const result =
        await transactionService.createTransaction({
          ...input,
          userId: user.id,
        });

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result.data;
    },

    onSuccess: async () => {
      await invalidateTransactionQueries(queryClient);
    },
  });
}

/**
 * Updates an existing transaction.
 * Allowed callers: React UI components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useUpdateTransaction() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: Omit<UpdateTransactionInput, "userId">,
    ) => {
      if (!user) {
        throw new Error(
          "You must be signed in to update transactions.",
        );
      }

      const result =
        await transactionService.updateTransaction({
          ...input,
          userId: user.id,
        });

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result.data;
    },

    onSuccess: async () => {
      await invalidateTransactionQueries(queryClient);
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
    mutationFn: async (
      input: Omit<TransactionEditorInput, "userId">,
    ) => {
      if (!user) {
        throw new Error("You must be signed in.");
      }

      const createPayload = {
        userId: user.id,
        categoryId: input.categoryId,
        paymentMethodId: null,
        amount: Number(input.amount),
        date: input.date,
        merchant: input.merchant ?? "",
        notes: input.notes ?? "",
        description: "",
        source: "manual" as const,
        type:
          input.categoryId === "__income"
            ? "income"
            : "expense",
      };

      const updatePayload = {
        id: input.id!,
        userId: user.id,
        categoryId: input.categoryId,
        paymentMethodId: null,
        amount: Number(input.amount),
        date: input.date,
        merchant: input.merchant ?? "",
        notes: input.notes ?? "",
        description: "",
        type:
          input.categoryId === "__income"
            ? "income"
            : "expense",
      };

      const result = input.id
        ? await transactionService.updateTransaction(updatePayload)
        : await transactionService.createTransaction(createPayload);

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result.data;
    },

    onSuccess: async () => {
      await invalidateTransactionQueries(queryClient);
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
      onSuccess: async () => {
        await invalidateTransactionQueries(queryClient);
      },
    });
  }

