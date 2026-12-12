begin;

select plan(6);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  '92000000-0000-0000-0000-000000000001',
  'authenticated', 'authenticated', 'exam-guard-teacher@example.test', '',
  now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);

insert into public.user_roles (user_id, role)
values ('92000000-0000-0000-0000-000000000001', 'teacher');

insert into public.questions (id, author_id, subject, grade, chapter, stem, publication_state)
values (
  '92000000-0000-0000-0000-000000000011',
  '92000000-0000-0000-0000-000000000001',
  'علوم', 9, 'فصل ۱', '{"text":"original question"}'::jsonb, 'approved'
);

insert into public.question_answer_keys (question_id, answer_payload)
values ('92000000-0000-0000-0000-000000000011', '{"correct":"A"}'::jsonb);

insert into public.exams (id, author_id, title, state, opens_at, closes_at, duration_seconds)
values (
  '92000000-0000-0000-0000-000000000021',
  '92000000-0000-0000-0000-000000000001',
  'آزمون قفل‌شده', 'draft', now() - interval '1 minute', now() + interval '1 hour', 1800
);

insert into public.exam_questions (exam_id, question_id, position, points)
values (
  '92000000-0000-0000-0000-000000000021',
  '92000000-0000-0000-0000-000000000011',
  0, 1
);

update public.exams set state = 'published'
where id = '92000000-0000-0000-0000-000000000021';

select throws_ok(
  $$update public.exams set title = 'عنوان دستکاری‌شده' where id = '92000000-0000-0000-0000-000000000021'$$,
  'P0001',
  'Published exam content and schedule are immutable',
  'published exam content cannot be edited'
);

select lives_ok(
  $$update public.exams set state = 'closed' where id = '92000000-0000-0000-0000-000000000021'$$,
  'published exam may transition to closed'
);

select throws_ok(
  $$update public.exams set title = 'عنوان جدید' where id = '92000000-0000-0000-0000-000000000021'$$,
  'P0001',
  'A closed exam is immutable',
  'closed exam cannot be edited'
);

select throws_ok(
  $$update public.exam_questions set points = 2 where exam_id = '92000000-0000-0000-0000-000000000021' and question_id = '92000000-0000-0000-0000-000000000011'$$,
  'P0001',
  'Questions of a published or closed exam cannot be changed',
  'closed exam question membership and scoring cannot be changed'
);

select throws_ok(
  $$update public.questions set stem = '{"text":"tampered"}'::jsonb where id = '92000000-0000-0000-0000-000000000011'$$,
  'P0001',
  'Question content used by a published or closed exam is immutable',
  'question content used by a closed exam cannot be edited'
);

select throws_ok(
  $$update public.question_answer_keys set answer_payload = '{"correct":"B"}'::jsonb where question_id = '92000000-0000-0000-0000-000000000011'$$,
  'P0001',
  'Answer keys used by a published or closed exam are immutable',
  'answer keys used by a closed exam cannot be edited'
);

select * from finish();
rollback;
