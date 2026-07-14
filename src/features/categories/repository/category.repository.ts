import { requireSupabaseClient } from "@/lib/supabase";
import { captureServiceResult, type ServiceResult } from "@/services/service-result";

import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
  DeleteCategoryInput,
} from "../types/category.types";
import { mapCategoryRow } from "../utils/category.mapper";

/**
 * Category repository for direct Supabase communication.
 * Allowed callers:
 *  - category.service.ts
 *
 * Do NOT call directly from:
 *  - Components
 *  - Hooks
 *  - Routes
 */
export const categoryRepository = {
  async listCategories(userId: string): Promise<ServiceResult<Category[]>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient()
        .from("categories")
        .select("*")
        .eq("user_id", userId)
        .is("deleted_at", null)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;

      return (data ?? []).map(mapCategoryRow);
    });
  },

//   async categoryExists(userId: string, name: string, type: "expense" | "income") {
//     return captureServiceResult(async () => {
//       const { data, error } = await requireSupabaseClient()
//         .from("categories")
//         .select("id")
//         .eq("user_id", userId)
//         .eq("name", name.trim())
//         .eq("type", type)
//         .is("deleted_at", null)
//         .maybeSingle();

//       if (error) throw error;

//       return !!data;
//     });
//   },

  async createCategory(input: CreateCategoryInput): Promise<ServiceResult<Category>> {
    return captureServiceResult(async () => {
      const client = requireSupabaseClient();

      const { data: existing } = await client
        .from("categories")
        .select("sort_order")
        .eq("user_id", input.userId)
        .is("deleted_at", null);

      const nextSortOrder = existing?.length ?? 0;

      const { data, error } = await client
        .from("categories")
        .insert({
          user_id: input.userId,
          name: input.name.trim(),
          type: input.type,
          is_default: false,
          sort_order: nextSortOrder,
        })
        .select()
        .single();

      if (error) throw error;

      return mapCategoryRow(data);
    });
  },

  async updateCategory(input: UpdateCategoryInput): Promise<ServiceResult<Category>> {
    return captureServiceResult(async () => {
      const updateData: Record<string, unknown> = {};

      if (input.name !== undefined) updateData.name = input.name.trim();

      if (input.type !== undefined) updateData.type = input.type;

      if (input.sortOrder !== undefined) updateData.sort_order = input.sortOrder;

      const { data, error } = await requireSupabaseClient()
        .from("categories")
        .update(updateData)
        .eq("id", input.id)
        .eq("user_id", input.userId)
        .select()
        .single();

      if (error) throw error;

      return mapCategoryRow(data);
    });
  },


async categoryExists(
  userId: string,
  name: string,
  type: "expense" | "income",
): Promise<ServiceResult<boolean>> {
  return captureServiceResult(async () => {
    const { data, error } = await requireSupabaseClient()
      .from("categories")
      .select("id")
      .eq("user_id", userId)
      .eq("type", type)
      .ilike("name", name.trim())
      .is("deleted_at", null)
      .maybeSingle();

    if (error) throw error;

    return !!data;
  });
},

  async deleteCategory(input: DeleteCategoryInput): Promise<ServiceResult<void>> {
    return captureServiceResult(async () => {
      const { error } = await requireSupabaseClient()
        .from("categories")
        .update({
          deleted_at: new Date().toISOString(),
        })
        .eq("id", input.id)
        .eq("user_id", input.userId);

      if (error) throw error;
    });
  },
};
