begin;
select plan(1);

select ok(
  exists (
    select 1
    from pg_policy p
    join pg_class c on c.oid = p.polrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'storage'
      and c.relname = 'objects'
      and p.polname = 'digihub_library_teacher_delete_unlinked_own'
      and position('library_resources' in pg_get_expr(p.polqual, p.polrelid)) > 0
      and position('object_path' in pg_get_expr(p.polqual, p.polrelid)) > 0
  ),
  'teacher storage delete policy protects files referenced by library resources'
);

select * from finish();
rollback;
