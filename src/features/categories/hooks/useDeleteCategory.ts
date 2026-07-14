import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth";
import { invalidateCategoryQueries } from "@/lib/query-invalidation";

import { categoryService } from "../services/category.service";

export function useDeleteCategory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!user) {
        throw new Error("Please sign in.");
      }

      const result = await categoryService.deleteCategory({
        id,
        userId: user.id,
      });

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result.data;
    },

    onSuccess: async () => {
      await invalidateCategoryQueries(queryClient);
    },
  });
}