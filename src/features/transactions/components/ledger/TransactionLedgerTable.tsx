import type { ClipboardEvent } from "react";

import { Checkbox } from "@/components/ui/checkbox";

import type { Transaction } from "../../types/transaction.types";
import type { TransactionDraft } from "./transaction-ledger.types";
import { DraftRow, TransactionRow } from "./TransactionLedgerRows";

import type { LedgerCategoryOption } from "./transaction-ledger.types";

type TransactionLedgerTableProps = {
  categoryOptions: LedgerCategoryOption[];
  allVisibleSelected: boolean;
  isLoading: boolean;
  newDraft: TransactionDraft;
  selectedIds: Set<string>;
  transactions: Transaction[];
  onAdd: () => Promise<void>;
  onDelete: (transaction: Transaction) => Promise<void>;
  onDuplicate: (transaction: Transaction) => Promise<void>;
  onPaste: (event: ClipboardEvent<HTMLTableElement>) => void;
  onSave: (draft: TransactionDraft, previous?: TransactionDraft) => Promise<void>;
  onSelect: (id: string) => void;
  onToggleAll: () => void;
  onUpdateNewDraft: (draft: TransactionDraft) => void;
};

/**
 * Table structure for row-level transaction management.
 * Allowed callers: TransactionLedger only.
 * Do not call from routes, services, repositories, or hooks.
 */
export function TransactionLedgerTable({
  categoryOptions,
  allVisibleSelected,
  isLoading,
  newDraft,
  selectedIds,
  transactions,
  onAdd,
  onDelete,
  onDuplicate,
  onPaste,
  onSave,
  onSelect,
  onToggleAll,
  onUpdateNewDraft,
}: TransactionLedgerTableProps) {
  return (
    <div className="relative overflow-auto">
      <table className="w-full min-w-[1180px] border-collapse text-sm" onPaste={onPaste}>
        <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="w-10 px-3 py-3 sticky left-0 z-30 bg-secondary/60">
              <Checkbox
                checked={allVisibleSelected}
                onCheckedChange={onToggleAll}
                aria-label="Select all visible transactions"
              />
            </th>
            <th className="px-2 py-3 text-left font-semibold">Date</th>
            <th className="px-2 py-3 text-right font-semibold">Amount</th>
            <th className="px-2 py-3 text-left font-semibold">Category</th>
            <th className="px-2 py-3 text-left font-semibold">Payment Method</th>
            <th className="px-2 py-3 text-left font-semibold">Merchant</th>
            <th className="px-2 py-3 text-left font-semibold">Tags</th>
            <th className="px-2 py-3 text-left font-semibold">Receipt URL</th>
            <th className="px-2 py-3 text-left font-semibold">Notes</th>
            <th className="px-2 py-3 sticky right-0 z-30 bg-secondary/60" />
          </tr>
        </thead>
        <tbody>
          <DraftRow
            categoryOptions={categoryOptions}
            draft={newDraft}
            onChange={onUpdateNewDraft}
            onSave={onAdd}
            isNew
          />
          {isLoading && (
            // show skeleton rows to indicate loading
            <>
              {Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  <td className="px-3 py-2 sticky left-0 z-20 bg-background">
                    <div className="h-4 w-4 rounded bg-primary/10 animate-pulse" />
                  </td>
                  <td className="px-2 py-2">
                    <div className="h-4 max-w-[120px] rounded bg-primary/10 animate-pulse" />
                  </td>
                  <td className="px-2 py-2">
                    <div className="h-4 max-w-[80px] rounded bg-primary/10 animate-pulse ml-auto" />
                  </td>
                  <td className="px-2 py-2">
                    <div className="h-4 rounded bg-primary/10 animate-pulse" />
                  </td>
                  <td className="px-2 py-2">
                    <div className="h-4 rounded bg-primary/10 animate-pulse" />
                  </td>
                  <td className="px-2 py-2">
                    <div className="h-4 rounded bg-primary/10 animate-pulse" />
                  </td>
                  <td className="px-2 py-2">
                    <div className="h-4 rounded bg-primary/10 animate-pulse" />
                  </td>
                  <td className="px-2 py-2">
                    <div className="h-4 rounded bg-primary/10 animate-pulse" />
                  </td>
                  <td className="px-2 py-2">
                    <div className="h-4 rounded bg-primary/10 animate-pulse" />
                  </td>
                  <td className="px-2 py-2 sticky right-0 z-20 bg-background" />
                </tr>
              ))}
            </>
          )}
          {!isLoading &&
            transactions.map((transaction) => (
              <TransactionRow
                categoryOptions={categoryOptions}
                key={transaction.id}
                transaction={transaction}
                selected={selectedIds.has(transaction.id)}
                onSelect={() => onSelect(transaction.id)}
                onSave={onSave}
                onDelete={() => onDelete(transaction)}
                onDuplicate={() => onDuplicate(transaction)}
              />
            ))}
          {!isLoading && transactions.length === 0 && (
            <tr>
              <td colSpan={10} className="px-4 py-6 text-center text-muted-foreground">
                No transactions found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
