import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CATEGORIES, MONTHS, store, useYear, type Month } from "@/lib/expense-store";
import { fmtINR, rowSavings, rowSavingsPct, rowTotal, yearTotals, highestExpenseMonth } from "@/lib/expense-utils";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { Search, Copy, StickyNote, ChevronDown } from "lucide-react";

export const Route = createFileRoute("/table")({ component: TablePage });

import { useEffect, useRef } from "react";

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
      onBlur={() => { const n = Number(v) || 0; if (n !== value) onChange(n); }}
      className="num-input num-input-focus text-sm"
      placeholder="0"
    />
  );
}

function TablePage() {
  const year = useYear();
  const [query, setQuery] = useState("");
  const t = useMemo(() => yearTotals(year), [year]);
  const hi = highestExpenseMonth(year);

  const filteredMonths = MONTHS.filter((m) => m.toLowerCase().includes(query.toLowerCase()));

  return (
    <AppShell>
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold">Monthly Table</h1>
          <p className="text-muted-foreground mt-1">Edit any cell — totals recalculate instantly.</p>
        </div>
        <div className="relative">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search month…" className="pl-9 w-56" />
        </div>
      </div>

      <Card className="card-elevated overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-secondary/60 sticky top-0 z-10">
              <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                <th className="text-left px-3 py-3 font-semibold sticky left-0 bg-secondary/60 z-20">Month</th>
                <th className="text-right px-3 py-3 font-semibold">Income</th>
                {CATEGORIES.map((c) => (
                  <th key={c.key} className="text-right px-2 py-3 font-semibold whitespace-nowrap">{c.label}</th>
                ))}
                <th className="text-right px-3 py-3 font-semibold">Total</th>
                <th className="text-right px-3 py-3 font-semibold">Savings</th>
                <th className="text-right px-3 py-3 font-semibold">%</th>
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

              {/* Total */}
              <tr className="border-t-2 border-primary/30 bg-primary/5 font-semibold">
                <td className="px-3 py-3 sticky left-0 bg-primary/10">Total Year</td>
                <td className="text-right px-3 py-3 tabular-nums">{fmtINR(t.income)}</td>
                {CATEGORIES.map((c) => (
                  <td key={c.key} className="text-right px-2 py-3 tabular-nums">{fmtINR(t.byCategory[c.key])}</td>
                ))}
                <td className="text-right px-3 py-3 tabular-nums">{fmtINR(t.expenses)}</td>
                <td className={`text-right px-3 py-3 tabular-nums ${t.savings >= 0 ? "text-success" : "text-destructive"}`}>{fmtINR(t.savings)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{t.pct.toFixed(1)}%</td>
                <td />
              </tr>
              {/* Average */}
              <tr className="bg-muted/40 text-muted-foreground">
                <td className="px-3 py-3 sticky left-0 bg-muted/60 font-medium">Average / Month</td>
                <td className="text-right px-3 py-3 tabular-nums">{fmtINR(t.income / 12)}</td>
                {CATEGORIES.map((c) => (
                  <td key={c.key} className="text-right px-2 py-3 tabular-nums">{fmtINR(t.byCategory[c.key] / 12)}</td>
                ))}
                <td className="text-right px-3 py-3 tabular-nums">{fmtINR(t.expenses / 12)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{fmtINR(t.savings / 12)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{t.pct.toFixed(1)}%</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-4 text-xs text-muted-foreground flex flex-wrap items-center gap-4">
        <span className="flex items-center gap-2"><span className="size-3 rounded bg-warning/40 border border-warning" /> Highest-expense month</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded bg-success/20 border border-success" /> Positive savings</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded bg-destructive/20 border border-destructive" /> Overspending</span>
      </div>
    </AppShell>
  );
}

function MonthRow({ m, idx, row, total, sav, pct, isHi }: {
  m: Month; idx: number; row: ReturnType<typeof useYear>[Month]; total: number; sav: number; pct: number; isHi: boolean;
}) {
  const [notesOpen, setNotesOpen] = useState(false);
  const savColor = sav >= 0 ? "text-success" : "text-destructive";
  const rowBg = isHi ? "bg-warning/10" : "hover:bg-secondary/40";

  return (
    <>
      <tr className={`border-b border-border transition-colors ${rowBg}`}>
        <td className="px-3 py-2 sticky left-0 bg-inherit font-medium whitespace-nowrap">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-5">{String(idx + 1).padStart(2, "0")}</span>
            {m}
          </div>
        </td>
        <td className="px-2 py-1">
          <NumCell value={row.income} onChange={(n) => store.update(m, "income", n)} />
        </td>
        {CATEGORIES.map((c) => (
          <td key={c.key} className="px-1 py-1">
            <NumCell value={row[c.key]} onChange={(n) => store.update(m, c.key, n)} />
          </td>
        ))}
        <td className="text-right px-3 py-2 tabular-nums font-medium">{fmtINR(total)}</td>
        <td className={`text-right px-3 py-2 tabular-nums font-medium ${savColor}`}>{fmtINR(sav)}</td>
        <td className="text-right px-3 py-2 tabular-nums">
          <div className="flex flex-col items-end gap-1 min-w-[70px]">
            <span className={`text-xs font-medium ${savColor}`}>{pct.toFixed(1)}%</span>
            <Progress value={Math.max(0, Math.min(100, pct))} className="h-1 w-16" />
          </div>
        </td>
        <td className="px-2 py-2">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost" size="icon" className="size-7"
              disabled={idx === 0}
              onClick={() => store.duplicatePrevious(m)}
              title="Duplicate previous month"
            >
              <Copy className="size-3.5" />
            </Button>
            <Button
              variant="ghost" size="icon" className="size-7"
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
