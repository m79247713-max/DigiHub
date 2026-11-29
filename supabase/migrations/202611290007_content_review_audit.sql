-- Append-only audit records for approval/rejection transitions.
create function public.audit_content_review_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_state text;
  v_new_state text;
begin
  if tg_table_name = 'questions' then
    v_old_state := to_jsonb(old) ->> 'publication_state';
    v_new_state := to_jsonb(new) ->> 'publication_state';
  else
    v_old_state := to_jsonb(old) ->> 'review_status';
    v_new_state := to_jsonb(new) ->> 'review_status';
  end if;

  if v_old_state is distinct from v_new_state then
    insert into public.audit_events (actor_id, action, target_type, target_id, metadata)
    values (
      auth.uid(),
      'content.reviewed',
      tg_table_name,
      (to_jsonb(new) ->> 'id'),
      jsonb_build_object('from', v_old_state, 'to', v_new_state)
    );
  end if;
  return new;
end;
$$;

revoke all on function public.audit_content_review_transition() from public;

create trigger audit_question_review_transition
after update on public.questions
for each row execute function public.audit_content_review_transition();

create trigger audit_teacher_submission_review_transition
after update on public.teacher_submissions
for each row execute function public.audit_content_review_transition();

create trigger audit_library_review_transition
after update on public.library_resources
for each row execute function public.audit_content_review_transition();
