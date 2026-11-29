-- Evaluate Supabase Auth identity helpers once per statement rather than per row.
-- This is a semantics-preserving RLS performance optimization.
do $$
declare
  policy_row record;
  using_expression text;
  check_expression text;
  alter_sql text;
begin
  for policy_row in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (
        coalesce(qual, '') like '%auth.uid()%'
        or coalesce(with_check, '') like '%auth.uid()%'
      )
  loop
    using_expression := case
      when policy_row.qual is null then ''
      else format(
        ' USING (%s)',
        replace(policy_row.qual, 'auth.uid()', '(select auth.uid())')
      )
    end;
    check_expression := case
      when policy_row.with_check is null then ''
      else format(
        ' WITH CHECK (%s)',
        replace(policy_row.with_check, 'auth.uid()', '(select auth.uid())')
      )
    end;
    alter_sql := format(
      'ALTER POLICY %I ON %I.%I%s%s',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename,
      using_expression,
      check_expression
    );
    execute alter_sql;
  end loop;
end
$$;
