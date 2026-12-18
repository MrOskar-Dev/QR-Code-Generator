-- Initial schema already applied in the MakeItQR Supabase project.
begin;
create table public.qr_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  project jsonb not null check (jsonb_typeof(project) = 'object'),
  created_at timestamptz not null default now()
);
create index qr_projects_owner on public.qr_projects (owner_id, created_at desc);
alter table public.qr_projects enable row level security;
revoke all on public.qr_projects from public, anon, authenticated;
grant select, delete, insert (name, project), update (name, project)
on public.qr_projects to authenticated;
create policy own_projects on public.qr_projects
for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
commit;
