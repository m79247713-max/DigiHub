create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
alter table public.profiles_legacy_20261129 set schema private;
alter table public.support_tickets_legacy_20261129 set schema private;
alter table public.support_messages_legacy_20261129 set schema private;
