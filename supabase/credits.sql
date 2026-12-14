begin;
create table if not exists public.qr_credits (
  owner uuid not null references auth.users(id) on delete cascade,
  operation text primary key,
  state text not null check(state in ('paid','pending','spent','failed')),
  created_at timestamptz not null default now()
);
create index if not exists qr_owner on public.qr_credits(owner,created_at);
alter table public.qr_credits enable row level security;
revoke all on public.qr_credits from public,anon,authenticated;

alter table public.qr_credits add column if not exists is_test boolean not null default false;
drop function if exists public.qr_wallet(uuid,text,text);

-- All mutations for an account, including concurrent Stripe deliveries, serialize here.
create or replace function public.qr_wallet(uid uuid, action text, ref text default null, sandbox boolean default false)
returns integer language plpgsql security definer set search_path = '' as $$
declare balance integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
  update public.qr_credits set state='failed' where owner=uid and is_test=sandbox and state='pending'
    and created_at < now()-interval '5 minutes';
  if action='purchase' then
    insert into public.qr_credits(owner,is_test,operation,state) values(uid,sandbox,'stripe:'||ref,'paid')
      on conflict(operation) do nothing;
  elsif action in ('spent','failed') then
    update public.qr_credits set state=action where owner=uid and is_test=sandbox and operation='job:'||ref and state='pending';
    if not found then raise exception 'Unknown or settled generation'; end if;
  elsif action not in ('balance','reserve') then raise exception 'Invalid action';
  end if;
  select coalesce(sum(case state when 'paid' then 20 when 'failed' then 0 else -1 end),0)
    into balance from public.qr_credits where owner=uid and is_test=sandbox;
  if action='reserve' then
    if balance < 1 then return -1; end if;
    if exists(select from public.qr_credits where owner=uid and is_test=sandbox and state='pending')
      or (select count(*) from public.qr_credits where owner=uid and is_test=sandbox and state<>'paid'
        and created_at > now()-interval '1 minute') >= 5 then return -2; end if;
    insert into public.qr_credits(owner,is_test,operation,state) values(uid,sandbox,'job:'||ref,'pending')
      on conflict(operation) do nothing;
    if not found then return -3; end if;
    balance := balance-1;
  end if;
  return balance;
end $$;
revoke all on function public.qr_wallet(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.qr_wallet(uuid,text,text,boolean) to service_role;
commit;
