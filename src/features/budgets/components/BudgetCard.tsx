import { Card } from "@/components/ui/card";

import type { BudgetComparison } from "../types/budget.types";
import { BudgetProgress } from "./BudgetProgress";

type Props = {
  comparison: BudgetComparison;
};

export function BudgetCard({
  comparison,
}: Props) {
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">
            {comparison.categoryName ?? "Overall Budget"}
          </h3>

          <p className="text-xs text-muted-foreground">
            Budget ₹{comparison.budget.toLocaleString()}
          </p>
        </div>

        <div
          className={
            comparison.overBudget
              ? "text-destructive font-semibold"
              : "text-emerald-600 font-semibold"
          }
        >
          ₹{comparison.actual.toLocaleString()}
        </div>
      </div>

      <BudgetProgress
        spent={comparison.actual}
        budget={comparison.budget}
      />
    </Card>
  );
}