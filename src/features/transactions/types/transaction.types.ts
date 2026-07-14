
export type TransactionType = "expense" | "income";
export type TransactionSource = "manual" | "spreadsheet" | "import" | "recurring" | "migration";

export type Transaction = {
  id: string;
  userId: string;
  categoryId: string;
  categoryName: string | null;
  paymentMethodId: string | null;
  paymentMethodName: string | null;
  date: string;
  type: TransactionType;
  amount: number;
  description: string | null;
  merchant: string | null;
  notes: string | null;
  source: TransactionSource;
  dedupeKey: string | null;
  receiptUrl: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type TransactionFilters = {
  dateFrom?: string;
  dateTo?: string;
  includeDeleted?: boolean;
};

export type CreateTransactionInput = {
  userId: string;
  categoryId: string;
  paymentMethodId?: string | null;
  date: string;
  type: TransactionType;
  amount: number;
  description?: string | null;
  merchant?: string | null;
  notes?: string | null;
  source?: TransactionSource;
  dedupeKey?: string | null;
  receiptUrl?: string | null;
  tags?: string[];
};

export type UpdateTransactionInput = Partial<
  Omit<CreateTransactionInput, "userId" | "source" | "dedupeKey">
> & {
  id: string;
  userId: string;
};

export type DeleteTransactionInput = {
  id: string;
  userId: string;
};

// export type TransactionCategoryKey = CategoryKey | "__income";

// export type TransactionEditorInput = {
//   userId: string;
//   id?: string;
//   date: string;
//   amount: number;
//   categoryKey: TransactionCategoryKey;
//   paymentMethodName?: string | null;
//   merchant?: string | null;
//   notes?: string | null;
//   receiptUrl?: string | null;
//   tags?: string[];
// };

export type TransactionEditorInput = {
  userId: string;
  id?: string;
  date: string;
  amount: number;

  /**
   * "__income" represents an income transaction.
   * Otherwise this stores the Category.id from Supabase.
   */
  categoryId: string | "__income";

  paymentMethodName?: string | null;
  merchant?: string | null;
  notes?: string | null;
  receiptUrl?: string | null;
  tags?: string[];
};

export type SetMonthlySummaryCellInput = {
  userId: string;
  year: number;
  monthIndex: number;
  field: string;
  value: number | string;
};

export type SpreadsheetCategoryDefinition = {
  key: string;
  label: string;
};

export type SpreadsheetMonthRow = {
  month: string;
  income: number;
  notes: string;
  categories: Record<string, number>;
};

export type ReplaceSpreadsheetYearInput = {
  userId: string;
  year: number;
  data: SpreadsheetMonthRow[];
};

export type TransactionServiceResult<T> =
  { ok: true; data: T } | { ok: false; error: { message: string } };
