import type { TransactionEditorInput } from "../../types/transaction.types";

export type TransactionDraft = Omit<TransactionEditorInput, "userId">;

export type LedgerCategoryOption = {
  key: string;
  label: string;
};

export type UndoAction = {
  label: string;
  run: () => Promise<void>;
};