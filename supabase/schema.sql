-- Soot Supabase schema. Run once in the SQL editor of the Soot project.
-- Tables: reports, staff_members. Bucket: report-photos (private).
-- The server uses the service role key, so it needs table privileges explicitly.

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  photo_path text not null,
  lat double precision not null,
  lng double precision not null,
  note text,
  classification jsonb,
  submitted_at timestamptz not null default now(),
  label text not null default 'resident_report',
  state text not null default 'published' check (state in ('published', 'hidden'))
);

alter table public.reports enable row level security;
-- No policies: only the server (service role) reads or writes reports.

create table if not exists public.staff_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.staff_members enable row level security;
-- No policies: only the server (service role) reads this table.
-- The owner adds a staff member by inserting their auth user id in the Table Editor.

-- Table privileges for the server role (service_role bypasses RLS).
grant usage on schema public to service_role;
grant select, insert, update, delete on public.reports to service_role;
grant select on public.staff_members to service_role;

-- No privileges for anon or authenticated: these tables are server-only.
revoke all on public.reports from anon, authenticated;
revoke all on public.staff_members from anon, authenticated;

insert into storage.buckets (id, name, public)
values ('report-photos', 'report-photos', false)
on conflict (id) do nothing;

-- Photos are written and removed only by the server (service role).
-- No storage policies are added, so no browser can list or read the bucket.
