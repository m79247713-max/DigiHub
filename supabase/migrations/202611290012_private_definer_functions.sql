-- Keep privileged SECURITY DEFINER implementations out of the exposed public API schema.
-- Public RPC wrappers are SECURITY INVOKER and delegate to narrowly scoped private functions.
create schema if not exists private;
grant usage on schema private to authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all sequences in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

create or replace function private.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select _user_id is not null
     and _user_id = (select auth.uid())
     and exists (
       select 1 from public.user_roles
       where user_id = _user_id and role = _role
     );
$$;
revoke all on function private.has_role(uuid, public.app_role) from public, anon;
grant execute on function private.has_role(uuid, public.app_role) to authenticated;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.has_role(_user_id, _role);
$$;
revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

create or replace function private.admin_set_user_role(_user_id uuid, _role public.app_role, _grant boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_count bigint;
begin
  if auth.uid() is null or not private.has_role(auth.uid(), 'admin') then
    raise exception 'Administrator role required' using errcode = '42501';
  end if;
  if _user_id is null or _role is null or _grant is null then
    raise exception 'User, role and grant flag are required' using errcode = '22004';
  end if;

  if not _grant and _role = 'admin' then
    select count(*) into v_admin_count
    from public.user_roles where role = 'admin';
    if v_admin_count <= 1 then
      raise exception 'Cannot revoke the final administrator role';
    end if;
  end if;

  if _grant then
    insert into public.user_roles (user_id, role, granted_by)
    values (_user_id, _role, auth.uid())
    on conflict (user_id, role) do nothing;
  else
    delete from public.user_roles where user_id = _user_id and role = _role;
  end if;

  insert into public.audit_events (actor_id, action, target_type, target_id, metadata)
  values (
    auth.uid(),
    case when _grant then 'role.granted' else 'role.revoked' end,
    'user',
    _user_id::text,
    jsonb_build_object('role', _role::text)
  );
end;
$$;
revoke all on function private.admin_set_user_role(uuid, public.app_role, boolean) from public, anon;
grant execute on function private.admin_set_user_role(uuid, public.app_role, boolean) to authenticated;

create or replace function public.admin_set_user_role(_user_id uuid, _role public.app_role, _grant boolean)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.admin_set_user_role(_user_id, _role, _grant);
$$;
revoke all on function public.admin_set_user_role(uuid, public.app_role, boolean) from public, anon;
grant execute on function public.admin_set_user_role(uuid, public.app_role, boolean) to authenticated;

create or replace function private.submit_exam_attempt(_attempt_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submitted_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  update public.exam_attempts a
  set status = 'submitted', submitted_at = now()
  from public.exams e
  where a.id = _attempt_id
    and a.exam_id = e.id
    and a.student_id = auth.uid()
    and a.status = 'in_progress'
    and (e.closes_at is null or now() < e.closes_at)
    and (e.duration_seconds is null or now() < a.started_at + make_interval(secs => e.duration_seconds))
  returning a.submitted_at into v_submitted_at;

  if v_submitted_at is null then
    raise exception 'Attempt cannot be submitted' using errcode = '42501';
  end if;
  return v_submitted_at;
end;
$$;
revoke all on function private.submit_exam_attempt(uuid) from public, anon;
grant execute on function private.submit_exam_attempt(uuid) to authenticated;

create or replace function public.submit_exam_attempt(_attempt_id uuid)
returns timestamptz
language sql
security invoker
set search_path = ''
as $$
  select private.submit_exam_attempt(_attempt_id);
$$;
revoke all on function public.submit_exam_attempt(uuid) from public, anon;
grant execute on function public.submit_exam_attempt(uuid) to authenticated;

comment on schema private is 'Non-API schema for narrowly scoped privileged functions and archived legacy data.';
comment on function private.admin_set_user_role(uuid, public.app_role, boolean) is
  'Private admin-only audited role operation; caller identity and admin role are checked inside the definer function.';
comment on function private.submit_exam_attempt(uuid) is
  'Private operation that submits only the authenticated caller own active exam attempt.';
