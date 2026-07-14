export type CategoryType = "expense" | "income";

export type Category = {
  id: string;
  userId: string;
  name: string;
  type: CategoryType;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type CreateCategoryInput = {
  userId: string;
  name: string;
  type: CategoryType;
};

export type UpdateCategoryInput = {
  id: string;
  userId: string;
  name?: string;
  type?: CategoryType;
  sortOrder?: number;
};

export type DeleteCategoryInput = {
  id: string;
  userId: string;
};