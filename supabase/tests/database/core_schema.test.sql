begin;

select plan(10);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'user_roles', 'role assignments table exists');
select has_table('public', 'planner_entries', 'planner entries table exists');
select has_table('public', 'study_sessions', 'study sessions table exists');
select has_table('public', 'questions', 'question bank table exists');
select has_table('public', 'question_answer_keys', 'answer keys are stored separately');
select has_table('public', 'exams', 'exams table exists');
select has_table('public', 'exam_attempts', 'exam attempts table exists');
select has_table('public', 'support_tickets', 'support tickets table exists');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.question_answer_keys'::regclass),
  'answer-key table has row-level security enabled'
);

select * from finish();
rollback;
