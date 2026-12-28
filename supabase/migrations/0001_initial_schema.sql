-- SpendPort Initial Database Schema (Wave 1)
-- Enforces strict Row Level Security (RLS) on all tables per PRD Section 6.3 & Section 10.

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  email text not null,
  phone text,
  created_at timestamptz not null default now()
);

-- 2. Cards
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  vibed_card_id text unique,
  client_ref text not null,
  card_type text not null check (card_type in ('online', 'standard')),
  label text not null default 'SpendPort Card',
  status text not null default 'unfunded' check (
    status in ('unfunded', 'issuing', 'activation_pending', 'active', 'frozen', 'closed', 'failed')
  ),
  last4 text,
  balance_usd numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cards_user_id_idx on public.cards(user_id);
create index if not exists cards_client_ref_idx on public.cards(client_ref);

-- 3. Funding Orders
create table if not exists public.funding_orders (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references public.profiles(id) on delete cascade,
  card_id uuid references public.cards(id) on delete set null,
  mode text not null check (mode in ('sandbox_instant', 'testnet_cctp_v2')),
  source_chain text not null check (source_chain in ('tron', 'base', 'arbitrum', 'polygon', 'solana', 'base_sepolia')),
  source_token text not null check (source_token in ('USDT', 'USDC', 'SOL', 'BONK')),
  amount_usd numeric(12, 2) not null check (amount_usd > 0),
  quote_payload jsonb,
  source_tx_hash text,
  solana_tx_hash text,
  vibed_payment_id text unique,
  vibed_deposit_address text,
  idempotency_key text unique not null,
  status text not null default 'quoted' check (
    status in ('quoted', 'bridging', 'solana_settled', 'vibed_pending', 'completed', 'failed')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists funding_orders_recipient_idx on public.funding_orders(recipient_user_id);
create index if not exists funding_orders_card_id_idx on public.funding_orders(card_id);

-- 4. Card Transactions
create table if not exists public.card_transactions (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  vibed_tx_id text unique not null,
  type text not null check (type in ('topup', 'purchase', 'decline', 'refund')),
  merchant_name text,
  amount_usd numeric(12, 2) not null,
  status text not null,
  decline_reason text,
  created_at timestamptz not null default now()
);

create index if not exists card_transactions_card_id_idx on public.card_transactions(card_id);

-- 5. Webhook Events
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  vibed_event_id text unique not null,
  event_type text not null,
  card_id text,
  client_ref text,
  signature_verified boolean not null,
  payload jsonb not null,
  received_at timestamptz not null default now()
);

create index if not exists webhook_events_client_ref_idx on public.webhook_events(client_ref);
create index if not exists webhook_events_card_id_idx on public.webhook_events(card_id);

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_cards_updated_at on public.cards;
create trigger set_cards_updated_at
  before update on public.cards
  for each row execute function public.set_updated_at();

drop trigger if exists set_funding_orders_updated_at on public.funding_orders;
create trigger set_funding_orders_updated_at
  before update on public.funding_orders
  for each row execute function public.set_updated_at();

-- Enable Row Level Security (RLS) on every table
alter table public.profiles enable row level security;
alter table public.cards enable row level security;
alter table public.funding_orders enable row level security;
alter table public.card_transactions enable row level security;
alter table public.webhook_events enable row level security;

-- RLS Policies: Users can only SELECT their own rows.
-- All writes to cards, funding_orders, card_transactions, and webhook_events
-- happen server-side via the Supabase Service Role key.

create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can view own cards"
  on public.cards for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view own funding orders"
  on public.funding_orders for select
  to authenticated
  using ((select auth.uid()) = recipient_user_id);

create policy "Users can view own card transactions"
  on public.card_transactions for select
  to authenticated
  using (
    exists (
      select 1 from public.cards
      where cards.id = card_transactions.card_id
        and cards.user_id = (select auth.uid())
    )
  );

create policy "Users can view own webhook events"
  on public.webhook_events for select
  to authenticated
  using (
    client_ref = (select auth.uid())::text
    or exists (
      select 1 from public.cards
      where cards.vibed_card_id = webhook_events.card_id
        and cards.user_id = (select auth.uid())
    )
  );

-- Enable Supabase Realtime for live dashboard updates
alter publication supabase_realtime add table public.cards;
alter publication supabase_realtime add table public.card_transactions;
alter publication supabase_realtime add table public.webhook_events;
alter publication supabase_realtime add table public.funding_orders;


-- Explicit role grants for Supabase Data API & Service Role
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select on public.profiles, public.cards, public.funding_orders, public.card_transactions, public.webhook_events to authenticated;