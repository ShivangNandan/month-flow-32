import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CATEGORIES, useYear } from "@/lib/expense-store";
import { categoryStats, fmtINR, yearTotals } from "@/lib/expense-utils";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/categories")({ component: CategoriesPage });

function CategoriesPage() {
  const year = useYear();
  const t = yearTotals(year);
  const [sortDesc, setSortDesc] = useState(true);

  const stats = useMemo(() =>
    CATEGORIES.map((c) => ({ ...c, ...categoryStats(year, c.key) })),
    [year],
  );

  const grandTotal = t.expenses || 1;
  const ranked = [...stats].sort((a, b) => sortDesc ? b.total - a.total : a.total - b.total);

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-display font-bold">Category Summary</h1>
        <p className="text-muted-foreground mt-1">See how each spending category performed this year.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => {
          const share = (s.total / grandTotal) * 100;
          return (
            <Card key={s.key} className="card-elevated p-5 hover:shadow-[var(--shadow-glow)] transition-all duration-300 hover:-translate-y-0.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display font-semibold text-sm leading-tight">{s.label}</h3>
                <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">{share.toFixed(1)}%</span>
              </div>
              <div className="mt-3 text-2xl font-display font-bold tabular-nums">{fmtINR(s.total)}</div>
              <Progress value={share} className="h-1.5 mt-2" />
              <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-muted-foreground">Average</div>
                  <div className="font-medium tabular-nums mt-0.5">{fmtINR(s.avg)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">High</div>
                  <div className="font-medium tabular-nums mt-0.5 text-destructive">{fmtINR(s.highest.value)}</div>
                  <div className="text-[10px] text-muted-foreground">{s.highest.month.slice(0,3)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Low</div>
                  <div className="font-medium tabular-nums mt-0.5 text-success">{fmtINR(s.lowest.value)}</div>
                  <div className="text-[10px] text-muted-foreground">{typeof s.lowest.month === "string" ? s.lowest.month.slice(0,3) : "—"}</div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="card-elevated overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-lg">Category Ranking</h3>
            <p className="text-xs text-muted-foreground">Sorted by total spending</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setSortDesc((v) => !v)}>
            <ArrowUpDown className="size-4 mr-2" /> {sortDesc ? "Highest first" : "Lowest first"}
          </Button>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="text-left px-4 py-3">#</th>
              <th className="text-left px-4 py-3">Category</th>
              <th className="text-right px-4 py-3">Total</th>
              <th className="text-right px-4 py-3">Avg / month</th>
              <th className="text-right px-4 py-3">Highest month</th>
              <th className="text-right px-4 py-3">Share</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((s, i) => (
              <tr key={s.key} className="border-t border-border hover:bg-secondary/30 transition-colors">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</td>
                <td className="px-4 py-3 font-medium">{s.label}</td>
                <td className="text-right px-4 py-3 tabular-nums font-semibold">{fmtINR(s.total)}</td>
                <td className="text-right px-4 py-3 tabular-nums">{fmtINR(s.avg)}</td>
                <td className="text-right px-4 py-3 text-xs">
                  <span className="tabular-nums">{fmtINR(s.highest.value)}</span>
                  <span className="text-muted-foreground ml-1">({s.highest.month.slice(0,3)})</span>
                </td>
                <td className="text-right px-4 py-3 tabular-nums text-muted-foreground">{((s.total / grandTotal) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </AppShell>
  );
}
