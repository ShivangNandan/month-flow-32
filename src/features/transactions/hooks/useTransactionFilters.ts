import { useMemo, useState } from "react";

import type { Transaction } from "../types/transaction.types";
import { searchableText } from "../components/ledger/transaction-ledger.utils";

/**
 * Handles client-side transaction ledger search and stable date sorting.
 * Allowed callers: transaction React components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useTransactionFilters(transactions: Transaction[]) {
  const [query, setQuery] = useState("");

  const visibleTransactions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
    if (!normalizedQuery) return sorted;
    return sorted.filter((transaction) => searchableText(transaction).includes(normalizedQuery));
  }, [query, transactions]);

  return { query, setQuery, visibleTransactions };
}
