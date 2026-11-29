create or replace function public.protect_exam_attempt_server_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.score := null;
  new.result_payload := null;
  new.submitted_at := null;
  new.status := 'in_progress';
  return new;
end;
$$;

-- Secure exam delivery: student answers are isolated from answer keys and writable only during an active attempt.
alter table public.exam_attempts
  add column status text not null default 'in_progress'
  check (status in ('in_progress', 'submitted', 'expired'));

create table public.exam_attempt_answers (
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id),
  answer_payload jsonb not null default '{}'::jsonb,
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
alter table public.exam_attempt_answers enable row level security;

create policy "attempt_answers_student_read_own" on public.exam_attempt_answers
  for select to authenticated using (
    exists (select 1 from public.exam_attempts a
      where a.id = attempt_id and a.student_id = auth.uid())
  );
create policy "attempt_answers_student_insert_own" on public.exam_attempt_answers
  for insert to authenticated with check (
    exists (select 1 from public.exam_attempts a
      join public.exams e on e.id = a.exam_id
      where a.id = attempt_id and a.student_id = auth.uid()
        and a.status = 'in_progress'
        and (e.closes_at is null or now() < e.closes_at)
        and (e.duration_seconds is null or now() < a.started_at + make_interval(secs => e.duration_seconds)))
    and exists (select 1 from public.exam_questions eq
      where eq.exam_id = (select a.exam_id from public.exam_attempts a where a.id = attempt_id)
        and eq.question_id = public.exam_attempt_answers.question_id)
  );
create policy "attempt_answers_student_update_own" on public.exam_attempt_answers
  for update to authenticated using (
    exists (select 1 from public.exam_attempts a
      join public.exams e on e.id = a.exam_id
      where a.id = attempt_id and a.student_id = auth.uid()
        and a.status = 'in_progress'
        and (e.closes_at is null or now() < e.closes_at)
        and (e.duration_seconds is null or now() < a.started_at + make_interval(secs => e.duration_seconds)))
  ) with check (
    exists (select 1 from public.exam_attempts a
      join public.exams e on e.id = a.exam_id
      where a.id = attempt_id and a.student_id = auth.uid()
        and a.status = 'in_progress'
        and (e.closes_at is null or now() < e.closes_at)
        and (e.duration_seconds is null or now() < a.started_at + make_interval(secs => e.duration_seconds)))
  );

create function public.guard_exam_answer_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_exam_id uuid;
  v_question_in_exam boolean;
begin
  select a.exam_id into v_exam_id
  from public.exam_attempts a
  join public.exams e on e.id = a.exam_id
  where a.id = new.attempt_id
    and a.student_id = auth.uid()
    and a.status = 'in_progress'
    and (e.closes_at is null or now() < e.closes_at)
    and (e.duration_seconds is null or now() < a.started_at + make_interval(secs => e.duration_seconds));

  if v_exam_id is null then
    raise exception 'Exam attempt is not writable';
  end if;

  select exists (
    select 1 from public.exam_questions eq
    where eq.exam_id = v_exam_id and eq.question_id = new.question_id
  ) into v_question_in_exam;

  if not v_question_in_exam then
    raise exception 'Question does not belong to this exam';
  end if;

  new.answered_at := now();
  return new;
end;
$$;

create trigger guard_exam_answer_write_trigger
before insert or update on public.exam_attempt_answers
for each row execute function public.guard_exam_answer_write();

create function public.submit_exam_attempt(_attempt_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submitted_at timestamptz;
begin
  update public.exam_attempts a
  set status = 'submitted', submitted_at = now()
  from public.exams e
  where a.id = _attempt_id
    and a.exam_id = e.id
    and a.student_id = auth.uid()
    and a.status = 'in_progress'
    and (e.closes_at is null or now() < e.closes_at)
    and (e.duration_seconds is null or now() < a.started_at + make_interval(secs => e.duration_seconds))
  returning a.submitted_at into v_submitted_at;

  if v_submitted_at is null then
    raise exception 'Attempt cannot be submitted';
  end if;
  return v_submitted_at;
end;
$$;
revoke all on function public.submit_exam_attempt(uuid) from public;
grant execute on function public.submit_exam_attempt(uuid) to authenticated;

comment on table public.exam_attempt_answers is
  'Student-owned answers for active attempts; answer keys remain in a separate restricted table.';
comment on function public.submit_exam_attempt(uuid) is
  'Marks the caller own active attempt as submitted; scoring must be performed by trusted server code.';
