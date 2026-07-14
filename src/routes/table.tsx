import { AppShell } from "@/components/AppShell";
import { ImportExcelButton } from "@/components/ImportExcelButton";
import { QuickAddExpenseDialog } from "@/components/QuickAddExpenseDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { TransactionLedger, useTransactionInsights } from "@/features/transactions";
// import { CATEGORIES, MONTHS, store, useYear, type Month } from "@/lib/expense-store";
// import {
//     fmtINR,
//     highestExpenseMonth,
//     rowSavings,
//     rowSavingsPct,
//     rowTotal,
//     yearTotals,a
// } from "@/lib/expense-utils";

import { MONTHS } from "@/lib/constants/calendar";

import { useCategories } from "@/features/categories";


import { createFileRoute } from "@tanstack/react-router";
import { Copy, Search, StickyNote, Table2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { fmtINR } from "@/lib/currency";

import { useAuth } from "@/features/auth";
import { transactionService } from "@/features/transactions/services/transaction.service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { endOfMonth, format, startOfMonth } from "date-fns";
import type { Category } from "@/features/categories/types/category.types";

export const Route = createFileRoute("/table")({ component: TablePage });

// Replace NumCell with this version

function NumCell({
  value,
  onCommit,
}: {
  value: number;
  onCommit: (value: number) => Promise<void> | void;
}) {
  const [text, setText] = useState(value ? String(value) : "");
  const [saving, setSaving] = useState(false);

  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement !== ref.current) {
      setText(value ? String(value) : "");
    }
  }, [value]);

  async function commit() {
    const next = Number(text) || 0;

    if (next === value) return;

    setSaving(true);

    try {
      await onCommit(next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <input
      ref={ref}
      type="number"
      inputMode="decimal"
      value={text}
      disabled={saving}
      placeholder="0"
      className="num-input num-input-focus text-sm"
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          void commit();
        }
      }}
    />
  );
}

function TablePage() {
  // Inside TablePage()

  const queryClient = useQueryClient();

  const { user } = useAuth();

  const saveCellMutation = useMutation({
    mutationFn: transactionService.replaceSummaryCell,

    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  const saveNotesMutation = useMutation({
    mutationFn: transactionService.updateMonthNotes,

    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  function monthRange(month: string) {
    const date = new Date(`${month} 1`);

    return {
      from: format(startOfMonth(date), "yyyy-MM-dd"),
      to: format(endOfMonth(date), "yyyy-MM-dd"),
    };
  }

  async function updateIncome(
    month: string,
    amount: number,
  ) {
    if (!user) return;

    const { from, to } = monthRange(month);

    const incomeCategory =
      categories.find((c) => c.type === "income");

    if (!incomeCategory) return;

    await saveCellMutation.mutateAsync({
      userId: user.id,
      dateFrom: from,
      dateTo: to,
      amount,
      type: "income",
      categoryId: incomeCategory.id,
    });
  }

  async function updateCategory(
    month: string,
    categoryId: string,
    amount: number,
  ) {
    if (!user) return;

    const { from, to } = monthRange(month);

    await saveCellMutation.mutateAsync({
      userId: user.id,
      dateFrom: from,
      dateTo: to,
      amount,
      type: "expense",
      categoryId,
    });
  }

  async function updateNotes(
    month: string,
    notes: string,
  ) {
    if (!user) return;

    const { from, to } = monthRange(month);

    await saveNotesMutation.mutateAsync({
      userId: user.id,
      dateFrom: from,
      dateTo: to,
      notes,
    });
  }

  const { data: categories = [] } = useCategories();

  const {
    insights,
    monthlySummary,
  } = useTransactionInsights();

  const [query, setQuery] = useState("");
  const t = useMemo(() => {
    const income = Object.values(monthlySummary).reduce(
      (sum, row) => sum + row.income,
      0,
    );

    const expenses = Object.values(monthlySummary).reduce(
      (sum, row) => sum + row.totalExpenses,
      0,
    );

    const savings = income - expenses;

    const pct =
      income === 0
        ? 0
        : (savings / income) * 100;

    const byCategory: Record<string, number> = {};

    categories.forEach((category) => {
      byCategory[category.id] = 0;

    });

    Object.values(monthlySummary).forEach((row) => {
      Object.entries(row.categories).forEach(([id, amount]) => {
        byCategory[id] =
          (byCategory[id] ?? 0) +
          Number(amount);
      });
    });
    return {
      income,
      expenses,
      savings,
      pct,
      byCategory,
    };
  }, [monthlySummary, categories]);

  const hi = insights.highestExpense;

  const hasTransactions = insights.transactionCount > 0;

  const filteredMonths = MONTHS.filter((m) => m.toLowerCase().includes(query.toLowerCase()));

  return (
    <AppShell>
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold">Monthly Summary</h1>
          <p className="text-muted-foreground mt-1">
            Edit any cell — totals recalculate instantly.
          </p>
        </div>
        <div className="relative">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search month…"
            className="pl-9 w-56"
          />
        </div>
      </div>

      {!hasTransactions ? (
        <Card className="card-elevated p-6 mb-6 text-center">
          <div className="mx-auto max-w-2xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-secondary/10 text-secondary">
              <Table2 className="size-8" />
            </div>
            <h2 className="text-2xl font-display font-semibold">No expenses yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Your monthly summary will populate once you add expenses or import a spreadsheet.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:justify-center">
              <QuickAddExpenseDialog triggerLabel="Add First Expense" />
              <ImportExcelButton label="Import Excel" />
            </div>
          </div>
        </Card>
      ) : null}

      <Card className="card-elevated overflow-hidden">
        <div className="hidden sm:block">
          <div className="w-full overflow-auto rounded-xl border border-border max-h-[72vh] overscroll-contain">            <table className="min-w-[2200px] table-fixed border-collapse w-full text-sm">
            <colgroup>
              <col className="w-[200px]" />
              <col className="w-[120px]" />
              {categories.map((category) => (
                <col className="w-[100px]" key={category.id} />
              ))}
              <col className="w-[120px]" />
              <col className="w-[120px]" />
              <col className="w-[90px]" />
              <col className="w-[80px]" />
            </colgroup>
            <thead className="sticky top-0 z-40 bg-background shadow-sm">
              <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                <th className="sticky left-0 z-50 bg-background px-3 py-3 text-left font-semibold whitespace-nowrap">                    Month
                </th>
                <th className="text-right px-3 py-3 font-semibold whitespace-nowrap">Income</th>
                {categories.map((category) => (
                  <th
                    key={category.id}
                    className="text-right px-2 py-3 font-semibold whitespace-nowrap"
                  >
                    {category.name}
                  </th>
                ))}
                <th className="text-right px-3 py-3 font-semibold whitespace-nowrap">Total</th>
                <th className="text-right px-3 py-3 font-semibold whitespace-nowrap">Savings</th>
                <th className="text-right px-3 py-3 font-semibold whitespace-nowrap">%</th>
                <th className="px-2 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filteredMonths.map((m, idx) => {
                const row = monthlySummary[m];

                if (!row) return null;

                const total = row.totalExpenses;
                const sav = row.savings;
                const pct = row.savingsPercent;

                const isHi = false;

                return (
                  <MonthRow
                    key={m}
                    m={m}
                    idx={idx}
                    row={row}
                    total={total}
                    sav={sav}
                    pct={pct}
                    isHi={isHi}
                    categories={categories}
                    updateIncome={updateIncome}
                    updateCategory={updateCategory}
                    updateNotes={updateNotes}
                  />
                );
              })}

              {/* ===================== Average / Month ===================== */}

              <tr className="border-t bg-muted/30">
                <td className="sticky left-0 bg-muted/30 px-3 py-3 font-medium whitespace-nowrap">
                  Average / Month
                </td>

                <td className="text-right px-3 py-3 tabular-nums">
                  {fmtINR(t.income / 12)}
                </td>

                {categories.map((category) => (
                  <td
                    key={category.id}
                    className="text-right px-2 py-3 tabular-nums"
                  >
                    {fmtINR((t.byCategory[category.id] ?? 0) / 12)}
                  </td>
                ))}

                <td className="text-right px-3 py-3 tabular-nums">
                  {fmtINR(t.expenses / 12)}
                </td>

                <td
                  className={`text-right px-3 py-3 font-medium tabular-nums ${t.savings >= 0
                      ? "text-success"
                      : "text-destructive"
                    }`}
                >
                  {fmtINR(t.savings / 12)}
                </td>

                <td className="text-right px-3 py-3">
                  {t.pct.toFixed(1)}%
                </td>

                <td />
              </tr>

              {/* ===================== Total Year ===================== */}

              <tr className="sticky bottom-0 z-30 border-t-2 border-primary/30 bg-background shadow-[0_-6px_12px_rgba(0,0,0,0.08)]">
                <td className="sticky left-0 bg-background px-3 py-4 font-bold whitespace-nowrap">
                  Total Year
                </td>

                <td className="text-right px-3 py-4 font-bold tabular-nums">
                  {fmtINR(t.income)}
                </td>

                {categories.map((category) => (
                  <td
                    key={category.id}
                    className="text-right px-2 py-4 font-bold tabular-nums"
                  >
                    {fmtINR(t.byCategory[category.id] ?? 0)}
                  </td>
                ))}

                <td className="text-right px-3 py-4 font-bold tabular-nums">
                  {fmtINR(t.expenses)}
                </td>

                <td
                  className={`text-right px-3 py-4 font-bold tabular-nums ${t.savings >= 0
                      ? "text-success"
                      : "text-destructive"
                    }`}
                >
                  {fmtINR(t.savings)}
                </td>

                <td className="text-right px-3 py-4 font-bold">
                  {t.pct.toFixed(1)}%
                </td>

                <td />
              </tr>
            </tbody>
          </table>
          </div>
        </div>

        <div className="sm:hidden space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-3xl border border-border bg-background p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Total Income</div>
              <div className="mt-2 text-xl font-semibold tabular-nums">{fmtINR(t.income)}</div>
            </div>
            <div className="rounded-3xl border border-border bg-background p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Total Expenses</div>
              <div className="mt-2 text-xl font-semibold tabular-nums">{fmtINR(t.expenses)}</div>
            </div>
            <div className="rounded-3xl border border-border bg-background p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Savings</div>
              <div className="mt-2 text-xl font-semibold tabular-nums">{fmtINR(t.savings)}</div>
            </div>
            <div className="rounded-3xl border border-border bg-background p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Savings Rate</div>
              <div className="mt-2 text-xl font-semibold">{t.pct.toFixed(1)}%</div>
            </div>
          </div>

          {filteredMonths.map((m) => {
            const row = monthlySummary[m];

            const total = row.totalExpenses;

            const sav = row.savings;

            const pct = row.savingsPercent;

            const isHi = false;

            return (
              <MonthCard
                key={m}
                m={m}
                row={row}
                total={total}
                sav={sav}
                pct={pct}
                isHi={isHi}
                categories={categories}
                updateCategory={updateCategory}
                updateNotes={updateNotes}
              />
            );
          })}
        </div>
      </Card>

      <div className="mt-4 text-xs text-muted-foreground flex flex-wrap items-center gap-4">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded bg-warning/40 border border-warning" /> Highest-expense
          month
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded bg-success/20 border border-success" /> Positive savings
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded bg-destructive/20 border border-destructive" />{" "}
          Overspending
        </span>
      </div>

      <TransactionLedger />
    </AppShell>
  );
}

type MonthCardProps = {
  m: string;
  row: MonthlySummaryRow;
  total: number;
  sav: number;
  pct: number;
  isHi: boolean;
  categories: Category[];

  updateCategory: (
    month: string,
    categoryId: string,
    amount: number,
  ) => Promise<void>;

  updateNotes: (
    month: string,
    notes: string,
  ) => Promise<void>;
};

function MonthCard({
  m,
  row,
  total,
  sav,
  pct,
  isHi,
  categories,
  updateCategory,
  updateNotes,
}: MonthCardProps) {
  return (
    <Card className={`card-elevated overflow-hidden ${isHi ? "border-success/30" : ""}`}>
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-4">
        <div>
          <div className="text-sm font-medium text-muted-foreground">Month</div>
          <div className="text-xl font-semibold">{m}</div>
        </div>
        <div className="space-y-1 text-right">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Savings</div>
          <div className={`text-lg font-semibold ${sav >= 0 ? "text-success" : "text-destructive"}`}>
            {fmtINR(sav)}
          </div>
          <div className="text-xs text-muted-foreground">{pct.toFixed(1)}%</div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-3xl border border-border bg-background p-3">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Income</div>
            <div className="mt-2 text-lg font-semibold tabular-nums">{fmtINR(row.income)}</div>
          </div>
          <div className="rounded-3xl border border-border bg-background p-3">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Total</div>
            <div className="mt-2 text-lg font-semibold tabular-nums">{fmtINR(total)}</div>
          </div>
        </div>

        <details className="rounded-3xl border border-border bg-background">
          <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-medium text-muted-foreground">
            Categories & notes
            <span className="text-xs text-muted-foreground">Expand</span>
          </summary>
          <div className="grid gap-3 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {categories.map((category) => (
                <div key={category.id} className="rounded-3xl border border-border bg-white/80 p-3">
                  <div className="text-xs text-muted-foreground">{category.name}</div>
                  <NumCell
                    value={row.categories[category.id] ?? 0}
                    onCommit={(n) =>
                      updateCategory(
                        m,
                        category.id,
                        n,
                      )
                    }
                  />
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <div className="rounded-3xl border border-border bg-white/80 p-3">
                <div className="text-xs text-muted-foreground">Notes</div>
                <Textarea
                  value={row.notes}
                  onBlur={(e) =>
                    void updateNotes(
                      m,
                      e.target.value,
                    )
                  }
                  className="mt-2 min-h-[120px] w-full"
                  placeholder="Anything worth remembering about this month…"
                />
              </div>
            </div>
          </div>
        </details>
      </div>
    </Card>
  );
}
type MonthlySummaryRow = {
  income: number;
  notes: string;
  totalExpenses: number;
  savings: number;
  savingsPercent: number;
  categories: Record<string, number>;
};

type MonthRowProps = {
  m: string;
  idx: number;
  row: MonthlySummaryRow;
  total: number;
  sav: number;
  pct: number;
  isHi: boolean;
  categories: Category[];
  updateIncome: (month: string, amount: number) => Promise<void>;
  updateCategory: (
    month: string,
    categoryId: string,
    amount: number,
  ) => Promise<void>;
  updateNotes: (month: string, notes: string) => Promise<void>;
};

function MonthRow({
  m,
  idx,
  row,
  total,
  sav,
  pct,
  isHi,
  categories,
  updateIncome,
  updateCategory,
  updateNotes,
}: MonthRowProps) {
  const [notesOpen, setNotesOpen] = useState(false);

  return (
    <>
      <tr className={isHi ? "bg-warning/10" : ""}>
        <td className="px-3 py-2 font-medium whitespace-nowrap">
          {idx + 1}. {m}
        </td>

        <td className="px-2 py-2">
          <NumCell
            value={row.income}
            onCommit={(n) => updateIncome(m, n)}
          />
        </td>

        {categories.map((category) => (
          <td key={category.id} className="px-2 py-2">
            <NumCell
              value={row.categories[category.id] ?? 0}
              onCommit={(n) =>
                updateCategory(m, category.id, n)
              }
            />
          </td>
        ))}

        <td className="text-right px-3">
          {fmtINR(total)}
        </td>

        <td
          className={`text-right px-3 ${sav >= 0
            ? "text-success"
            : "text-destructive"
            }`}
        >
          {fmtINR(sav)}
        </td>

        <td className="text-right px-3">
          {pct.toFixed(1)}%
        </td>

        <td className="px-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() =>
              setNotesOpen(!notesOpen)
            }
          >
            <StickyNote className="size-4" />
          </Button>
        </td>
      </tr>

      {notesOpen && (
        <tr>
          <td
            colSpan={categories.length + 6}
            className="p-4"
          >
            <Textarea
              defaultValue={row.notes}
              onBlur={(e) =>
                updateNotes(
                  m,
                  e.target.value,
                )
              }
            />
          </td>
        </tr>
      )}
    </>
  );
}









/////////////////////////////////////////////////


