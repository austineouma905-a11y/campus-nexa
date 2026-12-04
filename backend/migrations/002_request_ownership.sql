-- Keep legacy requests (which were created before login existed) unassigned.
-- All new requests will be tied to the authenticated Supabase user.
alter table public.booking_requests
  add column user_id uuid references auth.users (id) on delete set null;

create index booking_requests_user_id_created_at_idx
  on public.booking_requests (user_id, created_at desc);
