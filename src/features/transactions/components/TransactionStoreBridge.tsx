import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/features/auth";
import { MONTHS, emptyYear, store } from "@/lib/expense-store";

import { transactionKeys, useTransactions } from "../hooks";
import { transactionService } from "../services/transaction.service";

/**
 * Bridges Supabase transactions into the legacy YearData store contract.
 * Allowed callers: root application composition only.
 * Do not call from pages, repositories, services, or presentational components.
 */
export function TransactionStoreBridge({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { data: transactions, isSuccess } = useTransactions({
    dateFrom: `${transactionService.currentYear}-01-01`,
    dateTo: `${transactionService.currentYear}-12-31`,
  });

  useEffect(() => {
    if (!isAuthenticated || !user) {
      store.setBackend(null);
      return;
    }

    store.setBackend({
      persistCell: async ({ month, field, value }) => {
        const monthIndex = MONTHS.indexOf(month);
        if (monthIndex < 0) return;

        const result = await transactionService.setMonthlySummaryCell({
          userId: user.id,
          year: transactionService.currentYear,
          monthIndex,
          field: String(field),
          value,
        });

        if (!result.ok) {
          toast.error(result.error.message);
          return;
        }

        await queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      },
      persistYear: async (year) => {
        const result = await transactionService.replaceSpreadsheetYear({
          userId: user.id,
          year: transactionService.currentYear,
          data: year,
        });

        if (!result.ok) {
          toast.error(result.error.message);
          return;
        }

        await queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      },
    });

    return () => store.setBackend(null);
  }, [isAuthenticated, queryClient, user]);

  useEffect(() => {
    if (!isSuccess || !transactions) return;

    if (transactions.length === 0) {
      store.syncFromBackend(emptyYear());
      return;
    }

    store.syncFromBackend(transactionService.transactionsToYearData(transactions));
  }, [isSuccess, transactions]);

  return <>{children}</>;
}
