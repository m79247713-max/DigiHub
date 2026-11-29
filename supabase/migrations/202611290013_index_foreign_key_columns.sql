-- Add indexes to uncovered public foreign-key columns.
-- Existing primary-key/leading-column indexes are intentionally left unchanged.
create index if not exists audit_events_actor_id_idx
  on public.audit_events (actor_id);
create index if not exists competition_events_created_by_idx
  on public.competition_events (created_by);
create index if not exists competition_registrations_student_id_idx
  on public.competition_registrations (student_id);
create index if not exists exam_attempt_answers_question_id_idx
  on public.exam_attempt_answers (question_id);
create index if not exists exam_attempts_exam_id_idx
  on public.exam_attempts (exam_id);
create index if not exists exam_questions_question_id_idx
  on public.exam_questions (question_id);
create index if not exists exams_author_id_idx
  on public.exams (author_id);
create index if not exists library_resources_uploader_id_idx
  on public.library_resources (uploader_id);
create index if not exists portfolio_items_owner_id_idx
  on public.portfolio_items (owner_id);
create index if not exists questions_author_id_idx
  on public.questions (author_id);
create index if not exists support_replies_author_id_idx
  on public.support_replies (author_id);
create index if not exists support_replies_ticket_id_idx
  on public.support_replies (ticket_id);
create index if not exists support_tickets_owner_id_idx
  on public.support_tickets (owner_id);
create index if not exists teacher_submissions_author_id_idx
  on public.teacher_submissions (author_id);
create index if not exists teacher_submissions_reviewer_id_idx
  on public.teacher_submissions (reviewer_id);
create index if not exists user_roles_granted_by_idx
  on public.user_roles (granted_by);
