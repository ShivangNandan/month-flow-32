-- ExpenseFlow Phase 3B: RLS and ownership validation policies.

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
