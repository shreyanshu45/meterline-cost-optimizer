create table if not exists public.reports (
  id text primary key,
  public_report jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "service role manages reports"
on public.reports
for all
to service_role
using (true)
with check (true);
