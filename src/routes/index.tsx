import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  CreditCard,
  Percent,
  PiggyBank,
  ReceiptText,
  Store,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { ElementType, ReactNode } from "react";
import {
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
import { Progress } from "@/components/ui/progress";

import { MONTHS } from "@/lib/constants/calendar";
import { useCategories } from "@/features/categories";
import { useTransactionInsights } from "@/features/transactions";

import { fmtINR } from "@/lib/currency";

export const Route = createFileRoute("/")({ component: Dashboard });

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

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: ElementType;
  label: string;
  value: string;
  sub?: string;
  accent: "primary" | "success" | "warning" | "destructive";
}) {
  const bg = {
    primary: "from-primary/15 to-primary/5 text-primary",
    success: "from-success/15 to-success/5 text-success",
    warning: "from-warning/20 to-warning/5 text-warning",
    destructive: "from-destructive/15 to-destructive/5 text-destructive",
  }[accent];
  return (
    <Card className="card-elevated p-5 hover:shadow-[var(--shadow-glow)] transition-shadow duration-300">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {label}
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-display font-bold tabular-nums">
            {value}
          </div>
          {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
        </div>
        <div className={`size-11 rounded-xl bg-gradient-to-br ${bg} grid place-items-center`}>
          <Icon className="size-5" />
        </div>
      </div>
    </Card>
  );
}

function InsightCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: ElementType;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <Card className="card-elevated p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-9 place-items-center rounded-lg bg-secondary text-primary">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="mt-1 truncate text-lg font-display font-bold tabular-nums">{value}</div>
          {sub && <div className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</div>}
        </div>
      </div>
    </Card>
  );
}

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

function trendText(label: string, value: number, percent: number) {
  if (!value) return `${label}: no change vs last month`;
  const direction = value > 0 ? "up" : "down";
  return `${label}: ${direction} ${fmtINR(Math.abs(value))} (${Math.abs(percent).toFixed(1)}%)`;
}


function Dashboard() {

  const {
    insights,
    monthlySummary,
  } = useTransactionInsights();;

  const { data: categories = [] } = useCategories();

  const monthlyData = Object.values(monthlySummary).map((row) => ({
    month: MONTHS.find(
      (m) => monthlySummary[m] === row,
    )?.slice(0, 3) ?? "",
    Income: row.income,
    Expenses: row.totalExpenses,
    Savings: row.savings,
  }));

  const totalIncome = insights.totalIncome;

  const totalExpenses = insights.totalExpenses;

  const totalSavings = insights.netSavings;

  const savingsRate = insights.savingsRate;

  const byCategory: Record<string, number> = {};

  categories.forEach((c) => {
    byCategory[c.id] = 0;
  });

  Object.values(monthlySummary).forEach((row) => {
  Object.entries(row.categories).forEach(([id, amount]) => {
    byCategory[id] =
      (byCategory[id] ?? 0) + Number(amount);
  });
});

  const pieData = categories
    .map((category) => ({
      name: category.name,
      value: byCategory[category.id] ?? 0,
    }))
    .filter((row) => row.value > 0);

  const tooltipStyle = {
    background: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 12,
    fontSize: 12,
  };

  const hasTransactions = insights.transactionCount > 0;

  return (
    <AppShell>
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Your yearly financial overview at a glance.</p>
        </div>
        <Link
          to="/table"
          className="text-sm text-primary font-medium hover:underline flex items-center gap-1"
        >
          Open monthly summary <ArrowRight className="size-4" />
        </Link>
      </div>

      {!hasTransactions ? (
        <Card className="card-elevated p-6 mb-6 text-center">
          <div className="mx-auto max-w-2xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
              <Wallet className="size-8" />
            </div>
            <h2 className="text-2xl font-display font-semibold">Track your first expense</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              ExpenseFlow helps you see where your money goes, plan for savings, and compare monthly spending.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:justify-center">
              <QuickAddExpenseDialog triggerLabel="Add First Expense" />
              <ImportExcelButton label="Import Excel" />
            </div>
          </div>
        </Card>
      ) : null}

      {hasTransactions ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              icon={Wallet}
              label="Total Income"
              value={fmtINR(totalIncome)}
              sub={trendText("Income", insights.incomeTrend.value, insights.incomeTrend.percent)}
              accent="primary"
            />
            <StatCard
              icon={TrendingDown}
              label="Total Expenses"
              value={fmtINR(totalExpenses)}
              sub={trendText("Expenses", insights.expenseTrend.value, insights.expenseTrend.percent)}
              accent="destructive"
            />
            <StatCard
              icon={PiggyBank}
              label="Total Savings"
              value={fmtINR(totalSavings)}
              sub={trendText("Savings", insights.savingsTrend.value, insights.savingsTrend.percent)}
              accent={totalSavings >= 0 ? "success" : "destructive"} />
            <StatCard
              icon={Percent}
              label="Savings Rate"
              value={`${savingsRate.toFixed(1)}%`}
              sub={`Highest savings: ${insights.highestSavingsMonths[0]?.month ?? "None"}`}
              accent="success"
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <InsightCard
              icon={CalendarDays}
              label="Avg Daily Spend"
              value={fmtINR(insights.averageDailySpending)}
              sub={`${insights.expenseTransactionCount} expense transactions`}
            />
            <InsightCard
              icon={ReceiptText}
              label="Avg Transaction"
              value={fmtINR(insights.averageTransactionValue)}
              sub={`${insights.transactionCount} total records`}
            />
            <InsightCard
              icon={Store}
              label="Top Merchant"
              value={insights.topMerchants[0]?.label ?? "None"}
              sub={insights.topMerchants[0] ? fmtINR(insights.topMerchants[0].value) : undefined}
            />
            <InsightCard
              icon={CreditCard}
              label="Top Payment"
              value={insights.paymentMethods[0]?.label ?? "None"}
              sub={
                insights.paymentMethods[0]
                  ? `${insights.paymentMethods[0].share.toFixed(1)}% of expenses`
                  : undefined
              }
            />
          </div>

          <Card className="card-elevated p-5 mb-6 gradient-hero">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="text-sm font-medium text-muted-foreground">
                  Progress toward 30% savings goal
                </div>
                <div className="text-2xl font-display font-bold mt-1">
                  {Math.max(0, savingsRate).toFixed(1)}
                  <span className="text-sm font-normal text-muted-foreground">/ 30%</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-success font-medium">
                <TrendingUp className="size-4" /> Keep it up
              </div>
            </div>
            <Progress value={Math.min(100, Math.max(0, (savingsRate / 30) * 100))} className="mt-3 h-2" />
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            <ChartCard
              title="Monthly Income vs Expenses"
              subtitle="Bar comparison across the year"
              className="lg:col-span-2"
            >
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0.01 240)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v / 1000}k`}
                  />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtINR(v as number)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Income" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Expenses" fill="var(--color-chart-6)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Expense Distribution" subtitle="By category, full year">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtINR(v as number)} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <ChartCard title="Savings Trend" subtitle="How your monthly savings evolve">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0.01 240)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v / 1000}k`}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtINR(v as number)} />
                <Line
                  type="monotone"
                  dataKey="Savings"
                  stroke="var(--color-chart-2)"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "var(--color-chart-2)" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <p className="text-xs text-muted-foreground mt-6 text-center">
            {MONTHS.length} months • Derived from transaction data
          </p>
        </>
      ) : null}
    </AppShell>
  );
}
