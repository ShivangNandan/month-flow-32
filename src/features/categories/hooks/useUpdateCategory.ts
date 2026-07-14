import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth";
import { toast } from "sonner";

import { categoryService } from "../services/category.service";
import { invalidateCategoryQueries } from "@/lib/query-invalidation";

import type { UpdateCategoryInput } from "../types/category.types";

export function useUpdateCategory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: Omit<UpdateCategoryInput, "userId">,
    ) => {
      if (!user) {
        throw new Error("Please sign in.");
      }

      const result =
        await categoryService.updateCategory({
          ...input,
          userId: user.id,
        });

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result.data;
    },

    onSuccess: async () => {
      await invalidateCategoryQueries(queryClient);

      toast.success("Category updated.");
    },
  });
}