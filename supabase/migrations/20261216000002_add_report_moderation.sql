create or replace function public.is_report_admin()
returns boolean
language sql
stable
as $$
  select coalesce(
    (auth.jwt() ->> 'email') = 'salomongonzalo8@gmail.com',
    false
  )
$$;

revoke all on function public.is_report_admin() from public, anon;
grant execute on function public.is_report_admin() to authenticated;

create policy "administrator can delete reports"
  on public.reports
  for delete
  to authenticated
  using (public.is_report_admin());

grant delete on public.reports to authenticated;

create policy "administrator can delete report photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'report-photos'
    and public.is_report_admin()
  );
