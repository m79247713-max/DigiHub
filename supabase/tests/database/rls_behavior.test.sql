begin;

select plan(5);

-- Isolated fixtures; auth provisioning creates each profile and baseline student role.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', '90000000-0000-0000-0000-000000000009', 'authenticated', 'authenticated', 'rls-grade9@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '90000000-0000-0000-0000-000000000010', 'authenticated', 'authenticated', 'rls-grade10@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '90000000-0000-0000-0000-000000000011', 'authenticated', 'authenticated', 'rls-teacher@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

update public.profiles set grade = 9 where id = '90000000-0000-0000-0000-000000000009';
update public.profiles set grade = 10 where id = '90000000-0000-0000-0000-000000000010';
insert into public.user_roles (user_id, role)
values ('90000000-0000-0000-0000-000000000011', 'teacher');

insert into public.questions (id, author_id, subject, grade, chapter, stem, publication_state)
values
  ('91000000-0000-0000-0000-000000000009', '90000000-0000-0000-0000-000000000011', 'ریاضی', 9, 'فصل ۱', '{"text":"grade nine"}'::jsonb, 'approved'),
  ('91000000-0000-0000-0000-000000000010', '90000000-0000-0000-0000-000000000011', 'ریاضی', 10, 'فصل ۱', '{"text":"grade ten"}'::jsonb, 'approved'),
  ('91000000-0000-0000-0000-000000000000', '90000000-0000-0000-0000-000000000011', 'ریاضی', null, 'عمومی', '{"text":"grade neutral"}'::jsonb, 'approved');

insert into public.question_explanations (question_id, explanation)
values
  ('91000000-0000-0000-0000-000000000009', '{"text":"private explanation 9"}'::jsonb),
  ('91000000-0000-0000-0000-000000000010', '{"text":"private explanation 10"}'::jsonb),
  ('91000000-0000-0000-0000-000000000000', '{"text":"private explanation neutral"}'::jsonb);

set local role authenticated;
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000009', true);
select is((select count(*)::integer from public.questions), 2, 'grade 9 student sees only grade 9 and grade-neutral approved questions');
select is((select count(*)::integer from public.questions where id = '91000000-0000-0000-0000-000000000010'), 0, 'grade 9 student cannot read grade 10 question rows');
select is((select count(*)::integer from public.question_explanations), 0, 'student cannot read answer explanations');

reset role;
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000011', true);
set local role authenticated;
select is((select count(*)::integer from public.questions), 3, 'teacher author retains access to authored questions across grades');
select is((select count(*)::integer from public.question_explanations), 3, 'teacher author can read explanations for authored questions');

reset role;
select * from finish();
rollback;
