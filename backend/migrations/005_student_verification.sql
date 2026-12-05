create table public.student_verifications (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null default 'unverified'
    check (status in ('unverified', 'pending', 'verified', 'rejected')),
  id_image_path text,
  face_image_path text,
  submitted_at timestamptz,
  consented_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  review_note text,
  updated_at timestamptz not null default now(),
  constraint verification_images_for_pending check (
    status <> 'pending' or (id_image_path is not null and face_image_path is not null)
  )
);

alter table public.student_verifications enable row level security;
revoke all on table public.student_verifications from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-verification', 'student-verification', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- A signed-in student may upload only into their own UUID folder. Reading,
-- listing, and deleting are performed by the backend after checking role.
create policy "Students upload their own verification images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'student-verification'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "Students delete their own verification images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'student-verification'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
