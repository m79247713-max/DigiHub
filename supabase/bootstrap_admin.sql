-- Run manually in the Supabase SQL Editor as the project owner, after creating the admin account.
-- Replace the placeholder with the exact email address of the first administrator.
do $$
declare
  v_admin_email text := 'replace-with-admin-email@example.com';
  v_admin_id uuid;
begin
  if v_admin_email = 'replace-with-admin-email@example.com' then
    raise exception 'Set v_admin_email to the first administrator account before running this script';
  end if;

  select id into v_admin_id
  from auth.users
  where lower(email) = lower(v_admin_email)
  limit 1;

  if v_admin_id is null then
    raise exception 'No authenticated user found for the configured administrator email';
  end if;

  insert into public.user_roles (user_id, role, granted_by)
  values (v_admin_id, 'admin', v_admin_id)
  on conflict (user_id, role) do nothing;

  insert into public.audit_events (actor_id, action, target_type, target_id, metadata)
  values (v_admin_id, 'role.bootstrap', 'user', v_admin_id::text,
          jsonb_build_object('role', 'admin', 'method', 'owner_sql_editor'));
end;
$$;
