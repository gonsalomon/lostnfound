create table public.reports (
  id uuid primary key default gen_random_uuid(),
  report_type text not null check (report_type in ('lost', 'found')),
  title text not null check (length(btrim(title)) > 0),
  description text not null check (length(btrim(description)) > 0),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  radius_m double precision,
  photo_path text,
  creator_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint reports_radius_matches_type check (
    (report_type = 'lost' and radius_m is not null and radius_m > 0)
    or (report_type = 'found' and radius_m is null)
  )
);

create index reports_type_created_at_idx
  on public.reports (report_type, created_at desc);

alter table public.reports enable row level security;

create policy "authenticated users can read reports"
  on public.reports
  for select
  to authenticated
  using (true);

create policy "users can insert their own reports"
  on public.reports
  for insert
  to authenticated
  with check (creator_id = (select auth.uid()));

revoke all on public.reports from anon, public;
grant select, insert on public.reports to authenticated;
