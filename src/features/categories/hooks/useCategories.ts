import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth";
import { categoryService } from "../services/category.service";
import { categoryKeys } from "../category.keys";

export function useCategories() {
  const { user } = useAuth();

  return useQuery({
    queryKey: categoryKeys.list(user?.id ?? ""),
    enabled: !!user?.id,
    queryFn: async () => {
      const result = await categoryService.listCategories(user!.id);

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}