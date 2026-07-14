-- ExpenseFlow Phase 5: transaction domain fields.
-- Adds row-level transaction metadata required by the transaction-first model.

alter table public.transactions
add column if not exists merchant text,
add column if not exists tags text[] not null default '{}';

create index if not exists transactions_user_merchant_idx
on public.transactions (user_id, merchant)
where merchant is not null and deleted_at is null;

create index if not exists transactions_tags_gin_idx
on public.transactions using gin (tags);
