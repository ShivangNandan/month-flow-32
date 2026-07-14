import type { ServiceResult } from "@/services/service-result";

import { budgetRepository } from "../repository/budget.repository";
import type {
  Budget,
  BudgetComparison,
  BudgetFilters,
  BudgetProgress,
  CreateBudgetInput,
  DeleteBudgetInput,
  UpdateBudgetInput,
} from "../types/budget.types";

export const budgetService = {
  listBudgets(
    userId: string,
    filters?: BudgetFilters,
  ): Promise<ServiceResult<Budget[]>> {
    return budgetRepository.listBudgets(userId, filters);
  },

  createBudget(
    input: CreateBudgetInput,
  ): Promise<ServiceResult<Budget>> {
    if (input.amount <= 0) {
      return Promise.resolve({
        ok: false,
        error: {
          code: "validation_error",
          message: "Budget amount must be greater than zero.",
        },
      });
    }

    return budgetRepository.createBudget(input);
  },

  updateBudget(
    input: UpdateBudgetInput,
  ): Promise<ServiceResult<Budget>> {
    if (input.amount !== undefined && input.amount <= 0) {
      return Promise.resolve({
        ok: false,
        error: {
          code: "validation_error",
          message: "Budget amount must be greater than zero.",
        },
      });
    }

    return budgetRepository.updateBudget(input);
  },

  deleteBudget(
    input: DeleteBudgetInput,
  ): Promise<ServiceResult<void>> {
    return budgetRepository.deleteBudget(input);
  },

  getBudgetByMonth(
    userId: string,
    year: number,
    month: number,
  ): Promise<ServiceResult<Budget[]>> {
    return budgetRepository.getBudgetByMonth(
      userId,
      year,
      month,
    );
  },

  getCategoryBudgets(
    userId: string,
    year: number,
    month: number,
  ): Promise<ServiceResult<Budget[]>> {
    return budgetRepository.getCategoryBudgets(
      userId,
      year,
      month,
    );
  },

  calculateProgress(
    budgetAmount: number,
    spentAmount: number,
  ): BudgetProgress {
    const remaining = budgetAmount - spentAmount;

    const percentageUsed =
      budgetAmount > 0
        ? (spentAmount / budgetAmount) * 100
        : 0;

    return {
      budget: budgetAmount,
      spent: spentAmount,
      remaining,
      percentageUsed,
      overBudget: spentAmount > budgetAmount,
    };
  },

  compareBudget(
    budget: Budget,
    actualSpent: number,
  ): BudgetComparison {
    const remaining = budget.amount - actualSpent;

    const percentageUsed =
      budget.amount > 0
        ? (actualSpent / budget.amount) * 100
        : 0;

    return {
      categoryId: budget.categoryId,
      categoryName: budget.categoryName,

      budget: budget.amount,
      actual: actualSpent,

      remaining,

      percentageUsed,

      overBudget: actualSpent > budget.amount,
    };
  },
};