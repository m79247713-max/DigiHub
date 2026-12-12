-- Harden the private privileged implementation while preserving the public
-- SECURITY INVOKER wrapper defined in 202611290012_private_definer_functions.sql.
create or replace function private.admin_set_user_role(_user_id uuid, _role public.app_role, _grant boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_count bigint;
  v_changed bigint;
begin
  if auth.uid() is null or not private.has_role(auth.uid(), 'admin') then
    raise exception 'Administrator role required' using errcode = '42501';
  end if;

  if _user_id is null or _role is null or _grant is null then
    raise exception 'User, role and grant flag are required' using errcode = '22004';
  end if;

  if not _grant and _role = 'admin' then
    -- Serialize all final-admin checks and revocations in this transaction.
    perform pg_advisory_xact_lock(hashtextextended('digihub-final-admin-role-guard', 0));
    select count(*) into v_admin_count
    from public.user_roles
    where role = 'admin';
    if v_admin_count <= 1 then
      raise exception 'Cannot revoke the final administrator role';
    end if;
  end if;

  if _grant then
    insert into public.user_roles (user_id, role, granted_by)
    values (_user_id, _role, auth.uid())
    on conflict (user_id, role) do nothing;
  else
    delete from public.user_roles
    where user_id = _user_id and role = _role;
  end if;

  get diagnostics v_changed = row_count;

  if v_changed > 0 then
    insert into public.audit_events (actor_id, action, target_type, target_id, metadata)
    values (
      auth.uid(),
      case when _grant then 'role.granted' else 'role.revoked' end,
      'user',
      _user_id::text,
      jsonb_build_object('role', _role::text)
    );
  end if;
end;
$$;

revoke all on function private.admin_set_user_role(uuid, public.app_role, boolean) from public, anon;
grant execute on function private.admin_set_user_role(uuid, public.app_role, boolean) to authenticated;

comment on function private.admin_set_user_role(uuid, public.app_role, boolean) is
  'Private admin-only role operation. Serializes final-admin revocation checks and audits only actual changes.';
