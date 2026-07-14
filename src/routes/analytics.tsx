import { createFileRoute } from "@tanstack/react-router";
import {
    Activity,
    ArrowDownRight,
    ArrowUpRight,
    CalendarDays,
    Flame,
    ReceiptText,
    Snowflake,
    Store,
    TrendingDown,
    TrendingUp
} from "lucide-react";
import type { ElementType, ReactNode } from "react";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { AppShell } from "@/components/AppShell";
import { ImportExcelButton } from "@/components/ImportExcelButton";
import { QuickAddExpenseDialog } from "@/components/QuickAddExpenseDialog";
import { Card } from "@/components/ui/card";
import { useTransactionInsights } from "@/features/transactions";
import { CATEGORIES, MONTHS, useYear } from "@/lib/expense-store";
import {
    categoryStats,
    fmtINR,
    highestExpenseMonth,
    lowestExpenseMonth,
    yearTotals,
} from "@/lib/expense-utils";

export const Route = createFileRoute("/analytics")({ component: AnalyticsPage });

const CHART_COLORS = [
  "#3b82f6",
  "#10b981",
  "#06b6d4",
  "#f59e0b",
  "#a855f7",
  "#ef4444",
  "#14b8a6",
  "#8b5cf6",
  "#f97316",
  "#ec4899",
  "#22c55e",
  "#6366f1",
  "#eab308",
];

function ChartCard({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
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

function MetricCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = "default",
}: {
  icon: ElementType;
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "success" | "destructive";
}) {
  const toneClass = {
    default: "text-muted-foreground",
    success: "text-success",
    destructive: "text-destructive",
  }[tone];

  return (
    <Card className="card-elevated p-4">
      <div className={`flex items-center gap-2 text-xs uppercase tracking-wider ${toneClass}`}>
        <Icon className="size-3.5" /> {label}
      </div>
      <div className="text-2xl font-display font-bold mt-2 tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </Card>
  );
}

function RankedList({
  rows,
  valueLabel = "of total",
}: {
  rows: Array<{ label: string; value: number; share: number; count?: number }>;
  valueLabel?: string;
}) {
  if (!rows.length) {
    return <div className="text-sm text-muted-foreground">No transaction data yet.</div>;
  }

  return (
    <div className="space-y-3">
      {rows.map((row, index) => (
        <div key={row.label}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="grid size-6 place-items-center rounded-md text-[10px] font-bold text-white"
                style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
              >
                {index + 1}
              </span>
              <span className="truncate font-medium">{row.label}</span>
            </span>
            <span className="tabular-nums font-semibold">{fmtINR(row.value)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, row.share)}%`,
                background: CHART_COLORS[index % CHART_COLORS.length],
              }}
            />
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            {row.share.toFixed(1)}% {valueLabel}
            {typeof row.count === "number" ? ` - ${row.count} transactions` : ""}
          </div>
        </div>
      ))}
    </div>
  );
}

function AnalyticsPage() {
  const year = useYear();
  const { insights } = useTransactionInsights();
  const t = yearTotals(year);
  const hi = highestExpenseMonth(year);
  const lo = lowestExpenseMonth(year);
  const avgExpense = t.expenses / 12;

  const monthlyData = insights.monthly.map((m) => ({
    month: m.month.slice(0, 3),
    Income: m.income,
    Expenses: m.expenses,
    Savings: m.savings,
    "Cash Flow": m.cashFlow,
  }));

  const categoryData = CATEGORIES.map((c) => ({
    name: c.label.split(" / ")[0],
    value: t.byCategory[c.key],
  })).filter((d) => d.value > 0);

  const topCategories = [...CATEGORIES]
    .map((c) => ({ ...c, total: t.byCategory[c.key] }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const maxCell = Math.max(1, ...CATEGORIES.flatMap((c) => MONTHS.map((m) => year[m][c.key])));

  const tooltipStyle = {
    background: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 12,
    fontSize: 12,
  };

  const hasTransactions = insights.transactionCount > 0;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-display font-bold">Analytics</h1>
        <p className="text-muted-foreground mt-1">Deep dive into spending patterns and trends.</p>
      </div>

      {!hasTransactions ? (
        <Card className="card-elevated p-6 mb-6 text-center">
          <div className="mx-auto max-w-2xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
              <BarChart className="size-8" />
            </div>
            <h2 className="text-2xl font-display font-semibold">Analytics come alive with your spending</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Add your first expense or import Excel to see trends, category breakdowns, and savings insights.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:justify-center">
              <QuickAddExpenseDialog triggerLabel="Add First Expense" />
              <ImportExcelButton label="Import Excel" />
            </div>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <MetricCard icon={TrendingDown} label="Avg / Month" value={fmtINR(avgExpense)} />
            <MetricCard
          icon={Flame}
          label="Highest Month"
          value={fmtINR(hi.expenses)}
          sub={hi.month}
          tone="destructive"
        />
        <MetricCard
          icon={Snowflake}
          label="Lowest Month"
          value={fmtINR(lo.expenses)}
          sub={lo.month}
          tone="success"
        />
        <MetricCard
          icon={TrendingUp}
          label="Savings Rate"
          value={`${t.pct.toFixed(1)}%`}
          sub={`${fmtINR(t.savings)} net savings`}
          tone={t.savings >= 0 ? "success" : "destructive"}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCard
          icon={CalendarDays}
          label="Highest Day"
          value={fmtINR(insights.highestSpendingDay?.value ?? 0)}
          sub={insights.highestSpendingDay?.label ?? "No expenses"}
        />
        <MetricCard
          icon={Activity}
          label="Highest Week"
          value={fmtINR(insights.highestSpendingWeek?.value ?? 0)}
          sub={
            insights.highestSpendingWeek
              ? `Week of ${insights.highestSpendingWeek.label}`
              : "No expenses"
          }
        />
        <MetricCard
          icon={ReceiptText}
          label="Largest Expense"
          value={fmtINR(insights.highestExpense?.amount ?? 0)}
          sub={insights.highestExpense?.merchant ?? "No expenses"}
        />
        <MetricCard
          icon={Store}
          label="Spending Streak"
          value={`${insights.spendingStreakDays} day${insights.spendingStreakDays === 1 ? "" : "s"}`}
          sub={insights.mostFrequentMerchant?.label ?? "No merchant pattern yet"}
        />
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
              <YAxis
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${Number(v) / 1000}k`}
              />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtINR(Number(v))} />
              <Area
                type="monotone"
                dataKey="Expenses"
                stroke="var(--color-chart-6)"
                strokeWidth={2.5}
                fill="url(#expGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly Cash Flow" subtitle="Income minus expenses by month">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.01 240)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${Number(v) / 1000}k`}
              />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtINR(Number(v))} />
              <Bar dataKey="Cash Flow" radius={[6, 6, 0, 0]}>
                {monthlyData.map((row) => (
                  <Cell
                    key={row.month}
                    fill={row["Cash Flow"] >= 0 ? "var(--color-chart-2)" : "var(--color-chart-6)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Savings Trend">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.01 240)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${Number(v) / 1000}k`}
              />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtINR(Number(v))} />
              <Line
                type="monotone"
                dataKey="Savings"
                stroke="var(--color-chart-2)"
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Payment Method Distribution">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={insights.paymentMethods}
                dataKey="value"
                nameKey="label"
                innerRadius={50}
                outerRadius={100}
                paddingAngle={2}
              >
                {insights.paymentMethods.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtINR(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        title="Category Comparison"
        subtitle="Total spend across all categories"
        className="mb-4"
      >
        <ResponsiveContainer width="100%" height={320}>
          <BarChart
            data={CATEGORIES.map((c) => ({
              name: c.label.split(" / ")[0],
              value: t.byCategory[c.key],
            }))}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.01 240)" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              interval={0}
              angle={-25}
              textAnchor="end"
              height={80}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${Number(v) / 1000}k`}
            />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtINR(Number(v))} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]}>
              {CATEGORIES.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <ChartCard
          title="Monthly Heatmap"
          subtitle="Intensity by category and month"
          className="lg:col-span-2"
        >
          <div className="overflow-x-auto">
            <table className="text-xs">
              <thead>
                <tr>
                  <th className="text-left px-2 py-1"></th>
                  {MONTHS.map((m) => (
                    <th
                      key={m}
                      className="text-center px-1 py-1 font-medium text-muted-foreground w-10"
                    >
                      {m.slice(0, 3)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CATEGORIES.map((c) => {
                  const vals = categoryStats(year, c.key).vals;
                  const catMax = Math.max(1, ...vals.map((v) => v.value));
                  return (
                    <tr key={c.key}>
                      <td className="px-2 py-1 whitespace-nowrap text-muted-foreground pr-3">
                        {c.label.split(" / ")[0]}
                      </td>
                      {vals.map((v) => {
                        const intensity = v.value / catMax;
                        const globalIntensity = v.value / maxCell;
                        return (
                          <td key={v.month} className="p-0.5">
                            <div
                              className="h-8 rounded-md border border-border/50 grid place-items-center text-[10px] tabular-nums font-medium transition-transform hover:scale-110"
                              style={{
                                background:
                                  v.value === 0
                                    ? "transparent"
                                    : `color-mix(in oklab, var(--color-chart-1) ${
                                        20 + intensity * 70
                                      }%, transparent)`,
                                color: intensity > 0.6 ? "white" : undefined,
                              }}
                              title={`${c.label} - ${v.month}: ${fmtINR(v.value)}`}
                            >
                              {v.value > 0 && globalIntensity > 0.15
                                ? `${Math.round(v.value / 1000)}k`
                                : ""}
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
                      <span
                        className="size-6 rounded-md grid place-items-center text-[10px] font-bold text-white"
                        style={{ background: CHART_COLORS[i] }}
                      >
                        {i + 1}
                      </span>
                      <span className="font-medium">{c.label.split(" / ")[0]}</span>
                    </span>
                    <span className="tabular-nums font-semibold">{fmtINR(c.total)}</span>
                  </div>
                  <div className="mt-1.5 h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${share}%`, background: CHART_COLORS[i] }}
                    />
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    {share.toFixed(1)}% of total
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="Top Merchants">
          <RankedList rows={insights.topMerchants} />
        </ChartCard>

        <ChartCard title="Category Movement" subtitle="Current month vs previous month">
          <div className="space-y-3">
            {insights.categoryGrowth.length ? (
              insights.categoryGrowth.map((item) => {
                const increased = item.change > 0;
                const Icon = increased ? ArrowUpRight : ArrowDownRight;
                return (
                  <div key={item.label} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{item.label.split(" / ")[0]}</div>
                      <div className="text-xs text-muted-foreground">
                        {fmtINR(item.previous)} to {fmtINR(item.current)}
                      </div>
                    </div>
                    <div className={increased ? "text-destructive" : "text-success"}>
                      <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                        <Icon className="size-4" />
                        {fmtINR(Math.abs(item.change))}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-sm text-muted-foreground">No category movement yet.</div>
            )}
          </div>
        </ChartCard>

        <ChartCard title="Largest Transactions">
          <div className="space-y-3">
            {insights.largestTransactions.length ? (
              insights.largestTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{transaction.merchant}</div>
                    <div className="text-xs text-muted-foreground">
                      {transaction.date} - {transaction.category}
                    </div>
                  </div>
                  <div className="tabular-nums font-semibold">{fmtINR(transaction.amount)}</div>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground">No expense transactions yet.</div>
            )}
          </div>
        </ChartCard>

        <ChartCard title="Payment Methods">
          <RankedList rows={insights.paymentMethods} />
        </ChartCard>

        <ChartCard title="Frequent Patterns">
          <div className="space-y-4 text-sm">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Most Used Category
              </div>
              <div className="mt-1 font-semibold">
                {insights.mostFrequentCategory?.label ?? "None"}
              </div>
              <div className="text-xs text-muted-foreground">
                {insights.mostFrequentCategory?.count ?? 0} transactions
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Most Used Merchant
              </div>
              <div className="mt-1 font-semibold">
                {insights.mostFrequentMerchant?.label ?? "None"}
              </div>
              <div className="text-xs text-muted-foreground">
                {insights.mostFrequentMerchant?.count ?? 0} transactions
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Highest Savings Months
              </div>
              <div className="mt-1 space-y-1">
                {insights.highestSavingsMonths.map((month) => (
                  <div key={month.month} className="flex justify-between gap-3">
                    <span>{month.month}</span>
                    <span className="tabular-nums font-semibold">{fmtINR(month.savings)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ChartCard>

        <ChartCard title="Unusual Expenses">
          <div className="space-y-3">
            {insights.unusualExpenses.length ? (
              insights.unusualExpenses.map((expense) => (
                <div key={expense.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{expense.merchant}</div>
                    <div className="text-xs text-muted-foreground">
                      {expense.multipleOfAverage.toFixed(1)}x average - {expense.date}
                    </div>
                  </div>
                  <div className="tabular-nums font-semibold">{fmtINR(expense.amount)}</div>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground">No unusual expenses detected.</div>
            )}
          </div>
        </ChartCard>
      </div>
        </>
      )}
    </AppShell>
  );
}
