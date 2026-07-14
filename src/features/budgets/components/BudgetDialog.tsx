import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  useCreateBudget,
  useUpdateBudget,
} from "../hooks";

import type { Budget } from "../types/budget.types";

type Category = {
  id: string;
  name: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  userId: string;

  categories: Category[];

  budget?: Budget;
};

export function BudgetDialog({
  open,
  onOpenChange,
  userId,
  categories,
  budget,
}: Props) {
  const createBudget = useCreateBudget();
  const updateBudget = useUpdateBudget();

  const [scope, setScope] = useState<"overall" | "category">("overall");
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");

  const [categoryId, setCategoryId] = useState("");

  const [year, setYear] = useState(new Date().getFullYear());

  const [month, setMonth] = useState(
    new Date().getMonth() + 1,
  );

  const [amount, setAmount] = useState("");

  useEffect(() => {
    if (!budget) return;

    setScope(budget.scope);
    setPeriod(budget.period);

    setCategoryId(budget.categoryId ?? "");

    setYear(budget.year);

    setMonth(budget.month ?? 1);

    setAmount(String(budget.amount));
  }, [budget]);

  async function handleSave() {
    const value = Number(amount);

    if (value <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }

    const payload = {
      userId,

      categoryId:
        scope === "category"
          ? categoryId
          : null,

      scope,

      period,

      year,

      month:
        period === "monthly"
          ? month
          : null,

      amount: value,
    };

    if (budget) {
      await updateBudget.mutateAsync({
        ...payload,
        id: budget.id,
      });
    } else {
      await createBudget.mutateAsync(payload);
    }

    toast.success(
      budget
        ? "Budget updated"
        : "Budget created",
    );

    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {budget
              ? "Edit Budget"
              : "Create Budget"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">

          <Select
            value={scope}
            onValueChange={(v) =>
              setScope(v as any)
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="overall">
                Overall Budget
              </SelectItem>

              <SelectItem value="category">
                Category Budget
              </SelectItem>
            </SelectContent>
          </Select>

          {scope === "category" && (
            <Select
              value={categoryId}
              onValueChange={setCategoryId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose category" />
              </SelectTrigger>

              <SelectContent>
                {categories.map((c) => (
                  <SelectItem
                    key={c.id}
                    value={c.id}
                  >
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select
            value={period}
            onValueChange={(v) =>
              setPeriod(v as any)
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="monthly">
                Monthly
              </SelectItem>

              <SelectItem value="yearly">
                Yearly
              </SelectItem>
            </SelectContent>
          </Select>

          <Input
            type="number"
            value={year}
            onChange={(e) =>
              setYear(Number(e.target.value))
            }
          />

          {period === "monthly" && (
            <Input
              type="number"
              min={1}
              max={12}
              value={month}
              onChange={(e) =>
                setMonth(Number(e.target.value))
              }
            />
          )}

          <Input
            placeholder="Budget Amount"
            type="number"
            value={amount}
            onChange={(e) =>
              setAmount(e.target.value)
            }
          />
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() =>
              onOpenChange(false)
            }
          >
            Cancel
          </Button>

          <Button
            onClick={handleSave}
            disabled={
              createBudget.isPending ||
              updateBudget.isPending
            }
          >
            {budget
              ? "Update Budget"
              : "Create Budget"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}