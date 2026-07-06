import type { Transaction, TransactionSource, TransactionType } from "../types/transaction.types";

type TransactionRow = {
  id: string;
  user_id: string;
  category_id: string;
  payment_method_id: string | null;
  payment_methods?: { name?: string | null } | null;
  date: string;
  type: TransactionType;
  amount: number | string;
  description: string | null;
  merchant: string | null;
  notes: string | null;
  source: TransactionSource;
  dedupe_key: string | null;
  receipt_url: string | null;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  categories?: { name?: string | null } | null;
};

export function mapTransactionRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    categoryName: row.categories?.name ?? null,
    paymentMethodId: row.payment_method_id,
    paymentMethodName: row.payment_methods?.name ?? null,
    date: row.date,
    type: row.type,
    amount: Number(row.amount) || 0,
    description: row.description,
    merchant: row.merchant,
    notes: row.notes,
    source: row.source,
    dedupeKey: row.dedupe_key,
    receiptUrl: row.receipt_url,
    tags: row.tags ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}
