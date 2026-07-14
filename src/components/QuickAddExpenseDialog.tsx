import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSaveEditorTransaction } from "@/features/transactions";
import type { TransactionDraft } from "@/features/transactions/components/ledger/transaction-ledger.types";
import { categoryOptions, emptyDraft } from "@/features/transactions/components/ledger/transaction-ledger.utils";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function QuickAddExpenseDialog({ triggerLabel = "Add Expense" }: { triggerLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<TransactionDraft>(() => emptyDraft());
  const [isSaving, setIsSaving] = useState(false);
  const saveTransaction = useSaveEditorTransaction();

  const handleSave = async () => {
    if (!draft.date) {
      toast.error("Choose a date for the expense.");
      return;
    }

    if (Number(draft.amount) <= 0) {
      toast.error("Enter an amount greater than zero.");
      return;
    }

    try {
      setIsSaving(true);
      await saveTransaction.mutateAsync(draft);
      toast.success("Expense added");
      setDraft(emptyDraft());
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add expense.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="flex items-center gap-2">
          <Plus className="size-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Quick add expense</DialogTitle>
          <DialogDescription>
            Add a new expense fast and keep your dashboard, summary, and analytics up to date.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-1">
            <label htmlFor="quick-add-date" className="text-sm font-medium text-muted-foreground">
              Date
            </label>
            <Input
              id="quick-add-date"
              type="date"
              value={draft.date}
              onChange={(event) => setDraft({ ...draft, date: event.target.value })}
            />
          </div>
          <div className="grid gap-1">
            <label htmlFor="quick-add-amount" className="text-sm font-medium text-muted-foreground">
              Amount
            </label>
            <Input
              id="quick-add-amount"
              type="number"
              inputMode="decimal"
              value={draft.amount || ""}
              onChange={(event) => setDraft({ ...draft, amount: Number(event.target.value) || 0 })}
            />
          </div>
          <div className="grid gap-1">
            <label htmlFor="quick-add-category" className="text-sm font-medium text-muted-foreground">
              Category
            </label>
            <select
              id="quick-add-category"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={draft.categoryKey}
              onChange={(event) => setDraft({ ...draft, categoryKey: event.target.value as TransactionDraft["categoryKey"] })}
            >
              {categoryOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <label htmlFor="quick-add-merchant" className="text-sm font-medium text-muted-foreground">
              Merchant
            </label>
            <Input
              id="quick-add-merchant"
              value={draft.merchant ?? ""}
              onChange={(event) => setDraft({ ...draft, merchant: event.target.value })}
              placeholder="Optional"
            />
          </div>
          <div className="grid gap-1">
            <label htmlFor="quick-add-notes" className="text-sm font-medium text-muted-foreground">
              Notes
            </label>
            <Textarea
              id="quick-add-notes"
              value={draft.notes ?? ""}
              onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
              placeholder="Optional"
              className="min-h-[6rem]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Saving..." : "Add expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
