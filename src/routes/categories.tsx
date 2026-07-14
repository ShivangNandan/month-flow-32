import { useMemo, useState } from "react";

import { createFileRoute } from "@tanstack/react-router";


import { AppShell } from "@/components/AppShell";




import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { AddCategoryDialog } from "@/features/categories";

import type { Category } from "@/features/categories";
import { useCategories } from "@/features/categories";

import {
  useTransactions,
} from "@/features/transactions";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";


import {
  useDeleteCategory,
  useUpdateCategory,
} from "@/features/categories";


export const Route = createFileRoute("/categories")({
  component: CategoriesPage,
});

type CategoryTab = "all" | "expense" | "income";

type CategoryStats = {
  category: Category;

  amount: number;

  transactions: number;

  lastUsed: string | null;
};

function fmtINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function CategoriesPage() {

  const [search, setSearch] = useState("");

  const [tab, setTab] =
    useState<CategoryTab>("all");

  const [openAdd, setOpenAdd] =
    useState(false);


  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);

  const [editedName, setEditedName] =
    useState("");



  const { data: categories = [] } =
    useCategories();

  const { data: transactions = [] } =
    useTransactions();

  const deleteCategory =
    useDeleteCategory();


  const updateCategory =
    useUpdateCategory();





  const stats = useMemo<CategoryStats[]>(() => {
    return categories.map((category) => {
      const rows = transactions.filter(
        (transaction) =>
          transaction.categoryId ===
          category.id &&
          !transaction.deletedAt,
      );

      const amount = rows.reduce(
        (sum, row) => sum + row.amount,
        0,
      );

      const last =
        rows.length === 0
          ? null
          : rows
            .slice()
            .sort(
              (a, b) =>
                new Date(
                  b.date,
                ).getTime() -
                new Date(
                  a.date,
                ).getTime(),
            )[0].date;

      return {
        category,
        amount,
        transactions: rows.length,
        lastUsed: last,
      };
    });
  }, [categories, transactions]);

  const filtered = useMemo(() => {
    return stats.filter((item) => {
      const matchesTab =
        tab === "all" ||
        item.category.type === tab;

      const matchesSearch =
        item.category.name
          .toLowerCase()
          .includes(
            search.toLowerCase(),
          );

      return (
        matchesTab &&
        matchesSearch
      );
    });
  }, [stats, search, tab]);

  const expenseCategories = categories.filter(
    (c) => c.type === "expense",
  );

  const incomeCategories = categories.filter(
    (c) => c.type === "income",
  );

  const totalTransactions =
    transactions.filter(
      (t) => !t.deletedAt,
    ).length;

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">

        {/* ================= Header ================= */}

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Categories
            </h1>

            <p className="mt-1 text-muted-foreground">
              Manage all your income and expense categories.
            </p>
          </div>

          <Button
            onClick={() => setOpenAdd(true)}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />

            Add Category
          </Button>

        </div>

        {/* ================= KPI Cards ================= */}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <Card className="rounded-2xl p-5">
            <div className="text-sm text-muted-foreground">
              Total Categories
            </div>

            <div className="mt-2 text-3xl font-bold">
              {categories.length}
            </div>
          </Card>

          <Card className="rounded-2xl p-5">
            <div className="text-sm text-muted-foreground">
              Expense Categories
            </div>

            <div className="mt-2 text-3xl font-bold text-red-500">
              {expenseCategories.length}
            </div>
          </Card>

          <Card className="rounded-2xl p-5">
            <div className="text-sm text-muted-foreground">
              Income Categories
            </div>

            <div className="mt-2 text-3xl font-bold text-green-600">
              {incomeCategories.length}
            </div>
          </Card>

          <Card className="rounded-2xl p-5">
            <div className="text-sm text-muted-foreground">
              Transactions
            </div>

            <div className="mt-2 text-3xl font-bold">
              {totalTransactions}
            </div>
          </Card>

        </div>

        {/* ================= Search + Filter ================= */}

        <Card className="rounded-2xl p-4">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div className="relative w-full lg:max-w-sm">

              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                placeholder="Search categories..."
                value={search}
                onChange={(e) =>
                  setSearch(
                    e.target.value,
                  )
                }
                className="pl-9"
              />

            </div>

            <div className="flex flex-wrap gap-2">

              <Button
                size="sm"
                variant={
                  tab === "all"
                    ? "default"
                    : "outline"
                }
                onClick={() =>
                  setTab("all")
                }
              >
                All
              </Button>

              <Button
                size="sm"
                variant={
                  tab === "expense"
                    ? "default"
                    : "outline"
                }
                onClick={() =>
                  setTab(
                    "expense",
                  )
                }
              >
                Expense
              </Button>

              <Button
                size="sm"
                variant={
                  tab === "income"
                    ? "default"
                    : "outline"
                }
                onClick={() =>
                  setTab(
                    "income",
                  )
                }
              >
                Income
              </Button>

            </div>

          </div>

        </Card>

        {/* ================= Categories ================= */}

        {filtered.length === 0 ? (
          <Card className="rounded-2xl p-12 text-center">
            <h3 className="text-xl font-semibold">
              No categories found
            </h3>

            <p className="mt-2 text-muted-foreground">
              Try another search or create a new category.
            </p>

            <Button
              className="mt-6 gap-2"
              onClick={() => setOpenAdd(true)}
            >
              <Plus className="h-4 w-4" />
              Add Category
            </Button>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <Card
                key={item.category.id}
                className="group rounded-2xl border transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg"
              >
                <div className="flex h-full flex-col p-5">

                  {/* Header */}

                  <div className="flex items-start justify-between">

                    <div className="min-w-0 flex-1">

                      <h3 className="truncate text-lg font-semibold">
                        {item.category.name}
                      </h3>

                      <div className="mt-2 flex items-center gap-2">

                        <Badge
                          variant={
                            item.category.type === "expense"
                              ? "destructive"
                              : "default"
                          }
                        >
                          {item.category.type}
                        </Badge>

                        <span className="text-xs text-muted-foreground">
                          {item.transactions} transaction
                          {item.transactions === 1 ? "" : "s"}
                        </span>

                      </div>

                    </div>

                  </div>

                  {/* Stats */}

                  <div className="mt-6 rounded-xl border bg-muted/30 p-4 space-y-3">

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Total Amount
                      </span>

                      <span className="font-semibold tabular-nums">
                        {fmtINR(item.amount)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Transactions
                      </span>

                      <span className="font-semibold">
                        {item.transactions}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Last Used
                      </span>

                      <span className="font-medium">
                        {item.lastUsed
                          ? new Date(
                            item.lastUsed,
                          ).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )
                          : "Never"}
                      </span>
                    </div>

                  </div>

                  <div className="mt-auto pt-6">

                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          setEditingCategory(item.category);

                          setEditedName(
                            item.category.name,
                          );
                        }}
                      >
                        <Pencil className="h-4 w-4" />

                        Edit
                      </Button>

                      <AlertDialog>

                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="flex-1"
                            disabled={item.category.isDefault}
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>

                        <AlertDialogContent>

                          <AlertDialogHeader>

                            <AlertDialogTitle>

                              Delete "{item.category.name}"?

                            </AlertDialogTitle>

                            <AlertDialogDescription>
                              This category will be archived and hidden from the app.

                              Existing transactions will remain unchanged to preserve your
                              financial history.

                              This action can be reversed directly from the database if needed.
                            </AlertDialogDescription>

                          </AlertDialogHeader>

                          <AlertDialogFooter>

                            <AlertDialogCancel>

                              Cancel

                            </AlertDialogCancel>

                            <AlertDialogAction
                              onClick={() =>
                                deleteCategory.mutate(item.category.id)
                              }
                            >
                              Delete
                            </AlertDialogAction>

                          </AlertDialogFooter>

                        </AlertDialogContent>

                      </AlertDialog>

                    </div>

                  </div>

                </div>
              </Card>
            ))}
          </div>
        )}

        <AddCategoryDialog
          open={openAdd}
          onOpenChange={setOpenAdd}
          defaultType="expense"
        />

      </div>
      <Dialog
        open={!!editingCategory}
        onOpenChange={() =>
          setEditingCategory(null)
        }
      >
        <DialogContent>

          <DialogHeader>

            <DialogTitle>

              Edit Category

            </DialogTitle>

          </DialogHeader>

          <Input
            value={editedName}
            onChange={(e) =>
              setEditedName(
                e.target.value,
              )
            }
          />

          <DialogFooter>

            <Button
              variant="outline"
              onClick={() =>
                setEditingCategory(null)
              }
            >
              Cancel
            </Button>

            <Button
              disabled={!editedName.trim()}
              onClick={() => {
                if (!editingCategory) return;

                updateCategory.mutate({
                  id: editingCategory.id,
                  name: editedName.trim(),
                });

                setEditingCategory(null);
              }}
            >
              Save
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>
    </AppShell>
  );
}