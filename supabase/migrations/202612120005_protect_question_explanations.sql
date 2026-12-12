-- Keep answer explanations out of the student-readable question row.
-- Existing explanations are preserved in a separately protected relation.

create table public.question_explanations (
  question_id uuid primary key references public.questions(id) on delete cascade,
  explanation jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.question_explanations (question_id, explanation)
select id, explanation
from public.questions
where explanation is not null;

alter table public.question_explanations enable row level security;

create policy "question_explanations_author_admin_manage"
  on public.question_explanations
  for all to authenticated
  using (
    public.has_role((select auth.uid()), 'admin')
    or exists (
      select 1 from public.questions q
      where q.id = question_id
        and q.author_id = (select auth.uid())
        and public.has_role((select auth.uid()), 'teacher')
    )
  )
  with check (
    public.has_role((select auth.uid()), 'admin')
    or exists (
      select 1 from public.questions q
      where q.id = question_id
        and q.author_id = (select auth.uid())
        and public.has_role((select auth.uid()), 'teacher')
    )
  );

alter table public.questions drop column explanation;

comment on table public.question_explanations is
  'Restricted explanations for question authors and administrators; never exposed to student sessions.';
comment on policy "question_explanations_author_admin_manage" on public.question_explanations is
  'Only the question author (teacher) and administrators can access answer explanations.';
