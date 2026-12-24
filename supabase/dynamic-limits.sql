-- Apply once after validate-destination.sql. No historical usage is imported.
begin;
set local lock_timeout = '3s';
create schema qr_limits;
revoke all on schema qr_limits from public, anon, authenticated;

create table qr_limits.overrides (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  create_minute integer not null default 10 check (create_minute > 0),
  create_day integer not null default 100 check (create_day >= create_minute),
  edit_minute integer not null default 15 check (edit_minute > 0),
  edit_day integer not null default 200 check (edit_day >= edit_minute)
);

-- One row per account and operation. Never store destinations or scanner data.
create table qr_limits.usage (
  owner_id uuid references auth.users(id) on delete cascade,
  operation text check (operation in ('create','edit')),
  stamps timestamptz[] not null default '{}',
  primary key (owner_id, operation)
);
revoke all on qr_limits.usage, qr_limits.overrides from public, anon, authenticated;
alter table qr_limits.usage enable row level security;
alter table qr_limits.overrides enable row level security;

create function qr_limits.check_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  op text;
  config qr_limits.overrides%rowtype;
  per_minute integer;
  per_day integer;
  history timestamptz[];
  at_time timestamptz;
  retry_at timestamptz;
  n integer;
begin
  if new.destination is null then return new; end if;
  if tg_op = 'UPDATE' then
    if new.destination is not distinct from old.destination then return new; end if;
    op := 'edit';
  else
    op := 'create';
  end if;

  -- Serialize writers for the same owner and operation, including first use.
  insert into qr_limits.usage(owner_id,operation) values(new.owner_id,op)
    on conflict (owner_id,operation) do nothing;
  select stamps into strict history from qr_limits.usage
    where owner_id=new.owner_id and operation=op for update;
  select * into config from qr_limits.overrides where owner_id=new.owner_id;
  if op = 'create' then
    per_minute := coalesce(config.create_minute,10);
    per_day := coalesce(config.create_day,100);
  else
    per_minute := coalesce(config.edit_minute,15);
    per_day := coalesce(config.edit_day,200);
  end if;

  at_time := clock_timestamp();
  history := array(select stamp from unnest(history) as t(stamp)
    where stamp > at_time - interval '24 hours' order by stamp);
  n := cardinality(history);
  -- Out-of-range array indexes yield NULL. Also works after lowering a limit.
  retry_at := greatest(history[n-per_minute+1] + interval '60 seconds',
                       history[n-per_day+1] + interval '24 hours');
  if retry_at > at_time then
    raise sqlstate 'PT429' using message='dynamic_' || op || '_limit',
      detail=ceil(extract(epoch from retry_at-at_time))::integer::text;
  end if;
  update qr_limits.usage set stamps=array_append(history,at_time)
    where owner_id=new.owner_id and operation=op;
  return new;
end $$;
revoke all on function qr_limits.check_write() from public, anon, authenticated;

-- Count only actual writes. Rejection rolls back the entire statement.
create trigger limit_dynamic_writes after insert or update of destination
  on public.qr_projects for each row execute function qr_limits.check_write();
commit;
