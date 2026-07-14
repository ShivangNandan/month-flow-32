import { Button } from "@/components/ui/button";
import { useSaveEditorTransaction } from "@/features/transactions";
import type { TransactionDraft } from "@/features/transactions/components/ledger/transaction-ledger.types";
import { categoryOptions, emptyDraft } from "@/features/transactions/components/ledger/transaction-ledger.utils";
import { Upload } from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

const HEADER_MAP: Record<string, keyof TransactionDraft> = {
  date: "date",
  amount: "amount",
  category: "categoryKey",
  categorykey: "categoryKey",
  category_name: "categoryKey",
  merchant: "merchant",
  notes: "notes",
  tags: "tags",
  receipturl: "receiptUrl",
  paymentmethod: "paymentMethodName",
  paymentmethodname: "paymentMethodName",
};

function normalizeCategory(value: string) {
  const key = value.trim();
  if (!key) return emptyDraft().categoryKey;
  const match = categoryOptions.find(
    (option) => option.key === key || option.label.toLowerCase() === key.toLowerCase(),
  );
  return match ? match.key : emptyDraft().categoryKey;
}

export function ImportExcelButton({ label = "Import Excel" }: { label?: string }) {
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const saveTransaction = useSaveEditorTransaction();

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error("No sheet found in the file.");

      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { header: 1 });
      const headers = (rows[0] as string[]).map((cell) => String(cell ?? "").trim().toLowerCase());
      const mappedHeaders = headers.map((header) => HEADER_MAP[header] ?? null);
      if (!mappedHeaders.includes("date") || !mappedHeaders.includes("amount")) {
        throw new Error("Spreadsheet must include Date and Amount columns.");
      }

      const entries = rows.slice(1).map((row) => {
        const cells = row as unknown[];
        const draft = emptyDraft();
        for (let index = 0; index < mappedHeaders.length; index += 1) {
          const key = mappedHeaders[index];
          if (!key) continue;
          const value = cells[index];
          if (key === "categoryKey" && typeof value === "string") {
            draft.categoryKey = normalizeCategory(value);
          } else if (key === "amount") {
            draft.amount = Number(value) || 0;
          } else if (key === "tags" && typeof value === "string") {
            draft.tags = value
              .split(/[,;]+/)
              .map((tag) => tag.trim())
              .filter(Boolean);
          } else if (key === "date" && typeof value === "string") {
            draft.date = value;
          } else if (key === "merchant" && typeof value === "string") {
            draft.merchant = value;
          } else if (key === "notes" && typeof value === "string") {
            draft.notes = value;
          } else if (key === "receiptUrl" && typeof value === "string") {
            draft.receiptUrl = value;
          } else if (key === "paymentMethodName" && typeof value === "string") {
            draft.paymentMethodName = value;
          }
        }
        return draft;
      });

      const validEntries = entries.filter((entry) => entry.date && entry.amount > 0);
      if (!validEntries.length) throw new Error("No valid expense rows found.");

      for (const entry of validEntries) {
        await saveTransaction.mutateAsync(entry);
      }

      toast.success(`${validEntries.length} expense${validEntries.length === 1 ? "" : "s"} imported`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not import Excel file.");
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={handleFileChange}
      />
      <Button
        variant="outline"
        size="sm"
        onClick={() => fileInputRef.current?.click()}
        disabled={loading}
      >
        <Upload className="size-4" />
        {loading ? "Importing..." : label}
      </Button>
    </>
  );
}
