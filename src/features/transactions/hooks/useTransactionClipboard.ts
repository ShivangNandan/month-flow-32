import type { ClipboardEvent } from "react";
import { toast } from "sonner";

import type {
  LedgerCategoryOption,
  TransactionDraft,
} from "../components/ledger/transaction-ledger.types";

import {
  INCOME_CATEGORY_ID,
  textToTags,
  today,
} from "../components/ledger/transaction-ledger.utils";

type SaveDraft = (draft: TransactionDraft) => Promise<unknown>;

type UseTransactionClipboardOptions = {
  categoryOptions: LedgerCategoryOption[];
};

/**
 * Parses clipboard rows into transaction drafts for spreadsheet-style paste entry.
 * Allowed callers: transaction React components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useTransactionClipboard(
  saveDraft: SaveDraft,
  { categoryOptions }: UseTransactionClipboardOptions,
) {
  async function pasteTransactions(value: string) {
    const rows = value
      .split(/\r?\n/)
      .map((row) => row.trim())
      .filter(Boolean)
      .map((row) => row.split(/\t|,/).map((cell) => cell.trim()));

    try {
      for (const row of rows) {
        const [
          date,
          amount,
          category,
          paymentMethodName,
          merchant,
          notes,
          tags,
          receiptUrl,
        ] = row;

        const matchedCategory =
          categoryOptions.find(
            (option) =>
              option.label.toLowerCase() === category?.toLowerCase(),
          ) ??
          categoryOptions.find(
            (option) =>
              option.key.toLowerCase() === category?.toLowerCase(),
          );

        await saveDraft({
          date: date || today(),

          amount: Number(amount) || 0,

          categoryId: matchedCategory?.key ?? INCOME_CATEGORY_ID,

          paymentMethodName: paymentMethodName || "Unspecified",

          merchant: merchant || "",

          notes: notes || "",

          tags: textToTags(tags || ""),

          receiptUrl: receiptUrl || "",
        });
      }

      toast.success(
        `Added ${rows.length} transaction${rows.length === 1 ? "" : "s"}.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Pasted transactions could not be saved.",
      );
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLTableElement>) {
    const text = event.clipboardData.getData("text/plain");

    if (!text.includes("\t") && !text.includes("\n")) return;

    event.preventDefault();

    void pasteTransactions(text);
  }

  return {
    handlePaste,
    pasteTransactions,
  };
}