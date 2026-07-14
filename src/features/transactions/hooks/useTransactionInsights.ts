import { useMemo } from "react";

import { transactionInsightsService } from "../services/transaction-insights.service";
import { transactionService } from "../services/transaction.service";
import { useTransactions } from "./useTransactions";

/**
 * Provides memoized financial insights derived from transaction data.
 * Allowed callers: dashboard, analytics, and transaction UI components.
 * Do not call from repositories, services, auth context, or non-React modules.
 */
export function useTransactionInsights() {
  const year = transactionService.currentYear;
  const query = useTransactions({
    dateFrom: `${year}-01-01`,
    dateTo: `${year}-12-31`,
  });

  const insights = useMemo(
    () => transactionInsightsService.derive(query.data ?? [], year),
    [query.data, year],
  );

  return { ...query, insights, year };
}
