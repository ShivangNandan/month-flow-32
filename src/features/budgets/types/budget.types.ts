export type BudgetScope = "overall" | "category";

export type BudgetPeriod = "monthly" | "yearly";

export type Budget = {
  id: string;
  userId: string;

  categoryId: string | null;
  categoryName: string | null;

  scope: BudgetScope;
  period: BudgetPeriod;

  year: number;
  month: number | null;

  amount: number;

  createdAt: string;
  updatedAt: string;
};

export type BudgetFilters = {
  year?: number;
  month?: number;
  period?: BudgetPeriod;
};

export type CreateBudgetInput = {
  userId: string;

  categoryId?: string | null;

  scope: BudgetScope;
  period: BudgetPeriod;

  year: number;
  month?: number | null;

  amount: number;
};

export type UpdateBudgetInput = Partial<
  Omit<CreateBudgetInput, "userId">
> & {
  id: string;
  userId: string;
};

export type DeleteBudgetInput = {
  id: string;
  userId: string;
};

export type BudgetProgress = {
  budget: number;
  spent: number;
  remaining: number;
  percentageUsed: number;
  overBudget: boolean;
};

export type BudgetComparison = {
  categoryId: string | null;
  categoryName: string | null;

  budget: number;
  actual: number;

  remaining: number;
  percentageUsed: number;

  overBudget: boolean;
};

export type BudgetServiceResult<T> =
  | {
      ok: true;
      data: T;
    }
  | {
      ok: false;
      error: {
        message: string;
      };
    };