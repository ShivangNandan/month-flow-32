import { useMemo, useState } from "react";

import type { Transaction } from "../types/transaction.types";

/**
 * Manages multi-row selection for the transaction ledger.
 * Allowed callers: transaction React components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useTransactionSelection(
  transactions: Transaction[],
  visibleTransactions: Transaction[],
) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const selectedTransactions = useMemo(
    () => transactions.filter((transaction) => selectedIds.has(transaction.id)),
    [selectedIds, transactions],
  );

  const allVisibleSelected =
    visibleTransactions.length > 0 &&
    visibleTransactions.every((transaction) => selectedIds.has(transaction.id));

  function toggleSelected(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelectedIds((current) => {
      if (allVisibleSelected) return new Set();
      return new Set(visibleTransactions.map((transaction) => transaction.id));
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  return {
    allVisibleSelected,
    clearSelection,
    selectedIds,
    selectedTransactions,
    toggleAllVisible,
    toggleSelected,
  };
}
