import { CATEGORIES } from "@/lib/expense-store";

import type { Transaction, TransactionCategoryKey } from "../../types/transaction.types";
import type { LedgerCategoryOption, TransactionDraft } from "./transaction-ledger.types";

export const INCOME_KEY: TransactionCategoryKey = "__income";
export const CURRENT_YEAR = new Date().getFullYear();

export const categoryOptions: LedgerCategoryOption[] = [
  { key: INCOME_KEY, label: "Income" },
  ...CATEGORIES.map((category) => ({ key: category.key, label: category.label })),
];

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function tagsToText(tags: string[] = []) {
  return tags.join(", ");
}

export function textToTags(value: string) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function transactionCategoryKey(transaction: Transaction): TransactionCategoryKey {
  if (transaction.type === "income") return INCOME_KEY;

  return (
    CATEGORIES.find((category) => category.label === transaction.categoryName)?.key ??
    CATEGORIES[0].key
  );
}

export function toDraft(transaction: Transaction): TransactionDraft {
  return {
    id: transaction.id,
    date: transaction.date,
    amount: transaction.amount,
    categoryKey: transactionCategoryKey(transaction),
    paymentMethodName: transaction.paymentMethodName ?? "Unspecified",
    merchant: transaction.merchant ?? "",
    notes: transaction.notes ?? "",
    receiptUrl: transaction.receiptUrl ?? "",
    tags: transaction.tags,
  };
}

export function emptyDraft(): TransactionDraft {
  return {
    date: today(),
    amount: 0,
    categoryKey: CATEGORIES[0].key,
    paymentMethodName: "Unspecified",
    merchant: "",
    notes: "",
    receiptUrl: "",
    tags: [],
  };
}

export function searchableText(transaction: Transaction) {
  return [
    transaction.date,
    transaction.amount,
    transaction.categoryName,
    transaction.paymentMethodName,
    transaction.merchant,
    transaction.notes,
    transaction.receiptUrl,
    transaction.tags.join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function isSameDraft(a: TransactionDraft, b: TransactionDraft) {
  return JSON.stringify({ ...a, amount: Number(a.amount) || 0 }) === JSON.stringify(b);
}
