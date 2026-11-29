-- DigiHub live hardening: prevent anonymous table/function access and role probing.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select _user_id = auth.uid()
     and exists (
       select 1 from public.user_roles
       where user_id = _user_id and role = _role
     );
$$;
revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
revoke all on function public.audit_content_review_transition() from public, anon, authenticated;
revoke all on function public.protect_exam_attempt_server_fields() from public, anon, authenticated;
revoke all on function public.guard_exam_answer_write() from public, anon, authenticated;

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon;

alter default privileges for role postgres in schema public
  revoke all on tables from anon;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, public;

grant usage on schema public to authenticated;
