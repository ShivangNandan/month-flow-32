import type { ClipboardEvent } from "react";
import { toast } from "sonner";

import type { TransactionDraft } from "../components/ledger/transaction-ledger.types";
import { categoryOptions, textToTags, today } from "../components/ledger/transaction-ledger.utils";
import { CATEGORIES } from "@/lib/expense-store";

type SaveDraft = (draft: TransactionDraft) => Promise<unknown>;

/**
 * Parses clipboard rows into transaction drafts for spreadsheet-style paste entry.
 * Allowed callers: transaction React components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useTransactionClipboard(saveDraft: SaveDraft) {
  async function pasteTransactions(value: string) {
    const rows = value
      .split(/\r?\n/)
      .map((row) => row.trim())
      .filter(Boolean)
      .map((row) => row.split(/\t|,/).map((cell) => cell.trim()));

    try {
      for (const row of rows) {
        const [date, amount, category, paymentMethodName, merchant, notes, tags, receiptUrl] = row;
        const categoryKey =
          categoryOptions.find(
            (option) =>
              option.key.toLowerCase() === category?.toLowerCase() ||
              option.label.toLowerCase() === category?.toLowerCase(),
          )?.key ?? CATEGORIES[0].key;

        await saveDraft({
          date: date || today(),
          amount: Number(amount) || 0,
          categoryKey,
          paymentMethodName: paymentMethodName || "Unspecified",
          merchant: merchant || "",
          notes: notes || "",
          tags: textToTags(tags || ""),
          receiptUrl: receiptUrl || "",
        });
      }

      toast.success(`Added ${rows.length} transaction${rows.length === 1 ? "" : "s"}.`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Pasted transactions could not be saved.",
      );
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLTableElement>) {
    const text = event.clipboardData.getData("text/plain");
    if (!text.includes("\t") && !text.includes("\n")) return;
    event.preventDefault();
    void pasteTransactions(text);
  }

  return { handlePaste, pasteTransactions };
}
