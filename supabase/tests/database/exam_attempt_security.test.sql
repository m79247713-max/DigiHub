begin;

select plan(6);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', '94000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'attempt-security-student@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '94000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'attempt-security-teacher@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

insert into public.user_roles (user_id, role)
values ('94000000-0000-0000-0000-000000000002', 'teacher');

insert into public.questions (id, author_id, subject, grade, chapter, stem, publication_state)
values (
  '94000000-0000-0000-0000-000000000011',
  '94000000-0000-0000-0000-000000000002',
  'علوم', 9, 'فصل ۱', '{"text":"Attempt security question"}'::jsonb, 'approved'
);

insert into public.question_answer_keys (question_id, answer_payload)
values ('94000000-0000-0000-0000-000000000011', '{"correct":"A"}'::jsonb);

insert into public.exams (id, author_id, title, state, opens_at, closes_at, duration_seconds)
values (
  '94000000-0000-0000-0000-000000000021',
  '94000000-0000-0000-0000-000000000002',
  'Attempt security exam', 'draft', now() - interval '1 minute', now() + interval '1 hour', 1800
);

insert into public.exam_questions (exam_id, question_id, position, points)
values (
  '94000000-0000-0000-0000-000000000021',
  '94000000-0000-0000-0000-000000000011',
  0, 1
);

update public.exams set state = 'published'
where id = '94000000-0000-0000-0000-000000000021';

set local role authenticated;
select set_config('request.jwt.claim.sub', '94000000-0000-0000-0000-000000000001', true);

select is((select count(*)::integer from public.question_answer_keys), 0,
  'student cannot read answer keys');

insert into public.exam_attempts (id, exam_id, student_id, score, result_payload, submitted_at, status)
values (
  '94000000-0000-0000-0000-000000000031',
  '94000000-0000-0000-0000-000000000021',
  '94000000-0000-0000-0000-000000000001',
  100, '{"forged":true}'::jsonb, now(), 'expired'
);

select is((select status from public.exam_attempts where id = '94000000-0000-0000-0000-000000000031'),
  'in_progress', 'client cannot forge attempt status');
select is((select score is null and result_payload is null and submitted_at is null
  from public.exam_attempts where id = '94000000-0000-0000-0000-000000000031'),
  true, 'client cannot forge score or server result fields');

insert into public.exam_attempt_answers (attempt_id, question_id, answer_payload)
values (
  '94000000-0000-0000-0000-000000000031',
  '94000000-0000-0000-0000-000000000011',
  '{"selected":"A"}'::jsonb
);

select lives_ok(
  $q$select public.submit_exam_attempt('94000000-0000-0000-0000-000000000031')$q$,
  'student can submit own active attempt through the protected RPC'
);
select is((select status from public.exam_attempts where id = '94000000-0000-0000-0000-000000000031'),
  'submitted', 'protected RPC changes attempt status to submitted');

update public.exam_attempt_answers set answer_payload = '{"selected":"B"}'::jsonb
where attempt_id = '94000000-0000-0000-0000-000000000031';
select is((select answer_payload from public.exam_attempt_answers
  where attempt_id = '94000000-0000-0000-0000-000000000031'),
  '{"selected":"A"}'::jsonb, 'student cannot change answers after submission');

reset role;
select * from finish();
rollback;
