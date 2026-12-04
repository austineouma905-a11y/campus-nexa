-- A profile is created for every Supabase Auth user. A user is an ordinary
-- student unless a trusted administrator adds a role assignment.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  student_id text unique,
  created_at timestamptz not null default now()
);

create table public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('approver', 'super_admin')),
  scope_type text,
  scope_id text,
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint role_assignment_scope_check check (
    (role = 'super_admin' and scope_type is null and scope_id is null)
    or
    (role = 'approver' and scope_type is not null and scope_id is not null)
  )
);

create unique index role_assignments_one_super_admin_per_user
  on public.role_assignments (user_id)
  where role = 'super_admin';

create unique index role_assignments_one_approver_scope_per_user
  on public.role_assignments (user_id, scope_type, scope_id)
  where role = 'approver';

create index role_assignments_user_id_idx
  on public.role_assignments (user_id);

alter table public.profiles enable row level security;
alter table public.role_assignments enable row level security;

-- The React app cannot read or change profiles/roles directly. The backend
-- will verify the user's Supabase access token before using its DB connection.
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.role_assignments from anon, authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, student_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'student_id', '')
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
