import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth";

import { categoryService } from "../services/category.service";
import { categoryKeys } from "../category.keys";

export function useCreateCategory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      name: string;
      type: "expense" | "income";
    }) => {
      const result = await categoryService.createCategory({
        userId: user!.id,
        ...input,
      });

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: categoryKeys.all,
      });
    },
  });
}