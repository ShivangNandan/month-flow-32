import type { Transaction } from "../../types/transaction.types";
import type { TransactionDraft } from "./transaction-ledger.types";

export const INCOME_CATEGORY_ID = "__income";

export const CURRENT_YEAR = new Date().getFullYear();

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

export function toDraft(transaction: Transaction): TransactionDraft {
  return {
    id: transaction.id,
    date: transaction.date,
    amount: transaction.amount,

    categoryId:
      transaction.type === "income"
        ? INCOME_CATEGORY_ID
        : transaction.categoryId,

    paymentMethodName: transaction.paymentMethodName ?? "Unspecified",

    merchant: transaction.merchant ?? "",

    notes: transaction.notes ?? "",

    receiptUrl: transaction.receiptUrl ?? "",

    tags: transaction.tags ?? [],
  };
}

export function emptyDraft(): TransactionDraft {
  return {
    date: today(),

    amount: 0,

    // Default to Income until the UI loads categories.
    categoryId: INCOME_CATEGORY_ID,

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
    transaction.categoryName ?? "",
    transaction.paymentMethodName ?? "",
    transaction.merchant ?? "",
    transaction.notes ?? "",
    transaction.receiptUrl ?? "",
    transaction.tags.join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

export function isSameDraft(a: TransactionDraft, b: TransactionDraft) {
  return (
    JSON.stringify({
      ...a,
      amount: Number(a.amount) || 0,
    }) ===
    JSON.stringify({
      ...b,
      amount: Number(b.amount) || 0,
    })
  );
}