-- ExpenseFlow consolidated initialization script for a fresh Supabase project.
-- This script merges the repository's existing migrations into a single, ordered setup.
-- It creates the schema, indexes, RLS policies, auth bootstrap trigger, and transaction domain fields.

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

create table if not exists public.profiles (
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

create table if not exists public.categories (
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

create table if not exists public.payment_methods (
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

create table if not exists public.import_history (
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

create table if not exists public.transactions (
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
  merchant text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint transactions_amount_positive check (amount > 0),
  constraint transactions_type_check check (type in ('expense', 'income')),
  constraint transactions_source_check check (source in ('manual', 'spreadsheet', 'import', 'recurring', 'migration'))
);

alter table public.transactions
  add column if not exists merchant text;

alter table public.transactions
  add column if not exists tags text[] not null default '{}';

create table if not exists public.budgets (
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

create table if not exists public.user_settings (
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

create table if not exists public.recurring_transactions (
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

create table if not exists public.import_rows (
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

drop trigger if exists profiles_set_updated_at on public.profiles;
drop trigger if exists categories_set_updated_at on public.categories;
drop trigger if exists payment_methods_set_updated_at on public.payment_methods;
drop trigger if exists transactions_set_updated_at on public.transactions;
drop trigger if exists budgets_set_updated_at on public.budgets;
drop trigger if exists user_settings_set_updated_at on public.user_settings;
drop trigger if exists recurring_transactions_set_updated_at on public.recurring_transactions;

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

create unique index if not exists profiles_email_unique_active
on public.profiles (lower(email))
where deleted_at is null;

create index if not exists profiles_deleted_at_idx
on public.profiles (deleted_at);

create index if not exists categories_user_id_idx
on public.categories (user_id);

create index if not exists categories_user_type_idx
on public.categories (user_id, type);

create index if not exists categories_user_deleted_at_idx
on public.categories (user_id, deleted_at);

create index if not exists categories_user_sort_order_idx
on public.categories (user_id, sort_order);

create unique index if not exists categories_user_type_name_unique_active
on public.categories (user_id, type, lower(name))
where deleted_at is null;

create index if not exists payment_methods_user_id_idx
on public.payment_methods (user_id);

create index if not exists payment_methods_user_deleted_at_idx
on public.payment_methods (user_id, deleted_at);

create index if not exists payment_methods_user_sort_order_idx
on public.payment_methods (user_id, sort_order);

create unique index if not exists payment_methods_user_name_unique_active
on public.payment_methods (user_id, lower(name))
where deleted_at is null;

create unique index if not exists payment_methods_one_default_active
on public.payment_methods (user_id)
where is_default = true and deleted_at is null;

create index if not exists transactions_user_date_idx
on public.transactions (user_id, date);

create index if not exists transactions_user_date_type_idx
on public.transactions (user_id, date, type);

create index if not exists transactions_user_category_date_idx
on public.transactions (user_id, category_id, date);

create index if not exists transactions_user_payment_method_date_idx
on public.transactions (user_id, payment_method_id, date);

create index if not exists transactions_user_source_idx
on public.transactions (user_id, source);

create index if not exists transactions_user_deleted_at_idx
on public.transactions (user_id, deleted_at);

create unique index if not exists transactions_user_dedupe_key_unique
on public.transactions (user_id, dedupe_key)
where dedupe_key is not null and deleted_at is null;

create index if not exists transactions_user_description_search_idx
on public.transactions using gin (
  to_tsvector('simple', coalesce(description, '') || ' ' || coalesce(notes, ''))
);

create index if not exists transactions_user_merchant_idx
on public.transactions (user_id, merchant)
where merchant is not null and deleted_at is null;

create index if not exists transactions_tags_gin_idx
on public.transactions using gin (tags);

create index if not exists budgets_user_year_month_idx
on public.budgets (user_id, year, month);

create index if not exists budgets_user_category_year_month_idx
on public.budgets (user_id, category_id, year, month);

create index if not exists budgets_user_deleted_at_idx
on public.budgets (user_id, deleted_at);

create unique index if not exists budgets_overall_unique_active
on public.budgets (user_id, year, month)
where category_id is null and deleted_at is null;

create unique index if not exists budgets_category_unique_active
on public.budgets (user_id, year, month, category_id)
where category_id is not null and deleted_at is null;

create index if not exists user_settings_default_payment_method_idx
on public.user_settings (default_payment_method_id);

create index if not exists recurring_transactions_user_active_idx
on public.recurring_transactions (user_id, is_active);

create index if not exists recurring_transactions_user_next_run_date_idx
on public.recurring_transactions (user_id, next_run_date);

create index if not exists recurring_transactions_user_deleted_at_idx
on public.recurring_transactions (user_id, deleted_at);

create index if not exists import_history_user_created_at_idx
on public.import_history (user_id, created_at);

create index if not exists import_history_user_status_idx
on public.import_history (user_id, status);

create index if not exists import_rows_import_status_idx
on public.import_rows (import_id, status);

create index if not exists import_rows_user_dedupe_key_idx
on public.import_rows (user_id, dedupe_key);

create index if not exists import_rows_transaction_id_idx
on public.import_rows (transaction_id);

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.payment_methods enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.user_settings enable row level security;
alter table public.recurring_transactions enable row level security;
alter table public.import_history enable row level security;
alter table public.import_rows enable row level security;

create or replace function public.category_belongs_to_user(category_id uuid, owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.categories
    where id = category_id
      and user_id = owner_id
      and deleted_at is null
  );
$$;

create or replace function public.payment_method_belongs_to_user(payment_method_id uuid, owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select payment_method_id is null
    or exists (
      select 1
      from public.payment_methods
      where id = payment_method_id
        and user_id = owner_id
        and deleted_at is null
    );
$$;

create or replace function public.import_history_belongs_to_user(import_history_id uuid, owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select import_history_id is null
    or exists (
      select 1
      from public.import_history
      where id = import_history_id
        and user_id = owner_id
    );
$$;

create or replace function public.import_row_belongs_to_user(import_row_import_id uuid, owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.import_history
    where id = import_row_import_id
      and user_id = owner_id
  );
$$;

create or replace function public.transaction_belongs_to_user(transaction_id uuid, owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select transaction_id is null
    or exists (
      select 1
      from public.transactions
      where id = transaction_id
        and user_id = owner_id
    );
$$;

drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can delete own profile" on public.profiles;
drop policy if exists "Users can read own categories" on public.categories;
drop policy if exists "Users can insert own categories" on public.categories;
drop policy if exists "Users can update own categories" on public.categories;
drop policy if exists "Users can delete own categories" on public.categories;
drop policy if exists "Users can read own payment methods" on public.payment_methods;
drop policy if exists "Users can insert own payment methods" on public.payment_methods;
drop policy if exists "Users can update own payment methods" on public.payment_methods;
drop policy if exists "Users can delete own payment methods" on public.payment_methods;
drop policy if exists "Users can read own transactions" on public.transactions;
drop policy if exists "Users can insert own transactions with owned relations" on public.transactions;
drop policy if exists "Users can update own transactions with owned relations" on public.transactions;
drop policy if exists "Users can delete own transactions" on public.transactions;
drop policy if exists "Users can read own budgets" on public.budgets;
drop policy if exists "Users can insert own budgets with owned category" on public.budgets;
drop policy if exists "Users can update own budgets with owned category" on public.budgets;
drop policy if exists "Users can delete own budgets" on public.budgets;
drop policy if exists "Users can read own settings" on public.user_settings;
drop policy if exists "Users can insert own settings" on public.user_settings;
drop policy if exists "Users can update own settings" on public.user_settings;
drop policy if exists "Users can delete own settings" on public.user_settings;
drop policy if exists "Users can read own recurring transactions" on public.recurring_transactions;
drop policy if exists "Users can insert own recurring transactions with owned relations" on public.recurring_transactions;
drop policy if exists "Users can update own recurring transactions with owned relations" on public.recurring_transactions;
drop policy if exists "Users can delete own recurring transactions" on public.recurring_transactions;
drop policy if exists "Users can read own import history" on public.import_history;
drop policy if exists "Users can insert own import history" on public.import_history;
drop policy if exists "Users can update own import history" on public.import_history;
drop policy if exists "Users can delete own import history" on public.import_history;
drop policy if exists "Users can read own import rows" on public.import_rows;
drop policy if exists "Users can insert own import rows with owned batch" on public.import_rows;
drop policy if exists "Users can update own import rows with owned links" on public.import_rows;
drop policy if exists "Users can delete own import rows" on public.import_rows;

create policy "Users can read own profile"
on public.profiles for select
to authenticated
using (id = auth.uid());

create policy "Users can insert own profile"
on public.profiles for insert
to authenticated
with check (id = auth.uid());

create policy "Users can update own profile"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Users can delete own profile"
on public.profiles for delete
to authenticated
using (id = auth.uid());

create policy "Users can read own categories"
on public.categories for select
to authenticated
using (user_id = auth.uid());

create policy "Users can insert own categories"
on public.categories for insert
to authenticated
with check (user_id = auth.uid());

create policy "Users can update own categories"
on public.categories for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Users can delete own categories"
on public.categories for delete
to authenticated
using (user_id = auth.uid());

create policy "Users can read own payment methods"
on public.payment_methods for select
to authenticated
using (user_id = auth.uid());

create policy "Users can insert own payment methods"
on public.payment_methods for insert
to authenticated
with check (user_id = auth.uid());

create policy "Users can update own payment methods"
on public.payment_methods for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Users can delete own payment methods"
on public.payment_methods for delete
to authenticated
using (user_id = auth.uid());

create policy "Users can read own transactions"
on public.transactions for select
to authenticated
using (user_id = auth.uid());

create policy "Users can insert own transactions with owned relations"
on public.transactions for insert
to authenticated
with check (
  user_id = auth.uid()
  and public.category_belongs_to_user(category_id, auth.uid())
  and public.payment_method_belongs_to_user(payment_method_id, auth.uid())
  and public.import_history_belongs_to_user(import_id, auth.uid())
);

create policy "Users can update own transactions with owned relations"
on public.transactions for update
to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and public.category_belongs_to_user(category_id, auth.uid())
  and public.payment_method_belongs_to_user(payment_method_id, auth.uid())
  and public.import_history_belongs_to_user(import_id, auth.uid())
);

create policy "Users can delete own transactions"
on public.transactions for delete
to authenticated
using (user_id = auth.uid());

create policy "Users can read own budgets"
on public.budgets for select
to authenticated
using (user_id = auth.uid());

create policy "Users can insert own budgets with owned category"
on public.budgets for insert
to authenticated
with check (
  user_id = auth.uid()
  and (category_id is null or public.category_belongs_to_user(category_id, auth.uid()))
);

create policy "Users can update own budgets with owned category"
on public.budgets for update
to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and (category_id is null or public.category_belongs_to_user(category_id, auth.uid()))
);

create policy "Users can delete own budgets"
on public.budgets for delete
to authenticated
using (user_id = auth.uid());

create policy "Users can read own settings"
on public.user_settings for select
to authenticated
using (user_id = auth.uid());

create policy "Users can insert own settings"
on public.user_settings for insert
to authenticated
with check (
  user_id = auth.uid()
  and public.payment_method_belongs_to_user(default_payment_method_id, auth.uid())
);

create policy "Users can update own settings"
on public.user_settings for update
to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and public.payment_method_belongs_to_user(default_payment_method_id, auth.uid())
);

create policy "Users can delete own settings"
on public.user_settings for delete
to authenticated
using (user_id = auth.uid());

create policy "Users can read own recurring transactions"
on public.recurring_transactions for select
to authenticated
using (user_id = auth.uid());

create policy "Users can insert own recurring transactions with owned relations"
on public.recurring_transactions for insert
to authenticated
with check (
  user_id = auth.uid()
  and public.category_belongs_to_user(category_id, auth.uid())
  and public.payment_method_belongs_to_user(payment_method_id, auth.uid())
);

create policy "Users can update own recurring transactions with owned relations"
on public.recurring_transactions for update
to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and public.category_belongs_to_user(category_id, auth.uid())
  and public.payment_method_belongs_to_user(payment_method_id, auth.uid())
);

create policy "Users can delete own recurring transactions"
on public.recurring_transactions for delete
to authenticated
using (user_id = auth.uid());

create policy "Users can read own import history"
on public.import_history for select
to authenticated
using (user_id = auth.uid());

create policy "Users can insert own import history"
on public.import_history for insert
to authenticated
with check (user_id = auth.uid());

create policy "Users can update own import history"
on public.import_history for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Users can delete own import history"
on public.import_history for delete
to authenticated
using (user_id = auth.uid());

create policy "Users can read own import rows"
on public.import_rows for select
to authenticated
using (user_id = auth.uid());

create policy "Users can insert own import rows with owned batch"
on public.import_rows for insert
to authenticated
with check (
  user_id = auth.uid()
  and public.import_row_belongs_to_user(import_id, auth.uid())
  and public.transaction_belongs_to_user(transaction_id, auth.uid())
);

create policy "Users can update own import rows with owned links"
on public.import_rows for update
to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and public.import_row_belongs_to_user(import_id, auth.uid())
  and public.transaction_belongs_to_user(transaction_id, auth.uid())
);

create policy "Users can delete own import rows"
on public.import_rows for delete
to authenticated
using (user_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = coalesce(public.profiles.full_name, excluded.full_name),
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
    updated_at = now();

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
