import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth";

import { transactionService } from "@/features/transactions/services/transaction.service";

import { useCategories } from "@/features/categories";

import { Plus } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { toast } from "sonner";

import { AddCategoryDialog } from "@/features/categories";

import { invalidateTransactionQueries } from "../lib/query-invalidation";

export function QuickAddExpenseDialog({ triggerLabel = "Add Expense" }: { triggerLabel?: string }) {
  const [open, setOpen] = useState(false);

  const [draft, setDraft] = useState({
    date: new Date().toISOString().split("T")[0],
    amount: 0,
    categoryId: "",
    merchant: "",
    notes: "",

  });

  const [openAddCategory, setOpenAddCategory] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const queryClient = useQueryClient();

  const { user } = useAuth();

  const saveTransaction = useMutation({
    mutationFn: transactionService.createTransaction,

    onSuccess: async () => {
      await invalidateTransactionQueries(queryClient);
    },
  });

  const { data: categories = [] } = useCategories();

  const categoryOptions = useMemo(
    () =>
      categories.map((category) => ({
        key: category.id,
        label: category.name,
      })),
    [categories],
  );

  useEffect(() => {
    if (draft.categoryId) return;

    const defaultCategory =
      categories.find((c) => c.type === "expense") ??
      categories[0];

    if (!defaultCategory) return;

    setDraft((prev) => ({
      ...prev,
      categoryId: defaultCategory.id,
    }));
  }, [categories, draft.categoryId]);

  useEffect(() => {
    if (draft.categoryId) return;

    const defaultCategory =
      categories.find((c) => c.type === "expense") ??
      categories[0];

    if (!defaultCategory) return;

    setDraft((prev) => ({
      ...prev,
      categoryId: defaultCategory.id,
    }));
  }, [categories, draft.categoryId]);


  const handleSave = async () => {
    if (!user) {
      toast.error("Please sign in.");
      return;
    }

    if (!draft.date) {
      toast.error("Choose a date.");
      return;
    }

    if (draft.amount <= 0) {
      toast.error("Enter an amount greater than zero.");
      return;
    }

    if (!draft.categoryId) {
      toast.error("Choose a category.");
      return;
    }

    const category = categories.find(
      (c) => c.id === draft.categoryId,
    );

    if (!category) {
      toast.error("Invalid category.");
      return;
    }

    try {
      setIsSaving(true);

      await saveTransaction.mutateAsync({
        userId: user.id,
        categoryId: category.id,
        paymentMethodId: null,
        amount: draft.amount,
        date: draft.date,
        type: category.type,
        merchant: draft.merchant || "",
        notes: draft.notes || "",
        description: "",
        source: "manual",
      });

      toast.success("Transaction added.");

      setDraft({
        date: new Date().toISOString().split("T")[0],
        amount: 0,
        categoryId: "",
        merchant: "",
        notes: "",
      });

      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save transaction.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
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
              <label
                htmlFor="quick-add-category"
                className="text-sm font-medium text-muted-foreground"
              >
                Category
              </label>
              <select
                id="quick-add-category"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={draft.categoryId}
                onChange={(e) => {
                  const value = e.target.value;

                  if (value === "__new__") {
                    setOpenAddCategory(true);
                    return;
                  }

                  setDraft((prev) => ({
                    ...prev,
                    categoryId: value,
                  }));
                }}
              >
                {categoryOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}

                <option disabled>──────────────</option>

                <option value="__new__">
                  ➕ Add New Category...
                </option>
              </select>



            </div>
            <div className="grid gap-1">
              <label
                htmlFor="quick-add-merchant"
                className="text-sm font-medium text-muted-foreground"
              >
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

      <AddCategoryDialog
        open={openAddCategory}
        onOpenChange={setOpenAddCategory}
        defaultType="expense"
        onCreated={(category) => {
          setDraft((prev) => ({
            ...prev,
            categoryId: category.id,
          }));

          setOpenAddCategory(false);

          // Keep Quick Add dialog open
          setOpen(true);
        }}
      />

    </>

  );
}
