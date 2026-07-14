import { requireSupabaseClient } from "@/lib/supabase";
import {
  captureServiceResult,
  type ServiceResult,
} from "@/services/service-result";

import type {
  Budget,
  BudgetFilters,
  CreateBudgetInput,
  UpdateBudgetInput,
  DeleteBudgetInput,
} from "../types/budget.types";

function mapBudgetRow(row: any): Budget {
  return {
    id: row.id,

    userId: row.user_id,

    categoryId: row.category_id,

    categoryName: row.categories?.name ?? null,

    scope: row.scope,

    period: row.period,

    year: row.year,

    month: row.month,

    amount: Number(row.amount),

    createdAt: row.created_at,

    updatedAt: row.updated_at,
  };
}

function toInsertRow(input: CreateBudgetInput) {
  return {
    user_id: input.userId,

    category_id: input.categoryId ?? null,

    scope: input.scope,

    period: input.period,

    year: input.year,

    month: input.month ?? null,

    amount: input.amount,
  };
}

function toUpdateRow(input: UpdateBudgetInput) {
  return {
    ...(input.categoryId !== undefined
      ? { category_id: input.categoryId }
      : {}),

    ...(input.scope !== undefined
      ? { scope: input.scope }
      : {}),

    ...(input.period !== undefined
      ? { period: input.period }
      : {}),

    ...(input.year !== undefined
      ? { year: input.year }
      : {}),

    ...(input.month !== undefined
      ? { month: input.month }
      : {}),

    ...(input.amount !== undefined
      ? { amount: input.amount }
      : {}),
  };
}

/**
 * Budget repository for direct Supabase communication.
 *
 * Allowed callers:
 *   budget.service.ts
 *
 * Do NOT call from:
 *   components
 *   routes
 *   hooks
 */
export const budgetRepository = {
  listBudgets(
    userId: string,
    filters: BudgetFilters = {},
  ): Promise<ServiceResult<Budget[]>> {
    return captureServiceResult(async () => {
      let query = requireSupabaseClient()
        .from("budgets")
        .select("*, categories(name)")
        .eq("user_id", userId)
        .order("year", { ascending: false })
        .order("month", { ascending: false });

      if (filters.year !== undefined) {
        query = query.eq("year", filters.year);
      }

      if (filters.month !== undefined) {
        query = query.eq("month", filters.month);
      }

      if (filters.period) {
        query = query.eq("period", filters.period);
      }

      const { data, error } = await query;

      if (error) throw error;

      return (data ?? []).map(mapBudgetRow);
    });
  },

  createBudget(
    input: CreateBudgetInput,
  ): Promise<ServiceResult<Budget>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient()
        .from("budgets")
        .insert(toInsertRow(input))
        .select("*, categories(name)")
        .single();

      if (error) throw error;

      return mapBudgetRow(data);
    });
  },
    updateBudget(
    input: UpdateBudgetInput,
  ): Promise<ServiceResult<Budget>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient()
        .from("budgets")
        .update(toUpdateRow(input))
        .eq("id", input.id)
        .eq("user_id", input.userId)
        .select("*, categories(name)")
        .single();

      if (error) throw error;

      return mapBudgetRow(data);
    });
  },

  deleteBudget(
    input: DeleteBudgetInput,
  ): Promise<ServiceResult<void>> {
    return captureServiceResult(async () => {
      const { error } = await requireSupabaseClient()
        .from("budgets")
        .delete()
        .eq("id", input.id)
        .eq("user_id", input.userId);

      if (error) throw error;
    });
  },

  getBudgetByMonth(
    userId: string,
    year: number,
    month: number,
  ): Promise<ServiceResult<Budget[]>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient()
        .from("budgets")
        .select("*, categories(name)")
        .eq("user_id", userId)
        .eq("year", year)
        .eq("month", month)
        .order("scope")
        .order("amount", { ascending: false });

      if (error) throw error;

      return (data ?? []).map(mapBudgetRow);
    });
  },

  getCategoryBudgets(
    userId: string,
    year: number,
    month: number,
  ): Promise<ServiceResult<Budget[]>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient()
        .from("budgets")
        .select("*, categories(name)")
        .eq("user_id", userId)
        .eq("scope", "category")
        .eq("year", year)
        .eq("month", month)
        .order("amount", { ascending: false });

      if (error) throw error;

      return (data ?? []).map(mapBudgetRow);
    });
  },
};