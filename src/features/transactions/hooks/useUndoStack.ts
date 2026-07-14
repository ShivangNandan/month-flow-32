import { useState } from "react";
import { toast } from "sonner";

import type { UndoAction } from "../components/ledger/transaction-ledger.types";

/**
 * Provides a small local undo stack for transaction ledger actions.
 * Allowed callers: transaction React components.
 * Do not call from repositories, services, or non-React modules.
 */
export function useUndoStack(limit = 10) {
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);

  function pushUndo(action: UndoAction) {
    setUndoStack((current) => [...current.slice(-(limit - 1)), action]);
  }

  async function runUndo() {
    const action = undoStack.at(-1);
    if (!action) return;
    setUndoStack((current) => current.slice(0, -1));
    try {
      await action.run();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Undo could not be completed.");
    }
  }

  return {
    canUndo: undoStack.length > 0,
    latestUndoLabel: undoStack.at(-1)?.label,
    pushUndo,
    runUndo,
  };
}
