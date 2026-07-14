-- ExpenseFlow Phase 3B: core database schema.
-- This migration creates tables, constraints, helper functions, and triggers.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  timezone text not null default 'Asia/Kolkata',
  country text,
  theme text not null default 'system',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint profiles_theme_check check (theme in ('light', 'dark', 'system'))
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  type text not null default 'expense',
  icon text,
  color text,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint categories_name_not_blank check (length(trim(name)) > 0),
  constraint categories_type_check check (type in ('expense', 'income', 'both'))
);

create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  icon text,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint payment_methods_name_not_blank check (length(trim(name)) > 0)
);

create table public.import_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  filename text not null,
  import_type text not null,
  status text not null default 'uploaded',
  total_rows integer not null default 0,
  successful_rows integer not null default 0,
  failed_rows integer not null default 0,
  duplicate_rows integer not null default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint import_history_filename_not_blank check (length(trim(filename)) > 0),
  constraint import_history_type_check check (import_type in ('excel', 'csv')),
  constraint import_history_status_check check (status in ('uploaded', 'validated', 'imported', 'failed', 'cancelled')),
  constraint import_history_counts_check check (
    total_rows >= 0
    and successful_rows >= 0
    and failed_rows >= 0
    and duplicate_rows >= 0
  )
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  payment_method_id uuid references public.payment_methods(id) on delete restrict,
  date date not null,
  type text not null,
  amount numeric(14, 2) not null,
  description text,
  notes text,
  source text not null default 'manual',
  import_id uuid references public.import_history(id) on delete set null,
  dedupe_key text,
  receipt_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint transactions_amount_positive check (amount > 0),
  constraint transactions_type_check check (type in ('expense', 'income')),
  constraint transactions_source_check check (source in ('manual', 'spreadsheet', 'import', 'recurring', 'migration'))
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  year integer not null,
  month integer not null,
  category_id uuid references public.categories(id) on delete restrict,
  budget_amount numeric(14, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint budgets_amount_non_negative check (budget_amount >= 0),
  constraint budgets_month_check check (month between 1 and 12),
  constraint budgets_year_check check (year >= 2000)
);

create table public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  currency text not null default 'INR',
  date_format text not null default 'dd/MM/yyyy',
  number_format text not null default 'en-IN',
  theme text not null default 'system',
  default_payment_method_id uuid references public.payment_methods(id) on delete set null,
  default_view text not null default 'dashboard',
  language text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_settings_currency_not_blank check (length(trim(currency)) > 0),
  constraint user_settings_date_format_not_blank check (length(trim(date_format)) > 0),
  constraint user_settings_number_format_not_blank check (length(trim(number_format)) > 0),
  constraint user_settings_theme_check check (theme in ('light', 'dark', 'system')),
  constraint user_settings_default_view_check check (default_view in ('dashboard', 'spreadsheet', 'analytics', 'categories'))
);

create table public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  payment_method_id uuid references public.payment_methods(id) on delete restrict,
  type text not null,
  amount numeric(14, 2) not null,
  description text,
  notes text,
  frequency text not null,
  interval_count integer not null default 1,
  start_date date not null,
  end_date date,
  next_run_date date,
  last_generated_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint recurring_transactions_amount_positive check (amount > 0),
  constraint recurring_transactions_type_check check (type in ('expense', 'income')),
  constraint recurring_transactions_frequency_check check (frequency in ('daily', 'weekly', 'monthly', 'yearly')),
  constraint recurring_transactions_interval_positive check (interval_count > 0),
  constraint recurring_transactions_date_order check (end_date is null or end_date >= start_date)
);

create table public.import_rows (
  id uuid primary key default gen_random_uuid(),
  import_id uuid not null references public.import_history(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  row_number integer not null,
  raw_data jsonb not null,
  parsed_data jsonb,
  status text not null default 'pending',
  error_message text,
  dedupe_key text,
  transaction_id uuid references public.transactions(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint import_rows_row_number_positive check (row_number > 0),
  constraint import_rows_status_check check (status in ('pending', 'valid', 'invalid', 'duplicate', 'imported')),
  constraint import_rows_import_row_unique unique (import_id, row_number)
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

create trigger payment_methods_set_updated_at
before update on public.payment_methods
for each row execute function public.set_updated_at();

create trigger transactions_set_updated_at
before update on public.transactions
for each row execute function public.set_updated_at();

create trigger budgets_set_updated_at
before update on public.budgets
for each row execute function public.set_updated_at();

create trigger user_settings_set_updated_at
before update on public.user_settings
for each row execute function public.set_updated_at();

create trigger recurring_transactions_set_updated_at
before update on public.recurring_transactions
for each row execute function public.set_updated_at();
