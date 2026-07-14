import { AppShell } from "@/components/AppShell";
import { ImportExcelButton } from "@/components/ImportExcelButton";
import { QuickAddExpenseDialog } from "@/components/QuickAddExpenseDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { TransactionLedger, useTransactionInsights } from "@/features/transactions";
import { CATEGORIES, MONTHS, store, useYear, type Month } from "@/lib/expense-store";
import {
    fmtINR,
    highestExpenseMonth,
    rowSavings,
    rowSavingsPct,
    rowTotal,
    yearTotals,
} from "@/lib/expense-utils";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Search, StickyNote, Table2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export const Route = createFileRoute("/table")({ component: TablePage });

function NumCell({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [v, setV] = useState<string>(value ? String(value) : "");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (document.activeElement !== ref.current) {
      setV(value ? String(value) : "");
    }
  }, [value]);
  return (
    <input
      ref={ref}
      inputMode="decimal"
      type="number"
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => {
        const n = Number(v) || 0;
        if (n !== value) onChange(n);
      }}
      className="num-input num-input-focus text-sm"
      placeholder="0"
    />
  );
}

function TablePage() {
  const year = useYear();
  const { insights } = useTransactionInsights();
  const [query, setQuery] = useState("");
  const t = useMemo(() => yearTotals(year), [year]);
  const hi = highestExpenseMonth(year);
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
          <div className="w-full overflow-x-auto overflow-y-auto max-h-[60vh] overscroll-contain">
            <table className="min-w-[2200px] table-fixed border-collapse w-full text-sm">
              <colgroup>
                <col className="w-[200px]" />
                <col className="w-[120px]" />
                {CATEGORIES.map((c) => (
                  <col className="w-[100px]" key={c.key} />
                ))}
                <col className="w-[120px]" />
                <col className="w-[120px]" />
                <col className="w-[90px]" />
                <col className="w-[80px]" />
              </colgroup>
              <thead className="bg-secondary/60 sticky top-0 z-10">
                <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left px-3 py-3 font-semibold sticky left-0 bg-secondary/60 z-20 whitespace-nowrap">
                    Month
                  </th>
                  <th className="text-right px-3 py-3 font-semibold whitespace-nowrap">Income</th>
                  {CATEGORIES.map((c) => (
                    <th key={c.key} className="text-right px-2 py-3 font-semibold whitespace-nowrap">
                      {c.label}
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
                  const row = year[m];
                  const total = rowTotal(row);
                  const sav = rowSavings(row);
                  const pct = rowSavingsPct(row);
                  const isHi = m === hi.month && total > 0;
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
                    />
                  );
                })}

                <tr className="border-t-2 border-primary/30 bg-primary/5 font-semibold sticky bottom-0 z-30">
                  <td className="px-3 py-3 sticky left-0 bg-primary/10 whitespace-nowrap">Total Year</td>
                  <td className="text-right px-3 py-3 tabular-nums whitespace-nowrap">{fmtINR(t.income)}</td>
                  {CATEGORIES.map((c) => (
                    <td key={c.key} className="text-right px-2 py-3 tabular-nums whitespace-nowrap">
                      {fmtINR(t.byCategory[c.key])}
                    </td>
                  ))}
                  <td className="text-right px-3 py-3 tabular-nums whitespace-nowrap">{fmtINR(t.expenses)}</td>
                  <td
                    className={`text-right px-3 py-3 tabular-nums ${t.savings >= 0 ? "text-success" : "text-destructive"}`}
                  >
                    {fmtINR(t.savings)}
                  </td>
                  <td className="text-right px-3 py-3 tabular-nums whitespace-nowrap">{t.pct.toFixed(1)}%</td>
                  <td />
                </tr>
                <tr className="bg-muted/40 text-muted-foreground sticky bottom-12 z-20">
                  <td className="px-3 py-3 sticky left-0 bg-muted/60 font-medium whitespace-nowrap">Average / Month</td>
                  <td className="text-right px-3 py-3 tabular-nums whitespace-nowrap">{fmtINR(t.income / 12)}</td>
                  {CATEGORIES.map((c) => (
                    <td key={c.key} className="text-right px-2 py-3 tabular-nums whitespace-nowrap">
                      {fmtINR(t.byCategory[c.key] / 12)}
                    </td>
                  ))}
                  <td className="text-right px-3 py-3 tabular-nums whitespace-nowrap">{fmtINR(t.expenses / 12)}</td>
                  <td className="text-right px-3 py-3 tabular-nums whitespace-nowrap">{fmtINR(t.savings / 12)}</td>
                  <td className="text-right px-3 py-3 tabular-nums whitespace-nowrap">{t.pct.toFixed(1)}%</td>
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
            const row = year[m];
            const total = rowTotal(row);
            const sav = rowSavings(row);
            const pct = rowSavingsPct(row);
            const isHi = m === hi.month && total > 0;
            return (
              <MonthCard
                key={m}
                m={m}
                row={row}
                total={total}
                sav={sav}
                pct={pct}
                isHi={isHi}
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

function MonthCard({
  m,
  row,
  total,
  sav,
  pct,
  isHi,
}: {
  m: Month;
  row: ReturnType<typeof useYear>[Month];
  total: number;
  sav: number;
  pct: number;
  isHi: boolean;
}) {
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
              {CATEGORIES.map((c) => (
                <div key={c.key} className="rounded-3xl border border-border bg-white/80 p-3">
                  <div className="text-xs text-muted-foreground">{c.label}</div>
                  <NumCell value={row[c.key]} onChange={(n) => store.update(m, c.key, n)} />
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <div className="rounded-3xl border border-border bg-white/80 p-3">
                <div className="text-xs text-muted-foreground">Notes</div>
                <Textarea
                  value={row.notes}
                  onChange={(e) => store.update(m, "notes", e.target.value)}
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

function MonthRow({
  m,
  idx,
  row,
  total,
  sav,
  pct,
  isHi,
}: {
  m: Month;
  idx: number;
  row: ReturnType<typeof useYear>[Month];
  total: number;
  sav: number;
  pct: number;
  isHi: boolean;
}) {
  const [notesOpen, setNotesOpen] = useState(false);
  const savColor = sav >= 0 ? "text-success" : "text-destructive";
  const rowBg = isHi ? "bg-warning/10" : "hover:bg-secondary/40";

  return (
    <>
      <tr className={`border-b border-border transition-colors ${rowBg}`}>
        <td className="px-3 py-2 sticky left-0 z-10 bg-background font-medium whitespace-nowrap">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-5">
              {String(idx + 1).padStart(2, "0")}
            </span>
            {m}
          </div>
        </td>
        <td className="px-2 py-1 whitespace-nowrap">
          <NumCell value={row.income} onChange={(n) => store.update(m, "income", n)} />
        </td>
        {CATEGORIES.map((c) => (
          <td key={c.key} className="px-1 py-1 whitespace-nowrap">
            <NumCell value={row[c.key]} onChange={(n) => store.update(m, c.key, n)} />
          </td>
        ))}
        <td className="text-right px-3 py-2 tabular-nums font-medium whitespace-nowrap">{fmtINR(total)}</td>
        <td className={`text-right px-3 py-2 tabular-nums font-medium ${savColor} whitespace-nowrap`}>
          {fmtINR(sav)}
        </td>
        <td className="text-right px-3 py-2 tabular-nums whitespace-nowrap">
          <div className="flex flex-col items-end gap-1 min-w-[70px]">
            <span className={`text-xs font-medium ${savColor}`}>{pct.toFixed(1)}%</span>
            <Progress value={Math.max(0, Math.min(100, pct))} className="h-1 w-16" />
          </div>
        </td>
        <td className="px-2 py-2">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              disabled={idx === 0}
              onClick={() => store.duplicatePrevious(m)}
              title="Duplicate previous month"
            >
              <Copy className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={() => setNotesOpen((v) => !v)}
              title="Notes"
            >
              <StickyNote className={`size-3.5 ${row.notes ? "text-primary" : ""}`} />
            </Button>
          </div>
        </td>
      </tr>
      {notesOpen && (
        <tr className="bg-secondary/30">
          <td colSpan={CATEGORIES.length + 6} className="px-4 py-3">
            <div className="flex items-center gap-2 mb-2 text-xs font-medium text-muted-foreground">
              <StickyNote className="size-3.5" /> Notes for {m}
            </div>
            <Textarea
              value={row.notes}
              onChange={(e) => store.update(m, "notes", e.target.value)}
              placeholder="Anything worth remembering about this month…"
              className="min-h-20 bg-background"
            />
          </td>
        </tr>
      )}
    </>
  );
}
