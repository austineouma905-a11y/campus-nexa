-- Persistent counters let the API enforce a five-minute lock across restarts.
create table public.login_attempts (
  email text primary key,
  failed_attempts integer not null default 0 check (failed_attempts between 0 and 4),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.login_attempts enable row level security;

revoke all on table public.login_attempts from anon, authenticated;
