import type { TransactionCategoryKey, TransactionEditorInput } from "../../types/transaction.types";

export type TransactionDraft = Omit<TransactionEditorInput, "userId">;

export type LedgerCategoryOption = {
  key: TransactionCategoryKey;
  label: string;
};

export type UndoAction = {
  label: string;
  run: () => Promise<void>;
};
