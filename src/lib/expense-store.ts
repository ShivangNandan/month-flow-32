import { useSyncExternalStore } from "react";

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
export type Month = (typeof MONTHS)[number];

export const CATEGORIES = [
  { key: "rent", label: "Rent" },
  { key: "transport", label: "Commute / Transport" },
  { key: "groceries", label: "Groceries / Food" },
  { key: "restaurants", label: "Restaurants / Eating Out" },
  { key: "entertainment", label: "Party / Entertainment" },
  { key: "family", label: "Money Sent to Family" },
  { key: "shopping", label: "Clothes / Shopping" },
  { key: "utilities", label: "Utilities" },
  { key: "internet", label: "Mobile / Internet" },
  { key: "medical", label: "Health / Medical" },
  { key: "subscriptions", label: "Subscriptions" },
  { key: "investment", label: "Savings / Investment Contribution" },
  { key: "misc", label: "Miscellaneous" },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];

export type MonthRow = {
  income: number;
  notes: string;
} & Record<CategoryKey, number>;

export type YearData = Record<Month, MonthRow>;

const STORAGE_KEY = "expense-tracker-v1";
const HISTORY_KEY = "expense-tracker-history-v1";

function emptyRow(): MonthRow {
  const row = { income: 0, notes: "" } as MonthRow;
  for (const c of CATEGORIES) row[c.key] = 0;
  return row;
}

export function emptyYear(): YearData {
  const y = {} as YearData;
  for (const m of MONTHS) y[m] = emptyRow();
  return y;
}

function sampleYear(): YearData {
  const y = emptyYear();
  const base = [
    {
      income: 75000,
      rent: 18000,
      transport: 3500,
      groceries: 8000,
      restaurants: 3500,
      entertainment: 2000,
      family: 10000,
      shopping: 3000,
      utilities: 2500,
      internet: 1200,
      medical: 1500,
      subscriptions: 800,
      investment: 10000,
      misc: 2000,
    },
    {
      income: 75000,
      rent: 18000,
      transport: 3200,
      groceries: 8500,
      restaurants: 4000,
      entertainment: 2500,
      family: 10000,
      shopping: 4500,
      utilities: 2400,
      internet: 1200,
      medical: 800,
      subscriptions: 800,
      investment: 10000,
      misc: 1500,
    },
    {
      income: 80000,
      rent: 18000,
      transport: 3700,
      groceries: 8200,
      restaurants: 3000,
      entertainment: 3000,
      family: 12000,
      shopping: 2000,
      utilities: 2600,
      internet: 1200,
      medical: 2500,
      subscriptions: 800,
      investment: 12000,
      misc: 1800,
    },
    {
      income: 80000,
      rent: 18000,
      transport: 3400,
      groceries: 8800,
      restaurants: 5000,
      entertainment: 4000,
      family: 10000,
      shopping: 6000,
      utilities: 2500,
      internet: 1200,
      medical: 1200,
      subscriptions: 800,
      investment: 12000,
      misc: 2200,
    },
    {
      income: 82000,
      rent: 18000,
      transport: 3600,
      groceries: 9000,
      restaurants: 3800,
      entertainment: 2500,
      family: 10000,
      shopping: 3500,
      utilities: 2700,
      internet: 1200,
      medical: 1000,
      subscriptions: 950,
      investment: 12000,
      misc: 2000,
    },
    {
      income: 82000,
      rent: 18000,
      transport: 3800,
      groceries: 8700,
      restaurants: 4200,
      entertainment: 5000,
      family: 10000,
      shopping: 4000,
      utilities: 2800,
      internet: 1200,
      medical: 1500,
      subscriptions: 950,
      investment: 12000,
      misc: 2500,
    },
  ];
  MONTHS.forEach((m, i) => {
    const src = base[i % base.length];
    y[m] = { ...emptyRow(), ...src, notes: i < 6 ? "" : "" };
    if (i >= 6) {
      // Scale slightly for later months so it's not empty
      const scale = 0.5 + Math.random() * 0.6;
      for (const c of CATEGORIES) y[m][c.key] = Math.round(src[c.key] * scale);
      y[m].income = src.income;
    }
  });
  return y;
}

type State = { year: YearData };
type HistoryEntry = { year: YearData; label: string };
type BackendAdapter = {
  persistYear: (year: YearData) => Promise<void>;
  persistCell: (change: {
    month: Month;
    field: keyof MonthRow;
    value: number | string;
    previousValue: number | string;
  }) => Promise<void>;
};

let state: State = { year: emptyYear() };
let history: HistoryEntry[] = [];
const listeners = new Set<() => void>();
let hydrated = false;
let backend: BackendAdapter | null = null;

function load() {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = { year: JSON.parse(raw) };
    } else {
      state = { year: sampleYear() };
      persist();
    }
    const h = localStorage.getItem(HISTORY_KEY);
    if (h) history = JSON.parse(h);
  } catch {
    state = { year: sampleYear() };
  }
  hydrated = true;
}

function persist() {
  if (backend) {
    void backend.persistYear(state.year);
    return;
  }

  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.year));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-20)));
}

function emit() {
  listeners.forEach((l) => l());
}

function pushHistory(label: string) {
  history.push({ year: JSON.parse(JSON.stringify(state.year)), label });
  if (history.length > 20) history.shift();
}

export const store = {
  subscribe(cb: () => void) {
    if (!hydrated) load();
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  },
  get() {
    if (!hydrated) load();
    return state.year;
  },
  update(month: Month, field: keyof MonthRow, value: number | string) {
    pushHistory(`Edit ${month} ${String(field)}`);
    const row = state.year[month] as Record<string, number | string>;
    const previousValue = row[String(field)];
    row[String(field)] = value;

    if (backend) {
      void backend.persistCell({ month, field, value, previousValue });
    } else {
      persist();
    }

    emit();
  },
  duplicatePrevious(month: Month) {
    const idx = MONTHS.indexOf(month);
    if (idx <= 0) return;
    pushHistory(`Duplicate to ${month}`);
    state.year[month] = { ...state.year[MONTHS[idx - 1]] };
    persist();
    emit();
  },
  reset() {
    pushHistory("Reset year");
    state.year = emptyYear();
    persist();
    emit();
  },
  loadSample() {
    pushHistory("Load sample");
    state.year = sampleYear();
    persist();
    emit();
  },
  undo() {
    const last = history.pop();
    if (!last) return false;
    state.year = last.year;
    persist();
    emit();
    return true;
  },
  canUndo() {
    return history.length > 0;
  },
  setAll(y: YearData) {
    pushHistory("Bulk update");
    state.year = y;
    persist();
    emit();
  },
  setBackend(nextBackend: BackendAdapter | null) {
    backend = nextBackend;
  },
  syncFromBackend(y: YearData) {
    state.year = y;
    hydrated = true;
    emit();
  },
};

export function useYear(): YearData {
  return useSyncExternalStore(
    store.subscribe,
    () => store.get(),
    () => emptyYear(),
  );
}
