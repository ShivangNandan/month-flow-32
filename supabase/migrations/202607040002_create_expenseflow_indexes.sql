-- ExpenseFlow Phase 3B: indexes for dashboard, analytics, filters, budgets, recurring jobs, and imports.

create unique index profiles_email_unique_active
on public.profiles (lower(email))
where deleted_at is null;

create index profiles_deleted_at_idx
on public.profiles (deleted_at);

create index categories_user_id_idx
on public.categories (user_id);

create index categories_user_type_idx
on public.categories (user_id, type);

create index categories_user_deleted_at_idx
on public.categories (user_id, deleted_at);

create index categories_user_sort_order_idx
on public.categories (user_id, sort_order);

create unique index categories_user_type_name_unique_active
on public.categories (user_id, type, lower(name))
where deleted_at is null;

create index payment_methods_user_id_idx
on public.payment_methods (user_id);

create index payment_methods_user_deleted_at_idx
on public.payment_methods (user_id, deleted_at);

create index payment_methods_user_sort_order_idx
on public.payment_methods (user_id, sort_order);

create unique index payment_methods_user_name_unique_active
on public.payment_methods (user_id, lower(name))
where deleted_at is null;

create unique index payment_methods_one_default_active
on public.payment_methods (user_id)
where is_default = true and deleted_at is null;

create index transactions_user_date_idx
on public.transactions (user_id, date);

create index transactions_user_date_type_idx
on public.transactions (user_id, date, type);

create index transactions_user_category_date_idx
on public.transactions (user_id, category_id, date);

create index transactions_user_payment_method_date_idx
on public.transactions (user_id, payment_method_id, date);

create index transactions_user_source_idx
on public.transactions (user_id, source);

create index transactions_user_deleted_at_idx
on public.transactions (user_id, deleted_at);

create unique index transactions_user_dedupe_key_unique
on public.transactions (user_id, dedupe_key)
where dedupe_key is not null and deleted_at is null;

create index transactions_user_description_search_idx
on public.transactions using gin (
  to_tsvector('simple', coalesce(description, '') || ' ' || coalesce(notes, ''))
);

create index budgets_user_year_month_idx
on public.budgets (user_id, year, month);

create index budgets_user_category_year_month_idx
on public.budgets (user_id, category_id, year, month);

create index budgets_user_deleted_at_idx
on public.budgets (user_id, deleted_at);

create unique index budgets_overall_unique_active
on public.budgets (user_id, year, month)
where category_id is null and deleted_at is null;

create unique index budgets_category_unique_active
on public.budgets (user_id, year, month, category_id)
where category_id is not null and deleted_at is null;

create index user_settings_default_payment_method_idx
on public.user_settings (default_payment_method_id);

create index recurring_transactions_user_active_idx
on public.recurring_transactions (user_id, is_active);

create index recurring_transactions_user_next_run_date_idx
on public.recurring_transactions (user_id, next_run_date);

create index recurring_transactions_user_deleted_at_idx
on public.recurring_transactions (user_id, deleted_at);

create index import_history_user_created_at_idx
on public.import_history (user_id, created_at);

create index import_history_user_status_idx
on public.import_history (user_id, status);

create index import_rows_import_status_idx
on public.import_rows (import_id, status);

create index import_rows_user_dedupe_key_idx
on public.import_rows (user_id, dedupe_key);

create index import_rows_transaction_id_idx
on public.import_rows (transaction_id);
