import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth";
import { toBackendError } from "@/services/backend-error";

import { budgetService } from "../services/budget.service";
import type {
  BudgetFilters,
  CreateBudgetInput,
  DeleteBudgetInput,
  UpdateBudgetInput,
} from "../types/budget.types";

export const budgetKeys = {
  all: ["budgets"] as const,

  lists: () => [...budgetKeys.all, "list"] as const,

  list: (userId: string, filters?: BudgetFilters) =>
    [...budgetKeys.lists(), userId, filters] as const,
};

export function useBudgets(filters?: BudgetFilters) {
  const { user } = useAuth();

  return useQuery({
    queryKey: budgetKeys.list(user?.id ?? "", filters),

    enabled: !!user,

    queryFn: async () => {
      if (!user) return [];

      const result = await budgetService.listBudgets(
        user.id,
        filters,
      );

      if (!result.ok) {
        throw toBackendError(result.error);
      }

      return result.data;
    },
  });
}

export function useCreateBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateBudgetInput) => {
      const result = await budgetService.createBudget(input);

      if (!result.ok) {
        throw toBackendError(result.error);
      }

      return result.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: budgetKeys.all,
      });
    },
  });
}

export function useUpdateBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateBudgetInput) => {
      const result = await budgetService.updateBudget(input);

      if (!result.ok) {
        throw toBackendError(result.error);
      }

      return result.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: budgetKeys.all,
      });
    },
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: DeleteBudgetInput) => {
      const result = await budgetService.deleteBudget(input);

      if (!result.ok) {
        throw toBackendError(result.error);
      }
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: budgetKeys.all,
      });
    },
  });
}