-- Archive legacy tables only when they exist (live migration and clean local CI both work).
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

do $$
begin
  if to_regclass('public.profiles_legacy_20261129') is not null then
    alter table public.profiles_legacy_20261129 set schema private;
  end if;
  if to_regclass('public.support_tickets_legacy_20261129') is not null then
    alter table public.support_tickets_legacy_20261129 set schema private;
  end if;
  if to_regclass('public.support_messages_legacy_20261129') is not null then
    alter table public.support_messages_legacy_20261129 set schema private;
  end if;
end
$$;
