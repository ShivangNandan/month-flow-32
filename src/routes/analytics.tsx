import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { CATEGORIES, MONTHS, useYear } from "@/lib/expense-store";
import { categoryStats, fmtINR, highestExpenseMonth, lowestExpenseMonth, yearTotals } from "@/lib/expense-utils";
import { Card } from "@/components/ui/card";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";
import { TrendingDown, TrendingUp, Flame, Snowflake } from "lucide-react";

export const Route = createFileRoute("/analytics")({ component: AnalyticsPage });

const CHART_COLORS = ["#3b82f6","#10b981","#06b6d4","#f59e0b","#a855f7","#ef4444","#14b8a6","#8b5cf6","#f97316","#ec4899","#22c55e","#6366f1","#eab308"];

function ChartCard({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={`card-elevated p-5 ${className}`}>
      <div className="mb-4">
        <h3 className="font-display font-semibold text-lg">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </Card>
  );
}

function AnalyticsPage() {
  const year = useYear();
  const t = useMemo(() => yearTotals(year), [year]);
  const hi = highestExpenseMonth(year);
  const lo = lowestExpenseMonth(year);
  const avgExpense = t.expenses / 12;

  const monthlyData = t.monthly.map((m) => ({
    month: m.month.slice(0, 3), Income: m.income, Expenses: m.expenses, Savings: m.savings,
  }));

  const categoryData = CATEGORIES.map((c) => ({ name: c.label.split(" / ")[0], value: t.byCategory[c.key] }))
    .filter((d) => d.value > 0);

  const topCategories = [...CATEGORIES]
    .map((c) => ({ ...c, total: t.byCategory[c.key] }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  // Heatmap data: rows = categories, cols = months
  const maxCell = Math.max(1, ...CATEGORIES.flatMap((c) => MONTHS.map((m) => year[m][c.key])));

  const tooltipStyle = { background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 } as any;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-display font-bold">Analytics</h1>
        <p className="text-muted-foreground mt-1">Deep dive into spending patterns and trends.</p>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="card-elevated p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><TrendingDown className="size-3.5" /> Avg / Month</div>
          <div className="text-2xl font-display font-bold mt-2 tabular-nums">{fmtINR(avgExpense)}</div>
        </Card>
        <Card className="card-elevated p-4 border-destructive/30">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-destructive"><Flame className="size-3.5" /> Highest Month</div>
          <div className="text-2xl font-display font-bold mt-2 tabular-nums">{fmtINR(hi.expenses)}</div>
          <div className="text-xs text-muted-foreground">{hi.month}</div>
        </Card>
        <Card className="card-elevated p-4 border-success/30">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-success"><Snowflake className="size-3.5" /> Lowest Month</div>
          <div className="text-2xl font-display font-bold mt-2 tabular-nums">{fmtINR(lo.expenses)}</div>
          <div className="text-xs text-muted-foreground">{lo.month}</div>
        </Card>
        <Card className="card-elevated p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><TrendingUp className="size-3.5" /> Savings Rate</div>
          <div className="text-2xl font-display font-bold mt-2 tabular-nums">{t.pct.toFixed(1)}%</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <ChartCard title="Monthly Expense Trend">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-chart-6)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="var(--color-chart-6)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.01 240)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v/1000}k`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => fmtINR(v as number)} />
              <Area type="monotone" dataKey="Expenses" stroke="var(--color-chart-6)" strokeWidth={2.5} fill="url(#expGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Income Trend">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.01 240)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v/1000}k`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => fmtINR(v as number)} />
              <Area type="monotone" dataKey="Income" stroke="var(--color-chart-1)" strokeWidth={2.5} fill="url(#incGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Savings Trend">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.01 240)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v/1000}k`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => fmtINR(v as number)} />
              <Line type="monotone" dataKey="Savings" stroke="var(--color-chart-2)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Expense Categories (Pie)">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={100} paddingAngle={2}>
                {categoryData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => fmtINR(v as number)} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Category Comparison" subtitle="Total spend across all categories" className="mb-4">
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={CATEGORIES.map((c) => ({ name: c.label.split(" / ")[0], value: t.byCategory[c.key] }))}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.01 240)" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-25} textAnchor="end" height={80} />
            <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v/1000}k`} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => fmtINR(v as number)} />
            <Bar dataKey="value" radius={[6,6,0,0]}>
              {CATEGORIES.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="Monthly Heatmap" subtitle="Intensity by category × month" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="text-xs">
              <thead>
                <tr>
                  <th className="text-left px-2 py-1"></th>
                  {MONTHS.map((m) => <th key={m} className="text-center px-1 py-1 font-medium text-muted-foreground w-10">{m.slice(0,3)}</th>)}
                </tr>
              </thead>
              <tbody>
                {CATEGORIES.map((c) => {
                  const vals = categoryStats(year, c.key).vals;
                  const catMax = Math.max(1, ...vals.map((v) => v.value));
                  return (
                    <tr key={c.key}>
                      <td className="px-2 py-1 whitespace-nowrap text-muted-foreground pr-3">{c.label.split(" / ")[0]}</td>
                      {vals.map((v) => {
                        const intensity = v.value / catMax;
                        const globalIntensity = v.value / maxCell;
                        return (
                          <td key={v.month} className="p-0.5">
                            <div
                              className="h-8 rounded-md border border-border/50 grid place-items-center text-[10px] tabular-nums font-medium transition-transform hover:scale-110"
                              style={{
                                background: v.value === 0
                                  ? "transparent"
                                  : `color-mix(in oklab, var(--color-chart-1) ${20 + intensity * 70}%, transparent)`,
                                color: intensity > 0.6 ? "white" : undefined,
                              }}
                              title={`${c.label} · ${v.month}: ${fmtINR(v.value)}`}
                            >
                              {v.value > 0 && globalIntensity > 0.15 ? Math.round(v.value / 1000) + "k" : ""}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard title="Top 5 Spending Categories">
          <div className="space-y-3">
            {topCategories.map((c, i) => {
              const share = t.expenses ? (c.total / t.expenses) * 100 : 0;
              return (
                <div key={c.key}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className="size-6 rounded-md grid place-items-center text-[10px] font-bold text-white" style={{ background: CHART_COLORS[i] }}>
                        {i + 1}
                      </span>
                      <span className="font-medium">{c.label.split(" / ")[0]}</span>
                    </span>
                    <span className="tabular-nums font-semibold">{fmtINR(c.total)}</span>
                  </div>
                  <div className="mt-1.5 h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${share}%`, background: CHART_COLORS[i] }} />
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{share.toFixed(1)}% of total</div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>
    </AppShell>
  );
}
