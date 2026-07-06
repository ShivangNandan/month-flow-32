import { requireSupabaseClient } from "@/lib/supabase";
import { captureServiceResult, type ServiceResult } from "@/services/service-result";

import type {
    CreateTransactionInput,
    DeleteTransactionInput,
    ReplaceSpreadsheetYearInput,
    Transaction,
    TransactionFilters,
    TransactionSource,
    TransactionType,
    UpdateTransactionInput,
} from "../types/transaction.types";
import { mapTransactionRow } from "../utils/transaction.mapper";

type CategoryDependency = {
  key: string;
  label: string;
  type: "expense" | "income" | "both";
};

type SpreadsheetRow = {
  dedupeKey: string;
  date: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  paymentMethodId: string | null;
  description: string;
  merchant?: string | null;
  notes: string | null;
};

type DependencyResult = {
  categoryIdsByKey: Record<string, string>;
  paymentMethodId: string | null;
};

const SPREADSHEET_SOURCE: TransactionSource = "spreadsheet";

function toInsertRow(input: CreateTransactionInput) {
  return {
    user_id: input.userId,
    category_id: input.categoryId,
    payment_method_id: input.paymentMethodId ?? null,
    date: input.date,
    type: input.type,
    amount: input.amount,
    description: input.description ?? null,
    merchant: input.merchant ?? null,
    notes: input.notes ?? null,
    source: input.source ?? "manual",
    dedupe_key: input.dedupeKey ?? null,
    receipt_url: input.receiptUrl ?? null,
    tags: input.tags ?? [],
  };
}

function toUpdateRow(input: UpdateTransactionInput) {
  return {
    ...(input.categoryId ? { category_id: input.categoryId } : {}),
    ...(input.paymentMethodId !== undefined ? { payment_method_id: input.paymentMethodId } : {}),
    ...(input.date ? { date: input.date } : {}),
    ...(input.type ? { type: input.type } : {}),
    ...(input.amount !== undefined ? { amount: input.amount } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.merchant !== undefined ? { merchant: input.merchant } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.receiptUrl !== undefined ? { receipt_url: input.receiptUrl } : {}),
    ...(input.tags !== undefined ? { tags: input.tags } : {}),
    deleted_at: null,
  };
}

function normalizeName(value: string) {
  return value.trim().toLowerCase();
}

async function ensureUnspecifiedPaymentMethodId(userId: string) {
  const client = requireSupabaseClient();

  const readExisting = async () => {
    const { data, error } = await client
      .from("payment_methods")
      .select("id, name")
      .eq("user_id", userId)
      .is("deleted_at", null);

    if (error) throw error;
    return data ?? [];
  };

  const existingPaymentMethods = await readExisting();
  const existing = existingPaymentMethods.find(
    (paymentMethod) => normalizeName(String(paymentMethod.name)) === "unspecified",
  );

  if (existing) return String(existing.id);

  const { data, error } = await client
    .from("payment_methods")
    .insert({
      user_id: userId,
      name: "Unspecified",
      icon: "wallet",
      is_default: existingPaymentMethods.length === 0,
      sort_order: existingPaymentMethods.length,
    })
    .select("id")
    .single();

  if (error) {
    if (String(error.code) === "23505" || String(error.message).toLowerCase().includes("duplicate key")) {
      const retryExisting = await readExisting();
      const retry = retryExisting.find(
        (paymentMethod) => normalizeName(String(paymentMethod.name)) === "unspecified",
      );
      if (retry) return String(retry.id);
    }

    throw error;
  }

  return String(data.id);
}

/**
 * Transaction repository for direct Supabase database communication.
 * Allowed callers: transaction service only.
 * Do not call from UI components, hooks, routes, context, or unrelated services.
 */
export const transactionRepository = {
  listTransactions(
    userId: string,
    filters: TransactionFilters = {},
  ): Promise<ServiceResult<Transaction[]>> {
    return captureServiceResult(async () => {
      let query = requireSupabaseClient()
        .from("transactions")
        .select("*, categories(name), payment_methods(name)")
        .eq("user_id", userId)
        .order("date", { ascending: true });

      if (!filters.includeDeleted) {
        query = query.is("deleted_at", null);
      }

      if (filters.dateFrom) {
        query = query.gte("date", filters.dateFrom);
      }

      if (filters.dateTo) {
        query = query.lte("date", filters.dateTo);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []).map((row) => mapTransactionRow(row as never));
    });
  },

  listTransactionsForSummaryCell(input: {
    userId: string;
    dateFrom: string;
    dateTo: string;
    type: TransactionType;
    categoryId: string;
  }): Promise<ServiceResult<Transaction[]>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient()
        .from("transactions")
        .select("*, categories(name), payment_methods(name)")
        .eq("user_id", input.userId)
        .eq("type", input.type)
        .eq("category_id", input.categoryId)
        .is("deleted_at", null)
        .gte("date", input.dateFrom)
        .lte("date", input.dateTo)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data ?? []).map((row) => mapTransactionRow(row as never));
    });
  },

  updateMonthNotes(input: {
    userId: string;
    dateFrom: string;
    dateTo: string;
    notes: string;
  }): Promise<ServiceResult<void>> {
    return captureServiceResult(async () => {
      const { error } = await requireSupabaseClient()
        .from("transactions")
        .update({ notes: input.notes })
        .eq("user_id", input.userId)
        .is("deleted_at", null)
        .gte("date", input.dateFrom)
        .lte("date", input.dateTo);

      if (error) throw error;
    });
  },

  ensurePaymentMethod(userId: string, name: string): Promise<ServiceResult<string | null>> {
    return captureServiceResult(async () => {
      const trimmedName = name.trim();
      if (!trimmedName) return null;

      const client = requireSupabaseClient();
      const readExisting = async () => {
        const { data, error } = await client
          .from("payment_methods")
          .select("id, name")
          .eq("user_id", userId)
          .is("deleted_at", null);
        if (error) throw error;
        return data ?? [];
      };

      const existingPaymentMethods = await readExisting();
      const existing = existingPaymentMethods.find(
        (paymentMethod) => normalizeName(String(paymentMethod.name)) === normalizeName(trimmedName),
      );

      if (existing) return String(existing.id);

      const { data, error } = await client
        .from("payment_methods")
        .insert({
          user_id: userId,
          name: trimmedName,
          icon: "wallet",
          is_default: existingPaymentMethods.length === 0,
          sort_order: existingPaymentMethods.length,
        })
        .select("id")
        .single();

      if (error) {
        if (String(error.code) === "23505" || String(error.message).toLowerCase().includes("duplicate key")) {
          const retryExisting = await readExisting();
          const retry = retryExisting.find(
            (paymentMethod) => normalizeName(String(paymentMethod.name)) === normalizeName(trimmedName),
          );
          if (retry) return String(retry.id);
        }

        throw error;
      }

      return String(data.id);
    });
  },

  createTransaction(input: CreateTransactionInput): Promise<ServiceResult<Transaction>> {
    return captureServiceResult(async () => {
      const paymentMethodId =
        input.paymentMethodId ??
        (await ensureUnspecifiedPaymentMethodId(input.userId));

      const { data, error } = await requireSupabaseClient()
        .from("transactions")
        .insert(toInsertRow({ ...input, paymentMethodId }))
        .select("*, categories(name), payment_methods(name)")
        .single();

      if (error) throw error;
      return mapTransactionRow(data as never);
    });
  },

  updateTransaction(input: UpdateTransactionInput): Promise<ServiceResult<Transaction>> {
    return captureServiceResult(async () => {
      const resolvedInput = { ...input };
      if (input.paymentMethodId === null) {
        resolvedInput.paymentMethodId = await ensureUnspecifiedPaymentMethodId(input.userId);
      }

      const { data, error } = await requireSupabaseClient()
        .from("transactions")
        .update(toUpdateRow(resolvedInput))
        .eq("id", input.id)
        .eq("user_id", input.userId)
        .select("*, categories(name), payment_methods(name)")
        .single();

      if (error) throw error;
      return mapTransactionRow(data as never);
    });
  },

  deleteTransaction(input: DeleteTransactionInput): Promise<ServiceResult<void>> {
    return captureServiceResult(async () => {
      const { error } = await requireSupabaseClient()
        .from("transactions")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", input.id)
        .eq("user_id", input.userId);

      if (error) throw error;
    });
  },

  ensureSpreadsheetDependencies(
    userId: string,
    categories: CategoryDependency[],
  ): Promise<ServiceResult<DependencyResult>> {
    return captureServiceResult(async () => {
      const client = requireSupabaseClient();
      const { data: existingCategories, error: categoryReadError } = await client
        .from("categories")
        .select("id, name, type")
        .eq("user_id", userId)
        .is("deleted_at", null);

      if (categoryReadError) throw categoryReadError;

      const existingByName = new Map(
        (existingCategories ?? []).map((category) => [
          `${normalizeName(String(category.name))}:${String(category.type)}`,
          String(category.id),
        ]),
      );

      const missingCategories = Array.from(
        new Map(
          categories
            .filter((category) =>
              !existingByName.has(`${normalizeName(category.label)}:${category.type}`),
            )
            .map((category) => [
              `${normalizeName(category.label)}:${category.type}`,
              category,
            ]),
        ).values(),
      );

      if (missingCategories.length) {
        const insertRows = missingCategories.map((category, index) => ({
          user_id: userId,
          name: category.label,
          type: category.type,
          is_default: true,
          sort_order: index,
        }));

        const { data: insertedCategories, error: categoryInsertError } = await client
          .from("categories")
          .insert(insertRows)
          .select("id, name, type");

        if (categoryInsertError) {
          if (
            String(categoryInsertError.code) === "23505" ||
            String(categoryInsertError.message).toLowerCase().includes("duplicate key")
          ) {
            const { data: reloadedCategories, error: reloadError } = await client
              .from("categories")
              .select("id, name, type")
              .eq("user_id", userId)
              .is("deleted_at", null);

            if (reloadError) throw reloadError;

            for (const category of reloadedCategories ?? []) {
              existingByName.set(
                `${normalizeName(String(category.name))}:${String(category.type)}`,
                String(category.id),
              );
            }
          } else {
            throw categoryInsertError;
          }
        } else {
          for (const category of insertedCategories ?? []) {
            existingByName.set(
              `${normalizeName(String(category.name))}:${String(category.type)}`,
              String(category.id),
            );
          }
        }
      }

      const categoryIdsByKey = categories.reduce<Record<string, string>>((acc, category) => {
        acc[category.key] =
          existingByName.get(`${normalizeName(category.label)}:${category.type}`) ?? "";
        return acc;
      }, {});

      return {
        categoryIdsByKey,
        paymentMethodId: null,
      };
    });
  },

  replaceSpreadsheetYear(
    input: ReplaceSpreadsheetYearInput,
    rows: SpreadsheetRow[],
  ): Promise<ServiceResult<void>> {
    return captureServiceResult(async () => {
      const client = requireSupabaseClient();
      const yearStart = `${input.year}-01-01`;
      const yearEnd = `${input.year}-12-31`;
      const desiredByKey = new Map(rows.map((row) => [row.dedupeKey, row]));

      const { data: existingRows, error: readError } = await client
        .from("transactions")
        .select("id, dedupe_key")
        .eq("user_id", input.userId)
        .eq("source", SPREADSHEET_SOURCE)
        .gte("date", yearStart)
        .lte("date", yearEnd);

      if (readError) throw readError;

      const existingByKey = new Map(
        (existingRows ?? [])
          .filter((row) => row.dedupe_key)
          .map((row) => [String(row.dedupe_key), String(row.id)]),
      );

      const inserts = rows
        .filter((row) => !existingByKey.has(row.dedupeKey))
        .map((row) => ({
          user_id: input.userId,
          category_id: row.categoryId,
          payment_method_id: row.paymentMethodId,
          date: row.date,
          type: row.type,
          amount: row.amount,
          description: row.description,
          merchant: row.merchant ?? null,
          notes: row.notes,
          source: SPREADSHEET_SOURCE,
          dedupe_key: row.dedupeKey,
          deleted_at: null,
        }));

      if (inserts.length) {
        const { error: insertError } = await client.from("transactions").insert(inserts);
        if (insertError) throw insertError;
      }

      for (const row of rows) {
        const id = existingByKey.get(row.dedupeKey);
        if (!id) continue;

        const { error: updateError } = await client
          .from("transactions")
          .update({
            category_id: row.categoryId,
            payment_method_id: row.paymentMethodId,
            date: row.date,
            type: row.type,
            amount: row.amount,
            description: row.description,
            merchant: row.merchant ?? null,
            notes: row.notes,
            deleted_at: null,
          })
          .eq("id", id)
          .eq("user_id", input.userId);

        if (updateError) throw updateError;
      }

      const staleIds = (existingRows ?? [])
        .filter((row) => row.dedupe_key && !desiredByKey.has(String(row.dedupe_key)))
        .map((row) => String(row.id));

      if (staleIds.length) {
        const { error: staleError } = await client
          .from("transactions")
          .update({ deleted_at: new Date().toISOString() })
          .eq("user_id", input.userId)
          .in("id", staleIds);

        if (staleError) throw staleError;
      }
    });
  },
};
