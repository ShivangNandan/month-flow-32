import { RotateCcw, Search, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type TransactionLedgerToolbarProps = {
  canUndo: boolean;
  query: string;
  selectedCount: number;
  undoLabel?: string;
  onDeleteSelected: () => void;
  onQueryChange: (query: string) => void;
  onUndo: () => void;
};

/**
 * Header controls for the transaction ledger.
 * Allowed callers: TransactionLedger only.
 * Do not call from routes, services, repositories, or hooks.
 */
export function TransactionLedgerToolbar({
  canUndo,
  query,
  selectedCount,
  undoLabel,
  onDeleteSelected,
  onQueryChange,
  onUndo,
}: TransactionLedgerToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
      <div>
        <h2 className="font-display text-xl font-semibold">Transactions</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Add, edit, duplicate, and delete the records behind the monthly table.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search transactions..."
            className="w-56 pl-9"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onUndo}
          disabled={!canUndo}
          title={undoLabel ?? "Undo"}
        >
          <RotateCcw className="mr-2 size-4" />
          Undo
        </Button>
        <Button
          variant="destructive"
          size="sm"
          disabled={!selectedCount}
          onClick={onDeleteSelected}
        >
          <Trash2 className="mr-2 size-4" />
          Delete
        </Button>
      </div>
    </div>
  );
}
