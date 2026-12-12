-- Serialize administrator-role revocations and audit only real changes.
create or replace function public.admin_set_user_role(_user_id uuid, _role public.app_role, _grant boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_count bigint;
  v_changed bigint;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Administrator role required';
  end if;

  if not _grant and _role = 'admin' then
    -- All final-admin checks take the same transaction-scoped lock.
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

comment on function public.admin_set_user_role(uuid, public.app_role, boolean) is
  'Admin-only audited role provisioning. Serializes final-admin revocation checks and records only actual role changes.';
