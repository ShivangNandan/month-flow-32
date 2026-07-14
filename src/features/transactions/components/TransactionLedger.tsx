import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";

import {
  useDeleteTransaction,
  useSaveEditorTransaction,
  useTransactionClipboard,
  useTransactionFilters,
  useTransactionSelection,
  useTransactions,
  useUndoStack,
} from "../hooks";
import type { Transaction } from "../types/transaction.types";
import { TransactionLedgerTable } from "./ledger/TransactionLedgerTable";
import { TransactionLedgerToolbar } from "./ledger/TransactionLedgerToolbar";
import type { TransactionDraft } from "./ledger/transaction-ledger.types";
import { CURRENT_YEAR, emptyDraft, toDraft } from "./ledger/transaction-ledger.utils";

import { useCategories } from "@/features/categories";

/**
 * Row-level transaction manager for the monthly spreadsheet page.
 * Allowed callers: route/page components.
 * Do not call from repositories, services, auth context, or non-React modules.
 */
export function TransactionLedger() {
  const [newDraft, setNewDraft] = useState<TransactionDraft>(() => emptyDraft());
  const { data: transactions = [], isLoading } = useTransactions({
    dateFrom: `${CURRENT_YEAR}-01-01`,
    dateTo: `${CURRENT_YEAR}-12-31`,
  });
  const { data: categories = [] } = useCategories();
  const saveTransaction = useSaveEditorTransaction();
  const deleteTransaction = useDeleteTransaction();
  const { query, setQuery, visibleTransactions } = useTransactionFilters(transactions);
  const {
    allVisibleSelected,
    clearSelection,
    selectedIds,
    selectedTransactions,
    toggleAllVisible,
    toggleSelected,
  } = useTransactionSelection(transactions, visibleTransactions);
  const { canUndo, latestUndoLabel, pushUndo, runUndo } = useUndoStack();

  const categoryOptions = useMemo(
    () => [
      {
        key: "__income" as const,
        label: "Income",
      },
      ...categories
        .filter((category) => category.type === "expense")
        .map((category) => ({
          key: category.id,
          label: category.name,
        })),
    ],
    [categories],
  );

  const { handlePaste } = useTransactionClipboard((draft) => saveTransaction.mutateAsync(draft), {
    categoryOptions,
  });
  async function saveDraft(draft: TransactionDraft, previous?: TransactionDraft) {
    if (!draft.date || !draft.categoryId || Number(draft.amount) <= 0) {
      toast.error("Enter a date, category, and amount greater than zero.");
      return false;
    }

    try {
      const saved = await saveTransaction.mutateAsync(draft);
      pushUndo({
        label: draft.id ? "Undo edit" : "Undo add",
        run: async () => {
          if (draft.id && previous) {
            await saveTransaction.mutateAsync(previous);
          } else {
            await deleteTransaction.mutateAsync({ id: saved.id });
          }
        },
      });
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Transaction could not be saved.");
      return false;
    }
  }

  async function addTransaction() {
    const created = await saveDraft(newDraft);
    if (created) {
      setNewDraft(emptyDraft());
    }
  }

  async function deleteRows(rows: Transaction[]) {
    try {
      for (const transaction of rows) {
        await deleteTransaction.mutateAsync({ id: transaction.id });
      }

      pushUndo({
        label: rows.length > 1 ? "Undo delete rows" : "Undo delete",
        run: async () => {
          for (const transaction of rows) {
            await saveTransaction.mutateAsync(toDraft(transaction));
          }
        },
      });
      clearSelection();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Transaction could not be deleted.");
    }
  }

  async function duplicateTransaction(transaction: Transaction) {
    const draft = toDraft(transaction);
    try {
      const saved = await saveTransaction.mutateAsync({
        ...draft,
        id: undefined,
        merchant: draft.merchant ? `${draft.merchant} copy` : draft.merchant,
      });

      pushUndo({
        label: "Undo duplicate",
        run: async () => {
          await deleteTransaction.mutateAsync({ id: saved.id });
        },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Transaction could not be duplicated.");
    }
  }

  return (
    <Card className="card-elevated mt-6">
      <TransactionLedgerToolbar
        canUndo={canUndo}
        query={query}
        selectedCount={selectedTransactions.length}
        undoLabel={latestUndoLabel}
        onDeleteSelected={() => void deleteRows(selectedTransactions)}
        onQueryChange={setQuery}
        onUndo={() => void runUndo()}
      />
      <TransactionLedgerTable
        allVisibleSelected={allVisibleSelected}
        isLoading={isLoading}
        newDraft={newDraft}
        selectedIds={selectedIds}
        transactions={visibleTransactions}
        onAdd={addTransaction}
        onDelete={(transaction) => deleteRows([transaction])}
        onDuplicate={duplicateTransaction}
        onPaste={handlePaste}
        onSave={saveDraft}
        onSelect={toggleSelected}
        onToggleAll={toggleAllVisible}
        onUpdateNewDraft={setNewDraft}
        categoryOptions={categoryOptions}
      />
    </Card>
  );
}
