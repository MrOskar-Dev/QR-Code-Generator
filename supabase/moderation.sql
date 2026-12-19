-- Run once after dynamic.sql in Supabase SQL Editor. No administrator by default.
-- Grant only after verifying the intended account under Authentication > Users:
-- insert into qr_moderation.admins(user_id) values ('YOUR-USER-UUID');
-- Revoke: delete from qr_moderation.admins where user_id = 'YOUR-USER-UUID';
begin;
create schema qr_moderation;
revoke all on schema qr_moderation from public, anon, authenticated;
create table qr_moderation.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table qr_moderation.events (
  id bigint generated always as identity primary key,
  code uuid not null references public.qr_projects(id) on delete cascade,
  actor uuid not null,
  suspended boolean not null,
  revision integer not null,
  reason text not null,
  decided_at timestamptz not null default now()
);
create index qr_moderation_code_events on qr_moderation.events(code,id desc);
revoke all on all tables in schema qr_moderation from public, anon, authenticated;
alter table qr_moderation.admins enable row level security;
alter table qr_moderation.events enable row level security;

alter table public.qr_projects add column suspended boolean not null default false,
  add constraint only_dynamic_suspension check (not suspended or destination is not null);
-- projects.sql grants column-specific writes. Never allow clients to write moderation state.
revoke update, insert on public.qr_projects from public, anon, authenticated;
grant insert(name,project,destination), update(name,project,destination) on public.qr_projects to authenticated;

create or replace function public.resolve_dynamic_qr(code uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when suspended then 'suspended' else destination end
  from public.qr_projects where id = code and destination is not null
$$;
revoke all on function public.resolve_dynamic_qr(uuid) from public, anon, authenticated;
grant execute on function public.resolve_dynamic_qr(uuid) to anon;

create function public.qr_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from qr_moderation.admins where user_id = auth.uid())
$$;

create function public.qr_review(p_code uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.qr_is_admin() then raise insufficient_privilege; end if;
  return (select jsonb_build_object('destination',destination,'suspended',suspended,
    'revision',destination_revision,'reason',(select reason from qr_moderation.events
    where code=p_code order by id desc limit 1))
    from public.qr_projects where id=p_code and destination is not null);
end $$;

create function public.qr_moderate(p_code uuid, p_revision integer, p_suspend boolean, p_reason text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare new_revision integer;
begin
  if not public.qr_is_admin() then raise insufficient_privilege; end if;
  if p_suspend is null or p_reason is null or
    (p_suspend and p_reason not in ('Phishing','Malware','Impersonation','Other abuse')) or
    (not p_suspend and p_reason not in ('Issue resolved','Report dismissed')) then
    raise exception 'Invalid decision';
  end if;
  -- Lock decision to the reviewed destination and state. Edits while suspended
  -- still increment this revision through guard_dynamic_qr and never reactivate.
  update public.qr_projects set suspended=p_suspend, destination_revision=destination_revision+1
  where id=p_code and destination is not null and suspended<>p_suspend
    and destination_revision=p_revision returning destination_revision into new_revision;
  if not found then return false; end if;
  insert into qr_moderation.events(code,actor,suspended,revision,reason)
    values (p_code,auth.uid(),p_suspend,new_revision,p_reason);
  return true;
end $$;
revoke all on function public.qr_is_admin(), public.qr_review(uuid),
  public.qr_moderate(uuid,integer,boolean,text) from public, anon, authenticated;
grant execute on function public.qr_is_admin(), public.qr_review(uuid),
  public.qr_moderate(uuid,integer,boolean,text) to authenticated;
commit;
