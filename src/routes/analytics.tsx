
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ReceiptText,
  Store,
  TrendingDown,
  TrendingUp
} from "lucide-react";
import type { ElementType, ReactNode } from "react";
import { useMemo } from "react";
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

import { useCategories } from "@/features/categories";

import { MONTHS } from "@/lib/constants/calendar";

import { fmtINR } from "@/lib/currency";

import { useTransactionInsights } from "@/features/transactions";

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
    <div className="space-y-4">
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
  const {
    insights,
    monthlySummary,
  } = useTransactionInsights();

  const {
    data: categories = [],
  } = useCategories();

  const totals = useMemo<{
    income: number;
    expenses: number;
    savings: number;
    pct: number;
    byCategory: Record<string, number>;
  }>(() => {

    const byCategory: Record<
      string,
      number
    > = {};

    let income = 0;

    let expenses = 0;

    let savings = 0;

    Object.values(monthlySummary).forEach(
      (month) => {
        income += month.income;

        expenses += month.totalExpenses;

        savings += month.savings;

        Object.entries(
          month.categories,
        ).forEach(([id, value]) => {
          byCategory[id] =
            (byCategory[id] ?? 0) +
            Number(value);
        });
      },
    );

    return {
      income,
      expenses,
      savings,

      pct:
        income === 0
          ? 0
          : (savings / income) * 100,

      byCategory,
    };
  }, [monthlySummary]);

  const avgExpense =
    totals.expenses / 12;

  const months = Object.values(monthlySummary);

  const highestExpenseMonth =
    months.length > 0
      ? months.reduce((a, b) =>
        b.totalExpenses > a.totalExpenses
          ? b
          : a,
      )
      : null;

  const lowestExpenseMonth =
    months.length > 0
      ? months.reduce((a, b) =>
        b.totalExpenses < a.totalExpenses
          ? b
          : a,
      )
      : null;





  const monthlyData = insights.monthly.map((m) => ({
    month: m.month.slice(0, 3),
    Income: m.income,
    Expenses: m.expenses,
    Savings: m.savings,
    "Cash Flow": m.cashFlow,
  }));

  const categoryData =
    categories
      .map((category) => ({
        id: category.id,

        name: category.name,

        value:
          totals.byCategory[
          category.id
          ] ?? 0,
      }))
      .filter(
        (item) => item.value > 0,
      );


  const topCategories =
    [...categories]
      .map((category) => ({
        ...category,

        total:
          totals.byCategory[
          category.id
          ] ?? 0,
      }))
      .sort(
        (a, b) =>
          b.total - a.total,
      )
      .slice(0, 5);


  const maxCell =
    Math.max(
      1,

      ...Object.values(
        monthlySummary,
      ).flatMap((month) =>
        Object.values(
          month.categories,
        ).map(Number),
      ),
    );


  const heatmapData = [...categories]
    .sort((a, b) =>
      a.name.localeCompare(b.name),
    )
    .map((category) => {

      const values = MONTHS.map(
        (month) => {

          const row =
            monthlySummary[month];

          return {
            month,
            value: Number(
              row?.categories[
              category.id
              ] ?? 0,
            ),
          };

        },
      );

      return {
        id: category.id,
        name: category.name,
        values,
      };

    });


  const tooltipStyle = {
    background: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 12,
    fontSize: 12,
  };

  const hasTransactions = insights.transactionCount > 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-display font-bold">
          Analytics Dashboard
        </h1>

        <p className="mt-2 max-w-3xl text-muted-foreground">
          Explore spending trends, savings, categories and financial behaviour across your transactions.
        </p>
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
          {/* ================= Financial Overview ================= */}

          <div className="mb-8">
            <div className="mb-3">
              <h2 className="text-lg font-semibold">Financial Overview</h2>
              <p className="text-sm text-muted-foreground">
                Your overall financial performance for the selected year.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

              <MetricCard
                icon={TrendingUp}
                label="Total Income"
                value={fmtINR(totals.income)}
                sub={`${insights.transactionCount} transactions`} />

              <MetricCard
                icon={TrendingDown}
                label="Total Expenses"
                value={fmtINR(totals.expenses)}
                sub={`${insights.expenseTransactionCount} expenses`} tone="destructive"
              />

              <MetricCard
                icon={ArrowUpRight}
                label="Net Savings"
                value={fmtINR(totals.savings)}
                // sub={`${totals.pct.toFixed(1)}% savings rate`}
                sub={`${totals.pct.toFixed(1)}% of income`} tone={
                  totals.savings >= 0
                    ? "success"
                    : "destructive"
                }
              />

              <MetricCard
                icon={Activity}
                label="Average / Month"
                value={fmtINR(avgExpense)}
                sub={`${Math.round(insights.averageDailySpending)}/day`} />

            </div>
          </div>

          {/* ================= Spending Insights ================= */}

          <div className="mb-8">
            <div className="mb-3">
              <h2 className="text-lg font-semibold">Spending Insights</h2>
              <p className="text-sm text-muted-foreground">
                Highlights based on your transaction history.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

              <MetricCard
                icon={CalendarDays}
                label="Highest Spending Day"
                value={fmtINR(insights.highestSpendingDay?.value ?? 0)}
                sub={insights.highestSpendingDay?.label ?? "No data"}
                tone="destructive"
              />

              <MetricCard
                icon={Activity}
                label="Highest Spending Week"
                value={fmtINR(insights.highestSpendingWeek?.value ?? 0)}
                sub={
                  insights.highestSpendingWeek
                    ? `Week of ${insights.highestSpendingWeek.label}`
                    : "No data"
                }
                tone="destructive"
              />

              <MetricCard
                icon={ReceiptText}
                label="Largest Transaction"
                value={fmtINR(insights.highestExpense?.amount ?? 0)}
                sub={
                  insights.highestExpense
                    ? `${insights.highestExpense.merchant} • ${insights.highestExpense.category}`
                    : "No transactions"
                }
                tone="destructive"
              />

              <MetricCard
                icon={Store}
                label="Most Frequent Merchant"
                value={`${insights.mostFrequentMerchant?.count ?? 0} visits`}
                sub={insights.mostFrequentMerchant?.label ?? "No merchant data"}
              />

            </div>
          </div>

          {/* ================= Visual Analysis ================= */}

          <div className="mb-8">

            <div className="mb-3">
              <h2 className="text-lg font-semibold">
                Visual Analysis
              </h2>

              <p className="text-sm text-muted-foreground">
                Explore spending trends and cash flow throughout the year.
              </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <ChartCard title="Monthly Spending Trend">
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

              <ChartCard title="Payment Method Breakdown">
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

          </div>


          {/* ================= Category Intelligence ================= */}

          <div className="mb-8">

            <div className="mb-3">

              <h2 className="text-lg font-semibold">
                Category Intelligence
              </h2>

              <p className="text-sm text-muted-foreground">
                Discover where your money goes across different spending categories.
              </p>

            </div>


            <ChartCard
              title="Spending by Category"
              subtitle="Total spend across all categories"

            >
              <ResponsiveContainer width="100%" height={320}>
                <BarChart
                  data={categoryData}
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
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-4">
              <ChartCard
                title="Monthly Heatmap"
                subtitle="Intensity by category and month"
                className="lg:col-span-2"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border-separate border-spacing-1">
                    <thead>
                      <tr>
                        <th className="text-left px-2 py-1"></th>
                        {MONTHS.map((m) => (
                          <th
                            key={m}
                            className="w-10 rounded-md bg-muted/50 px-2 py-2 text-center text-[11px] font-medium text-muted-foreground"                          >
                            {m.slice(0, 3)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {heatmapData.map((category) => {
                        const catMax = Math.max(
                          1,
                          ...category.values.map((v) => v.value),
                        );

                        return (
                          <tr key={category.id}>
                            <td className="pr-4 text-sm font-medium whitespace-nowrap">

                              {category.name}
                            </td>

                            {category.values.map((v) => {
                              const intensity = v.value / catMax;
                              const globalIntensity = v.value / maxCell;

                              return (
                                <td
                                  key={v.month}
                                  className="p-0.5"
                                >
                                  <div
                                    className="grid h-8 place-items-center rounded-md border border-border/50 text-[10px] font-medium tabular-nums transition-transform hover:scale-110"
                                    style={{
                                      background:
                                        v.value === 0
                                          ? "transparent"
                                          : `color-mix(
                          in oklab,
                          var(--color-chart-1)
                          ${20 + intensity * 70}%,
                          transparent
                        )`,
                                      color:
                                        intensity > 0.6
                                          ? "white"
                                          : undefined,
                                    }}
                                    title={`${category.name} - ${v.month}: ${fmtINR(
                                      v.value,
                                    )}`}
                                  >
                                    {v.value > 0 &&
                                      globalIntensity > 0.15
                                      ? `${Math.round(
                                        v.value / 1000,
                                      )}k`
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

              <ChartCard
                title="Top Spending Categories"
                subtitle="Highest expense categories this year"
              >
                <div className="space-y-4">
                  {!topCategories.length && (

                    <div className="py-12 text-center text-sm text-muted-foreground">
                      No spending categories yet.
                    </div>

                  )}
                  {topCategories.map((category, i) => {

                    const share =
                      totals.expenses === 0
                        ? 0
                        : (category.total /
                          totals.expenses) *
                        100;
                    return (
                      <div key={category.id}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2">
                            <span
                              className="grid size-6 place-items-center rounded-md text-[10px] font-bold text-white"
                              style={{
                                background:
                                  CHART_COLORS[
                                  i % CHART_COLORS.length
                                  ],
                              }}
                            >
                              {i + 1}
                            </span>

                            <span className="font-medium">
                              {category.name}
                            </span>
                          </span>

                          <span className="font-semibold tabular-nums">
                            {fmtINR(category.total)}
                          </span>
                        </div>

                        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${share}%`,
                              background:
                                CHART_COLORS[
                                i % CHART_COLORS.length
                                ],
                            }}
                          />
                        </div>

                        <div className="mt-0.5 text-[10px] text-muted-foreground">
                          {share.toFixed(1)}% of total
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ChartCard>

            </div>

          </div>


          {/* ================= Behaviour & Patterns ================= */}

          <div className="mb-8">

            <div className="mb-3">

              <h2 className="text-lg font-semibold">
                Behaviour & Patterns
              </h2>

              <p className="text-sm text-muted-foreground">
                Discover your spending habits, merchants and unusual activity.
              </p>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

              <ChartCard
                title="Top Merchants"
                subtitle="Businesses where you spend the most"
              >
                <RankedList rows={insights.topMerchants} />

              </ChartCard>

              <ChartCard
                title="Category Movement"
                subtitle="Current month vs previous month"
              >

                <div className="space-y-4">


                  {insights.categoryGrowth.length ? (
                    insights.categoryGrowth.map((item) => {
                      const increased = item.change > 0;
                      const Icon = increased ? ArrowUpRight : ArrowDownRight;
                      return (
                        <div key={item.label} className="flex items-center justify-between rounded-lg border border-border p-3">
                          <div className="min-w-0">
                            <div className="truncate font-medium">{item.label}</div>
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
                <div className="space-y-4">
                  {insights.largestTransactions.length ? (
                    insights.largestTransactions.map((transaction) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between rounded-lg border border-border p-3"                      >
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

                {insights.paymentMethods.length ? (

                  <RankedList
                    rows={insights.paymentMethods}
                  />

                ) : (

                  <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
                    No payment methods recorded.
                  </div>

                )}

              </ChartCard>

              <ChartCard title="Spending Patterns">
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
                    <div className="mt-2 space-y-2">

                      {insights.highestSavingsMonths.length ? (

                        insights.highestSavingsMonths.map(
                          (month) => (

                            <div
                              key={month.month}
                              className="flex items-center justify-between rounded-lg border border-border p-2"
                            >
                              <span>
                                {month.month}
                              </span>

                              <span className="font-semibold tabular-nums">
                                {fmtINR(month.savings)}
                              </span>
                            </div>

                          ),
                        )

                      ) : (

                        <div className="text-sm text-muted-foreground">
                          No savings data available.
                        </div>

                      )}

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
          </div>
        </>
      )
      }
      </div>
    </AppShell >
  );
}
