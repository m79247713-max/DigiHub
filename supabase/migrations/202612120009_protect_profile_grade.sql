-- Grade is an access-control attribute: users may initialize it once, but only admins may change it later.
create or replace function public.guard_profile_grade_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.grade is distinct from old.grade
    and old.grade is not null
    and not public.has_role((select auth.uid()), 'admin') then
    raise exception 'Only administrators may change an assigned grade'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger guard_profile_grade_change_trigger
before update of grade on public.profiles
for each row execute function public.guard_profile_grade_change();

revoke all on function public.guard_profile_grade_change() from public, anon, authenticated;

create or replace function private.admin_set_user_grade(_user_id uuid, _grade smallint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changed bigint;
begin
  if auth.uid() is null or not private.has_role(auth.uid(), 'admin') then
    raise exception 'Administrator role required' using errcode = '42501';
  end if;
  if _user_id is null or _grade is null or _grade < 1 or _grade > 12 then
    raise exception 'A valid user and grade from 1 to 12 are required' using errcode = '22023';
  end if;

  update public.profiles
  set grade = _grade, updated_at = now()
  where id = _user_id and grade is distinct from _grade;
  get diagnostics v_changed = row_count;

  if v_changed > 0 then
    insert into public.audit_events (actor_id, action, target_type, target_id, metadata)
    values (
      auth.uid(), 'profile.grade_changed', 'user', _user_id::text,
      jsonb_build_object('grade', _grade)
    );
  end if;
end;
$$;

revoke all on function private.admin_set_user_grade(uuid, smallint) from public, anon, authenticated;
grant execute on function private.admin_set_user_grade(uuid, smallint) to authenticated;

create or replace function public.admin_set_user_grade(_user_id uuid, _grade smallint)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.admin_set_user_grade(_user_id, _grade);
$$;

revoke all on function public.admin_set_user_grade(uuid, smallint) from public, anon;
grant execute on function public.admin_set_user_grade(uuid, smallint) to authenticated;

comment on function private.admin_set_user_grade(uuid, smallint) is
  'Admin-only grade assignment with audit logging; profile owners may initialize a missing grade but cannot later alter it.';
