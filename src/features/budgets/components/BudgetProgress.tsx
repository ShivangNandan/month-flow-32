import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type BudgetProgressProps = {
  spent: number;
  budget: number;
};

export function BudgetProgress({
  spent,
  budget,
}: BudgetProgressProps) {
  const percentage =
    budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;

  const remaining = budget - spent;

  const overBudget = spent > budget;

  return (
    <div className="space-y-2">
      <Progress
        value={percentage}
        className={cn(
          "h-2",
          overBudget && "[&>div]:bg-destructive",
        )}
      />

      <div className="flex justify-between text-xs">
        <span>
          ₹{spent.toLocaleString()}
        </span>

        <span
          className={
            overBudget
              ? "font-medium text-destructive"
              : "text-muted-foreground"
          }
        >
          {overBudget
            ? `Over by ₹${Math.abs(remaining).toLocaleString()}`
            : `₹${remaining.toLocaleString()} left`}
        </span>
      </div>
    </div>
  );
}