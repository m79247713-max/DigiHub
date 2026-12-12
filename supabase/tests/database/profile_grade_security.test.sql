begin;

select plan(4);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', '95000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'grade-lock-student@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000002', '95000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'grade-lock-admin@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

insert into public.user_roles (user_id, role)
values ('95000000-0000-0000-0000-000000000002', 'admin');

set local role authenticated;
select set_config('request.jwt.claim.sub', '95000000-0000-0000-0000-000000000001', true);
select lives_ok(
  $$update public.profiles set grade = 9 where id = '95000000-0000-0000-0000-000000000001'$$,
  'user can initialize a previously unset grade'
);
select throws_ok(
  $$update public.profiles set grade = 10 where id = '95000000-0000-0000-0000-000000000001'$$,
  '42501',
  'Only administrators may change an assigned grade',
  'user cannot change an assigned grade to access another grade content'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '95000000-0000-0000-0000-000000000002', true);
select lives_ok(
  $$select public.admin_set_user_grade('95000000-0000-0000-0000-000000000001', 10::smallint)$$,
  'admin can reassign a user grade through the audited RPC'
);

reset role;
select is((select grade::integer from public.profiles where id = '95000000-0000-0000-0000-000000000001'),
  10, 'admin grade reassignment is persisted');

select * from finish();
rollback;
