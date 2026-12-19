-- Run once AFTER projects.sql. Existing static rows retain NULL.
begin;
alter table public.qr_projects add column destination text
  check (length(destination) between 10 and 2048
    and destination ~ '^https://[a-z0-9.-]+[.][a-z][a-z0-9-]+/'
    and destination !~ '[[:space:][:cntrl:]]');
alter table public.qr_projects add column destination_revision integer not null default 0;
grant insert(destination), update(destination) on public.qr_projects to authenticated;

-- id is a database-generated random UUID. No insert/update grant on id.
create function public.guard_dynamic_qr() returns trigger
language plpgsql set search_path = '' as $$
declare scan_url text := 'https://makeitqr.com/r/' || new.id::text;
begin
  if tg_op = 'UPDATE' and (old.destination is null) <> (new.destination is null) then
    raise exception 'Cannot change project type';
  end if;
  if new.destination is not null then
    if tg_op = 'UPDATE' and new.destination is distinct from old.destination then
      new.destination_revision := old.destination_revision + 1;
    end if;
    if tg_op = 'INSERT' then
      new.project := jsonb_build_object('version',1,'mode','classic','kind','link',
        'fields',jsonb_build_object('url',scan_url,'ink','#101828','paper','#ffffff'));
    elsif new.project->>'kind' is distinct from 'link'
       or new.project#>>'{fields,url}' is distinct from scan_url
       or new.project#>'{art,imported}' is not null then
      raise exception 'Keep the original dynamic QR link';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.guard_dynamic_qr() from public, anon, authenticated;
create trigger guard_dynamic_qr before insert or update on public.qr_projects
  for each row execute function public.guard_dynamic_qr();

-- Return one public destination only. Never grant anonymous access to projects.
create function public.resolve_dynamic_qr(code uuid) returns text
language sql stable security definer set search_path = '' as $$
  select destination from public.qr_projects where id = code and destination is not null
$$;
revoke all on function public.resolve_dynamic_qr(uuid) from public, anon, authenticated;
grant execute on function public.resolve_dynamic_qr(uuid) to anon;
commit;
