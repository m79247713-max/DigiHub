begin;

select plan(64);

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

select has_table('public', 'exam_attempt_answers', 'student attempt answers table exists');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.exam_attempt_answers'::regclass),
  'attempt answers have row-level security enabled'
);

select has_table('public', 'student_notes', 'private student notes table exists');
select ok((select relrowsecurity from pg_class where oid = 'public.student_notes'::regclass), 'student notes have RLS enabled');
select has_table('public', 'revision_items', 'revision notebook table exists');
select ok((select relrowsecurity from pg_class where oid = 'public.revision_items'::regclass), 'revision items have RLS enabled');
select has_table('public', 'library_resources', 'educational library catalogue exists');
select ok((select relrowsecurity from pg_class where oid = 'public.library_resources'::regclass), 'library catalogue has RLS enabled');
select has_table('public', 'competition_events', 'scientific competitions catalogue exists');
select has_table('public', 'portfolio_items', 'student portfolio table exists');
select has_table('public', 'competition_registrations', 'competition registrations table exists');
select has_table('public', 'notifications', 'private notifications table exists');
select ok(
  exists (select 1 from pg_trigger where tgname = 'on_auth_user_created_create_digihub_profile' and not tgisinternal),
  'new auth users receive a profile and student role'
);

select has_column('public', 'support_tickets', 'initial_message', 'support tickets store the opening message');

select ok(
  exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'admin_set_user_role'),
  'audited administrator role-management function exists'
);

select ok(
  exists (select 1 from pg_trigger where tgname = 'audit_question_review_transition' and not tgisinternal),
  'question approval transitions are audit logged'
);

select ok(
  exists (select 1 from storage.buckets where id = 'digihub-library' and public = false),
  'educational library bucket is private'
);

select ok(
  exists (select 1 from pg_policy where polname = 'competition_registration_withdraw_own'),
  'students can withdraw their own competition registrations'
);


-- Privileged implementations must remain outside the exposed API schema.
select ok(
  not (select prosecdef from pg_proc where oid = 'public.has_role(uuid, public.app_role)'::regprocedure),
  'public role-check RPC is SECURITY INVOKER'
);
select ok(
  not (select prosecdef from pg_proc where oid = 'public.admin_set_user_role(uuid, public.app_role, boolean)'::regprocedure),
  'public admin RPC is SECURITY INVOKER'
);
select ok(
  not (select prosecdef from pg_proc where oid = 'public.submit_exam_attempt(uuid)'::regprocedure),
  'public exam-submit RPC is SECURITY INVOKER'
);
select ok(
  (select prosecdef from pg_proc where oid = 'private.has_role(uuid, public.app_role)'::regprocedure),
  'privileged role helper is isolated in the private schema'
);
select ok(
  not has_function_privilege('anon', 'private.has_role(uuid, public.app_role)', 'EXECUTE'),
  'anonymous callers cannot execute the private role helper'
);
select ok(
  has_function_privilege('authenticated', 'private.has_role(uuid, public.app_role)', 'EXECUTE'),
  'authenticated requests can use the private helper through validated wrappers and RLS'
);

select ok(
  (select prosecdef from pg_proc where oid = 'private.admin_set_user_role(uuid, public.app_role, boolean)'::regprocedure),
  'private admin role implementation is SECURITY DEFINER'
);
select ok(
  pg_get_functiondef('private.admin_set_user_role(uuid, public.app_role, boolean)'::regprocedure) like '%pg_advisory_xact_lock%',
  'final administrator revocation is transaction-serialized'
);
select ok(
  pg_get_functiondef('private.admin_set_user_role(uuid, public.app_role, boolean)'::regprocedure) like '%v_changed > 0%',
  'role audit events are written only after an actual role change'
);
select ok(
  exists (select 1 from pg_policy where polname = 'profiles_admin_read'),
  'administrators can read profile display names for moderation'
);
select has_column('public', 'questions', 'review_note', 'questions store moderator feedback');
select has_column('public', 'library_resources', 'review_note', 'library resources store moderator feedback');

select ok(
  (select prosecdef from pg_proc where oid = 'public.guard_published_exam_question_content()'::regprocedure)
    and exists (select 1 from pg_trigger
      where tgname = 'guard_published_exam_question_content_trigger'
        and tgrelid = 'public.questions'::regclass and not tgisinternal),
  'question content used by published exams is protected by a privileged trigger'
);


select ok(
  (select prosecdef from pg_proc where oid = 'public.guard_published_exam_question_write()'::regprocedure),
  'exam-question integrity trigger uses a privileged database check'
);
select ok(
  (select prosecdef from pg_proc where oid = 'public.guard_published_exam_answer_key_write()'::regprocedure),
  'answer-key integrity trigger checks across row-security boundaries'
);
select ok(
  not has_function_privilege('authenticated', 'public.guard_published_exam_question_write()', 'EXECUTE'),
  'authenticated clients cannot execute the exam-question trigger function'
);
select ok(
  not has_function_privilege('authenticated', 'public.guard_published_exam_answer_key_write()', 'EXECUTE'),
  'authenticated clients cannot execute the answer-key trigger function'
);


select ok(
  exists (select 1 from pg_policy
    where polname = 'exams_author_update'
      and polrelid = 'public.exams'::regclass
      and pg_get_expr(polqual, polrelid) like '%draft%'
      and pg_get_expr(polwithcheck, polrelid) like '%scheduled%'),
  'teachers can edit exams only while they are draft or scheduled'
);
select ok(
  exists (select 1 from pg_trigger
    where tgname = 'guard_exam_state_transition_trigger'
      and tgrelid = 'public.exams'::regclass and not tgisinternal),
  'published and closed exam state transitions are guarded'
);
select ok(
  exists (select 1 from pg_trigger
    where tgname = 'guard_published_exam_question_write_trigger'
      and tgrelid = 'public.exam_questions'::regclass and not tgisinternal),
  'exam question membership is frozen after publication'
);
select ok(
  exists (select 1 from pg_trigger
    where tgname = 'guard_published_exam_answer_key_write_trigger'
      and tgrelid = 'public.question_answer_keys'::regclass and not tgisinternal),
  'answer keys used by published exams are frozen'
);
select ok(
  exists (select 1 from pg_policy
    where polname = 'exam_questions_staff_manage'
      and polrelid = 'public.exam_questions'::regclass
      and pg_get_expr(polqual, polrelid) like '%draft%'
      and pg_get_expr(polqual, polrelid) like '%scheduled%'),
  'staff can manage exam questions only before publication'
);


select ok(
  exists (select 1 from pg_policy
    where polname = 'digihub_library_approved_or_owner_read'
      and polrelid = 'storage.objects'::regclass
      and pg_get_expr(polqual, polrelid) like '%profiles%'
      and pg_get_expr(polqual, polrelid) like '%grade%'),
  'private library object reads enforce the profile grade'
);
select ok(
  exists (select 1 from pg_policy
    where polname = 'digihub_library_approved_or_owner_read'
      and polrelid = 'storage.objects'::regclass
      and pg_get_expr(polqual, polrelid) like '%review_status%'),
  'private library object reads require approved resource status for students'
);


select ok(
  (select relrowsecurity from pg_class where oid = 'public.question_answer_keys'::regclass),
  'answer keys have row-level security enabled'
);
select ok(
  exists (select 1 from pg_policy
    where polname = 'answer_keys_question_owner_or_admin'
      and polrelid = 'public.question_answer_keys'::regclass),
  'answer keys are restricted to question authors and administrators'
);
select ok(
  not exists (select 1 from pg_policy
    where polrelid = 'public.exam_attempts'::regclass and polcmd = 'w'),
  'students cannot directly update exam attempt scores or status'
);
select ok(
  not exists (select 1 from pg_policy
    where polrelid = 'public.exam_attempts'::regclass and polcmd = 'd'),
  'students cannot delete exam attempt records'
);
select ok(
  exists (select 1 from pg_policy
    where polname = 'attempt_answers_student_insert_own'
      and polrelid = 'public.exam_attempt_answers'::regclass)
    and exists (select 1 from pg_policy
    where polname = 'attempt_answers_student_update_own'
      and polrelid = 'public.exam_attempt_answers'::regclass),
  'answer writes require the active-attempt RLS policies'
);
select ok(
  exists (select 1 from pg_trigger
    where tgname = 'guard_exam_answer_write_trigger'
      and tgrelid = 'public.exam_attempt_answers'::regclass
      and not tgisinternal),
  'exam answers are guarded by a server-side trigger'
);


select has_table('public', 'question_explanations', 'answer explanations are stored separately');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.question_explanations'::regclass),
  'answer explanations have row-level security enabled'
);
select ok(
  not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'questions' and column_name = 'explanation'
  ),
  'student-readable questions no longer expose explanation data'
);
select ok(
  exists (select 1 from pg_policy
    where polname = 'question_explanations_author_admin_manage'
      and polrelid = 'public.question_explanations'::regclass),
  'answer explanations are restricted to authors and administrators'
);


select ok(
  exists (
    select 1 from pg_policy
    where polname = 'questions_student_published_read'
      and polrelid = 'public.questions'::regclass
      and pg_get_expr(polqual, polrelid) like '%profiles%'
      and pg_get_expr(polqual, polrelid) like '%grade%'
  ),
  'question reads enforce the authenticated profile grade in RLS'
);
select ok(
  exists (
    select 1 from pg_policy
    where polname = 'library_approved_or_uploader_read'
      and polrelid = 'public.library_resources'::regclass
      and pg_get_expr(polqual, polrelid) like '%profiles%'
      and pg_get_expr(polqual, polrelid) like '%grade%'
  ),
  'library reads enforce the authenticated profile grade in RLS'
);



select * from finish();
rollback;
