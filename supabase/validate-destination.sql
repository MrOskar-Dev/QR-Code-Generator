-- Run once after moderation.sql. No backfill or changes to printed IDs.
begin;
create function public.validate_qr_destination() returns trigger
language plpgsql set search_path = '' as $$
declare
  target text := new.destination;
  host text := split_part(target, '/', 3);
begin
  if target is null then return new; end if;
  -- Keep emergency suspension possible even for a legacy invalid URL.
  if tg_op = 'UPDATE' and target is not distinct from old.destination
     and not (old.suspended and not new.suspended) then return new; end if;

  -- Accept the serialized HTTPS form emitted by destination(). The original
  -- dynamic.sql constraint also requires the slash after the hostname.
  if length(target) > 2048 or target !~ '^https://[a-z0-9.-]+/'
     or target ~ '[[:space:][:cntrl:]]' or strpos(target, chr(92)) > 0
     or length(host) > 253
     or host !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z][a-z0-9-]{0,61}[a-z0-9]$'
     or host ~ '[.](local|localhost|internal|lan|home|invalid)$'
     or host ~ '(^|[.])home[.]arpa$'
     or (host ~ '(^|[.])makeitqr[.]com$' and target !~ '^https://[^/]+/([?#]|$)') then
    raise exception 'Invalid QR destination' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.validate_qr_destination() from public, anon, authenticated;
create trigger validate_qr_destination before insert or update of destination, suspended
  on public.qr_projects for each row execute function public.validate_qr_destination();
commit;
