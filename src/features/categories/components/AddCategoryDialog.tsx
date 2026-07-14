import { useEffect, useState } from "react";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useAuth } from "@/features/auth";

import { categoryService } from "../services/category.service";
import { categoryKeys } from "../category.keys";

import type {
  Category,
  CategoryType,
} from "../types/category.types";

import { invalidateCategoryQueries} from "../../../lib/query-invalidation";


type AddCategoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  defaultType?: CategoryType;

  onCreated?: (category: Category) => void;
};

export function AddCategoryDialog({
  open,
  onOpenChange,
  defaultType = "expense",
  onCreated,
}: AddCategoryDialogProps) {
  const { user } = useAuth();

  const queryClient = useQueryClient();

  const [name, setName] = useState("");

  const [type, setType] =
    useState<CategoryType>(defaultType);

  useEffect(() => {
    if (!open) return;

    setName("");
    setType(defaultType);
  }, [open, defaultType]);

  const createCategory = useMutation({
    mutationFn: async () => {
      if (!user) {
        throw new Error("Please sign in.");
      }

      const result = await categoryService.createCategory({
        userId: user.id,
        name: name.trim(),
        type,
      });

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result.data;
    },

    onSuccess: async (category) => {
      if (!user) return;

      await invalidateCategoryQueries(queryClient);

      await queryClient.refetchQueries({
        queryKey: categoryKeys.list(user.id),
      });

      toast.success(`"${category.name}" created successfully.`);

      onCreated?.(category);

      setName("");
      setType(defaultType);

      onOpenChange(false);
    },

    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create category.",
      );
    },
  });

  async function handleCreate() {
  if (createCategory.isPending) return;

  if (!name.trim()) {
    toast.error("Category name is required.");
    return;
  }

  await createCategory.mutateAsync();
}
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Add Category
          </DialogTitle>

          <DialogDescription>
            Create a new category for your
            transactions.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Category Name
            </label>

            <Input
              autoFocus
              placeholder="e.g. Grocery"
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleCreate();
                }
              }}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Category Type
            </label>

            <select
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={type}
              onChange={(e) =>
                setType(
                  e.target.value as CategoryType,
                )
              }
            >
              <option value="expense">
                Expense
              </option>

              <option value="income">
                Income
              </option>
            </select>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() =>
              onOpenChange(false)
            }
            disabled={createCategory.isPending}
          >
            Cancel
          </Button>

          <Button
            onClick={handleCreate}
            disabled={
              createCategory.isPending ||
              !name.trim()
            }
          >
            {createCategory.isPending
              ? "Creating..."
              : "Create Category"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}