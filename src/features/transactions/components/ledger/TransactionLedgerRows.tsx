import { Copy, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { emptyDraft } from "./transaction-ledger.utils";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import type { Transaction } from "../../types/transaction.types";
import type { LedgerCategoryOption, TransactionDraft } from "./transaction-ledger.types";

import { isSameDraft, tagsToText, textToTags, toDraft } from "./transaction-ledger.utils";

type DraftRowProps = {
  categoryOptions: LedgerCategoryOption[];
  draft: TransactionDraft;
  isNew?: boolean;
  onChange: (draft: TransactionDraft) => void;
  onSave: () => void | Promise<void>;
};

type TransactionRowProps = {
  selected: boolean;
  transaction: Transaction;
  onDelete: () => Promise<void>;
  onDuplicate: () => Promise<void>;
  onSave: (draft: TransactionDraft, previous: TransactionDraft) => Promise<void>;
  onSelect: () => void;
  categoryOptions: LedgerCategoryOption[];
};

/**
 * Editable draft row used for adding a new transaction.
 * Allowed callers: transaction ledger table only.
 * Do not call from routes, services, repositories, or hooks.
 */
export function DraftRow({
  categoryOptions,
  draft,
  isNew = false,
  onChange,
  onSave,
}: DraftRowProps) {
  function update<K extends keyof TransactionDraft>(key: K, value: TransactionDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    // keep legacy save shortcut
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void onSave();
      return;
    }

    const el = event.target as HTMLElement;
    const table = el.closest("table");
    if (!table) return;

    const focusable = Array.from(
      table.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement
      >("input, select, textarea, button"),
    );
    const idx = focusable.indexOf(el as any);
    const move = (to: number) => {
      const next = focusable[to];
      if (next) (next as HTMLElement).focus();
    };

    // Keyboard helpers
    if (event.key === "Tab") {
      event.preventDefault();
      const dir = event.shiftKey ? -1 : 1;
      move(Math.max(0, Math.min(focusable.length - 1, idx + dir)));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      // move to same column next row (approx by moving + number of columns visible)
      move(Math.min(focusable.length - 1, idx + 1));
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      // Revert edits for new draft -> clear; for existing we keep original via parent handlers
      onChange(emptyDraft());
      (el as HTMLElement).blur();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(Math.min(focusable.length - 1, idx + 1));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      move(Math.max(0, idx - 1));
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(Math.max(0, idx - 1));
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      move(Math.min(focusable.length - 1, idx + 1));
      return;
    }

    // Ctrl+D duplicate row
    // if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
    //   event.preventDefault();
    //   void onDuplicate();
    //   return;
    // }
  }

  return (
    <tr className={isNew ? "border-b border-border bg-primary/5" : "border-b border-border"}>
      <td className="px-3 py-2 sticky left-0 z-20 bg-background" />
      <td className="px-2 py-2">
        <Input
          type="date"
          value={draft.date}
          onChange={(event) => update("date", event.target.value)}
          onKeyDown={handleKeyDown}
          className="h-8"
        />
      </td>
      <td className="px-2 py-2">
        <Input
          type="number"
          inputMode="decimal"
          value={draft.amount || ""}
          onChange={(event) => update("amount", Number(event.target.value) || 0)}
          onKeyDown={handleKeyDown}
          className="h-8 text-right"
          placeholder="0"
        />
      </td>
      <td className="px-2 py-2">
        <CategorySelect
          options={categoryOptions}
          value={draft.categoryId}
          onChange={(categoryKey) => update("categoryId", categoryKey)}
          onKeyDown={handleKeyDown}
        />
      </td>
      <td className="px-2 py-2">
        <Input
          value={draft.paymentMethodName ?? ""}
          onChange={(event) => update("paymentMethodName", event.target.value)}
          onKeyDown={handleKeyDown}
          className="h-8"
          placeholder="Unspecified"
        />
      </td>
      <td className="px-2 py-2">
        <Input
          value={draft.merchant ?? ""}
          onChange={(event) => update("merchant", event.target.value)}
          onKeyDown={handleKeyDown}
          className="h-8"
          placeholder="Merchant"
        />
      </td>
      <td className="px-2 py-2">
        <Input
          value={tagsToText(draft.tags)}
          onChange={(event) => update("tags", textToTags(event.target.value))}
          onKeyDown={handleKeyDown}
          className="h-8"
          placeholder="tag, tag"
        />
      </td>
      <td className="px-2 py-2">
        <Input
          value={draft.receiptUrl ?? ""}
          onChange={(event) => update("receiptUrl", event.target.value)}
          onKeyDown={handleKeyDown}
          className="h-8"
          placeholder="https://"
        />
      </td>
      <td className="px-2 py-2">
        <Textarea
          value={draft.notes ?? ""}
          onChange={(event) => update("notes", event.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-8 resize-none py-1"
          placeholder="Notes"
        />
      </td>
      <td className="px-2 py-2 sticky right-0 z-20 bg-background">
        <Button size="sm" onClick={() => void onSave()}>
          <Plus className="mr-2 size-4" />
          Add
        </Button>
      </td>
    </tr>
  );
}

/**
 * Editable transaction row with blur-based autosave.
 * Allowed callers: transaction ledger table only.
 * Do not call from routes, services, repositories, or hooks.
 */
export function TransactionRow({
  categoryOptions,
  selected,
  transaction,
  onDelete,
  onDuplicate,
  onSave,
  onSelect,
}: TransactionRowProps) {
  const originalDraft = useMemo(() => toDraft(transaction), [transaction]);
  const [draft, setDraft] = useState<TransactionDraft>(originalDraft);

  useEffect(() => {
    setDraft(originalDraft);
  }, [originalDraft]);

  async function autoSave() {
    if (isSameDraft(draft, originalDraft)) return;
    await onSave(draft, originalDraft);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    // legacy: cmd/ctrl+enter saves
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void autoSave();
      return;
    }

    const el = event.target as HTMLElement;
    const table = el.closest("table");
    if (!table) return;

    const focusable = Array.from(
      table.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement
      >("input, select, textarea, button"),
    );
    const idx = focusable.indexOf(el as any);
    const move = (to: number) => {
      const next = focusable[to];
      if (next) (next as HTMLElement).focus();
    };

    if (event.key === "Tab") {
      event.preventDefault();
      const dir = event.shiftKey ? -1 : 1;
      move(Math.max(0, Math.min(focusable.length - 1, idx + dir)));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      move(Math.min(focusable.length - 1, idx + 1));
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setDraft(originalDraft);
      (el as HTMLElement).blur();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(Math.min(focusable.length - 1, idx + 1));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      move(Math.max(0, idx - 1));
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
      event.preventDefault();
      void onDuplicate();
      return;
    }
  }

  return (
    <tr className="border-b border-border transition-colors hover:bg-secondary/40">
      <td className="px-3 py-2 sticky left-0 z-20 bg-background">
        <Checkbox checked={selected} onCheckedChange={onSelect} aria-label="Select transaction" />
      </td>
      <td className="px-2 py-2">
        <Input
          type="date"
          value={draft.date}
          onChange={(event) => setDraft({ ...draft, date: event.target.value })}
          onBlur={() => void autoSave()}
          onKeyDown={handleKeyDown}
          className="h-8"
        />
      </td>
      <td className="px-2 py-2">
        <Input
          type="number"
          inputMode="decimal"
          value={draft.amount || ""}
          onChange={(event) => setDraft({ ...draft, amount: Number(event.target.value) || 0 })}
          onBlur={() => void autoSave()}
          onKeyDown={handleKeyDown}
          className="h-8 text-right"
        />
      </td>
      <td className="px-2 py-2">
        <CategorySelect
          options={categoryOptions}
          value={draft.categoryId}
          onChange={(categoryId) => {
            const nextDraft = {
              ...draft,
              categoryId,
            };

            setDraft(nextDraft);
            void onSave(nextDraft, originalDraft);
          }}
        />
      </td>
      <td className="px-2 py-2">
        <Input
          value={draft.paymentMethodName ?? ""}
          onChange={(event) => setDraft({ ...draft, paymentMethodName: event.target.value })}
          onBlur={() => void autoSave()}
          onKeyDown={handleKeyDown}
          className="h-8"
        />
      </td>
      <td className="px-2 py-2">
        <Input
          value={draft.merchant ?? ""}
          onChange={(event) => setDraft({ ...draft, merchant: event.target.value })}
          onBlur={() => void autoSave()}
          onKeyDown={handleKeyDown}
          className="h-8"
        />
      </td>
      <td className="px-2 py-2">
        <Input
          value={tagsToText(draft.tags)}
          onChange={(event) => setDraft({ ...draft, tags: textToTags(event.target.value) })}
          onBlur={() => void autoSave()}
          onKeyDown={handleKeyDown}
          className="h-8"
        />
      </td>
      <td className="px-2 py-2">
        <Input
          value={draft.receiptUrl ?? ""}
          onChange={(event) => setDraft({ ...draft, receiptUrl: event.target.value })}
          onBlur={() => void autoSave()}
          onKeyDown={handleKeyDown}
          className="h-8"
        />
      </td>
      <td className="px-2 py-2">
        <Textarea
          value={draft.notes ?? ""}
          onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
          onBlur={() => void autoSave()}
          onKeyDown={handleKeyDown}
          className="min-h-8 resize-none py-1"
        />
      </td>
      <td className="px-2 py-2 sticky right-0 z-20 bg-background">
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className="size-8" onClick={() => void onDuplicate()}>
            <Copy className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" className="size-8" onClick={() => void onDelete()}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

function CategorySelect({
  options,
  value,
  onChange,
  onKeyDown,
}: {
  options: LedgerCategoryOption[];
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
    >
      {options.map((option) => (
        <option key={option.key} value={option.key}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
