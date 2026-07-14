import type { QueryClient } from "@tanstack/react-query";

import { categoryKeys } from "@/features/categories/category.keys";
import { transactionKeys } from "@/features/transactions";

export async function invalidateCategoryQueries(
  queryClient: QueryClient,
) {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: categoryKeys.all,
    }),

    // Analytics depends on category names/order
    queryClient.invalidateQueries({
      queryKey: ["transaction-insights"],
    }),
      queryClient.invalidateQueries({
      queryKey: ["dashboard"],
    }),

    queryClient.invalidateQueries({
      queryKey: ["monthly-summary"],
    }),
  ]);
}

export async function invalidateTransactionQueries(
  queryClient: QueryClient,
) {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: transactionKeys.all,
    }),

    queryClient.invalidateQueries({
      queryKey: ["transaction-insights"],
    }),

    queryClient.invalidateQueries({
      queryKey: ["monthly-summary"],
    }),

    queryClient.invalidateQueries({
      queryKey: ["dashboard"],
    }),
  ]);
}