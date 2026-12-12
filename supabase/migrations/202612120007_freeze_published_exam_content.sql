-- Freeze exam structure and answer keys once an exam is published.
-- RLS is the client boundary; triggers also protect writes from privileged API paths.

drop policy if exists "exams_author_update" on public.exams;
create policy "exams_author_update" on public.exams
  for update to authenticated using (
    author_id = (select auth.uid())
    and state in ('draft', 'scheduled')
    and public.has_role((select auth.uid()), 'teacher')
  ) with check (
    author_id = (select auth.uid())
    and state in ('draft', 'scheduled')
    and public.has_role((select auth.uid()), 'teacher')
  );

drop policy if exists "exam_questions_staff_manage" on public.exam_questions;
create policy "exam_questions_staff_manage" on public.exam_questions
  for all to authenticated using (
    exists (
      select 1 from public.exams e
      where e.id = exam_id
        and e.state in ('draft', 'scheduled')
        and (e.author_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'))
    )
  ) with check (
    exists (
      select 1 from public.exams e
      where e.id = exam_id
        and e.state in ('draft', 'scheduled')
        and (e.author_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'))
    )
    and exists (
      select 1 from public.questions q
      where q.id = question_id
        and (q.publication_state = 'approved'
          or (q.author_id = (select auth.uid()) and public.has_role((select auth.uid()), 'teacher')))
    )
  );

create or replace function public.guard_exam_state_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.state = 'published' then
    if new.state not in ('published', 'closed') then
      raise exception 'A published exam cannot return to an editable state';
    end if;
    if new.author_id is distinct from old.author_id
      or new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.opens_at is distinct from old.opens_at
      or new.closes_at is distinct from old.closes_at
      or new.duration_seconds is distinct from old.duration_seconds
      or new.negative_marking is distinct from old.negative_marking then
      raise exception 'Published exam content and schedule are immutable';
    end if;
  elsif old.state = 'closed' then
    raise exception 'A closed exam is immutable';
  end if;
  return new;
end;
$$;

create trigger guard_exam_state_transition_trigger
before update on public.exams
for each row execute function public.guard_exam_state_transition();

create or replace function public.guard_published_exam_question_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exam_id uuid;
  v_old_exam_id uuid;
begin
  if tg_op = 'DELETE' then
    v_exam_id := old.exam_id;
  else
    v_exam_id := new.exam_id;
  end if;
  if tg_op = 'UPDATE' then
    v_old_exam_id := old.exam_id;
  end if;

  if exists (
    select 1 from public.exams
    where id in (v_exam_id, v_old_exam_id)
      and state not in ('draft', 'scheduled')
  ) then
    raise exception 'Questions of a published or closed exam cannot be changed';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger guard_published_exam_question_write_trigger
before insert or update or delete on public.exam_questions
for each row execute function public.guard_published_exam_question_write();


create or replace function public.guard_published_exam_question_content()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.exam_questions eq
    join public.exams e on e.id = eq.exam_id
    where eq.question_id = old.id
      and e.state in ('published', 'closed')
  ) and (
    new.author_id is distinct from old.author_id
    or new.subject is distinct from old.subject
    or new.grade is distinct from old.grade
    or new.chapter is distinct from old.chapter
    or new.topic is distinct from old.topic
    or new.difficulty is distinct from old.difficulty
    or new.question_type is distinct from old.question_type
    or new.stem is distinct from old.stem
    or new.publication_state is distinct from old.publication_state
  ) then
    raise exception 'Question content used by a published or closed exam is immutable';
  end if;
  return new;
end;
$$;
create trigger guard_published_exam_question_content_trigger
before update on public.questions
for each row execute function public.guard_published_exam_question_content();

create or replace function public.guard_published_exam_answer_key_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_question_id uuid;
  v_old_question_id uuid;
begin
  if tg_op = 'DELETE' then
    v_question_id := old.question_id;
  else
    v_question_id := new.question_id;
  end if;
  if tg_op = 'UPDATE' then
    v_old_question_id := old.question_id;
  end if;

  if exists (
    select 1
    from public.exam_questions eq
    join public.exams e on e.id = eq.exam_id
    where eq.question_id in (v_question_id, v_old_question_id)
      and e.state in ('published', 'closed')
  ) then
    raise exception 'Answer keys used by a published or closed exam are immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger guard_published_exam_answer_key_write_trigger
before insert or update or delete on public.question_answer_keys
for each row execute function public.guard_published_exam_answer_key_write();

comment on function public.guard_exam_state_transition() is
  'Prevents published exams from returning to editable states or changing their schedule/content; closed exams are immutable.';
comment on function public.guard_published_exam_question_write() is
  'Prevents changing exam-question membership after publication.';
comment on function public.guard_published_exam_answer_key_write() is
  'Prevents changing answer keys used by published or closed exams.';

revoke all on function public.guard_exam_state_transition() from public, anon, authenticated;
revoke all on function public.guard_published_exam_question_write() from public, anon, authenticated;
revoke all on function public.guard_published_exam_answer_key_write() from public, anon, authenticated;
revoke all on function public.guard_published_exam_question_content() from public, anon, authenticated;
