import type {
  Category,
  CreateCategoryInput,
  DeleteCategoryInput,
  UpdateCategoryInput,
} from "../types/category.types";
import { categoryRepository } from "../repository/category.repository";

/**
 * Category business service.
 *
 * Allowed callers:
 * - React Query hooks
 *
 * Never call this directly from UI components.
 */
export const categoryService = {
  async listCategories(userId: string) {
    return categoryRepository.listCategories(userId);
  },

  async createCategory(input: CreateCategoryInput) {
    const name = input.name.trim();

    if (!name) {
      throw new Error("Category name is required.");
    }

    const exists = await categoryRepository.categoryExists(input.userId, name, input.type);

    if (!exists.ok) {
      throw new Error(exists.error.message);
    }

    if (exists.data) {
      throw new Error("Category already exists.");
    }

    return categoryRepository.createCategory({
      ...input,
      name,
    });
  },

  async updateCategory(input: UpdateCategoryInput) {
    if (input.name !== undefined) {
      const name = input.name.trim();

      if (!name) {
        throw new Error("Category name cannot be empty.");
      }

      input = {
        ...input,
        name,
      };
    }

    return categoryRepository.updateCategory(input);
  },

  async deleteCategory(input: DeleteCategoryInput) {
    return categoryRepository.deleteCategory(input);
  },
};
