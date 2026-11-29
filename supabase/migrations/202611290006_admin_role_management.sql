-- Central admin user directory and audited role assignment through a trusted RPC.
create policy "profiles_admin_read" on public.profiles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create policy "roles_admin_read_all" on public.user_roles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create function public.admin_set_user_role(_user_id uuid, _role public.app_role, _grant boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_count bigint;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Administrator role required';
  end if;

  if not _grant and _role = 'admin' then
    select count(*) into v_admin_count from public.user_roles where role = 'admin';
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

revoke all on function public.admin_set_user_role(uuid, public.app_role, boolean) from public;
grant execute on function public.admin_set_user_role(uuid, public.app_role, boolean) to authenticated;

comment on function public.admin_set_user_role(uuid, public.app_role, boolean) is
  'Admin-only audited role provisioning. Prevents removal of the final admin account.';
