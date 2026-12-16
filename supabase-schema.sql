-- Run in Supabase: SQL Editor -> New query -> paste -> Run

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name       text not null check (char_length(name)    between 1 and 100),
  email      text not null check (char_length(email)   between 3 and 200),
  message    text not null check (char_length(message) between 1 and 3000)
);

-- Lock the table: with RLS on and no policies, anon/authenticated users
-- cannot read or write. Only the service key (used by the Cloudflare
-- Pages Function) can insert, because it bypasses RLS.
alter table public.messages enable row level security;

create index if not exists messages_created_at_idx on public.messages (created_at desc);
