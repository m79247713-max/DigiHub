begin;

select plan(3);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', '93000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'exam-author-teacher@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '93000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'exam-content-admin@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

insert into public.user_roles (user_id, role)
values
  ('93000000-0000-0000-0000-000000000001', 'teacher'),
  ('93000000-0000-0000-0000-000000000002', 'admin');

insert into public.questions (id, author_id, subject, grade, chapter, stem, publication_state)
values
  ('93000000-0000-0000-0000-000000000031', '93000000-0000-0000-0000-000000000001', 'علوم', 9, 'فصل ۱', '{"text":"Q1"}'::jsonb, 'approved'),
  ('93000000-0000-0000-0000-000000000032', '93000000-0000-0000-0000-000000000001', 'علوم', 9, 'فصل ۱', '{"text":"Q2"}'::jsonb, 'approved'),
  ('93000000-0000-0000-0000-000000000033', '93000000-0000-0000-0000-000000000001', 'علوم', 9, 'فصل ۱', '{"text":"Q3"}'::jsonb, 'approved');

insert into public.exams (id, author_id, title, state)
values (
  '93000000-0000-0000-0000-000000000021',
  '93000000-0000-0000-0000-000000000001',
  'Draft authorization test', 'draft'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '93000000-0000-0000-0000-000000000001', true);
select lives_ok(
  $$insert into public.exam_questions (exam_id, question_id, position, points)
    values ('93000000-0000-0000-0000-000000000021', '93000000-0000-0000-0000-000000000031', 0, 1)$$,
  'active teacher author can add questions to own draft exam'
);

reset role;
delete from public.user_roles
where user_id = '93000000-0000-0000-0000-000000000001' and role = 'teacher';
set local role authenticated;
select set_config('request.jwt.claim.sub', '93000000-0000-0000-0000-000000000001', true);
select throws_ok(
  $$insert into public.exam_questions (exam_id, question_id, position, points)
    values ('93000000-0000-0000-0000-000000000021', '93000000-0000-0000-0000-000000000032', 1, 1)$$,
  '42501',
  null,
  'former teacher cannot add questions after teacher role is revoked'
);

reset role;
select set_config('request.jwt.claim.sub', '93000000-0000-0000-0000-000000000002', true);
set local role authenticated;
select lives_ok(
  $$insert into public.exam_questions (exam_id, question_id, position, points)
    values ('93000000-0000-0000-0000-000000000021', '93000000-0000-0000-0000-000000000033', 2, 1)$$,
  'admin can manage draft exam contents without being its author'
);

reset role;
select * from finish();
rollback;
