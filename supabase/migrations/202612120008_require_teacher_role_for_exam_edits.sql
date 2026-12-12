-- Require an active teacher role for exam authors managing draft/scheduled exam contents.
-- Admins retain management access for moderation and operational support.
drop policy if exists "exam_questions_staff_manage" on public.exam_questions;

create policy "exam_questions_staff_manage" on public.exam_questions
  for all to authenticated using (
    exists (
      select 1 from public.exams e
      where e.id = exam_id
        and e.state in ('draft', 'scheduled')
        and (
          (e.author_id = (select auth.uid())
            and public.has_role((select auth.uid()), 'teacher'))
          or public.has_role((select auth.uid()), 'admin')
        )
    )
  ) with check (
    exists (
      select 1 from public.exams e
      where e.id = exam_id
        and e.state in ('draft', 'scheduled')
        and (
          (e.author_id = (select auth.uid())
            and public.has_role((select auth.uid()), 'teacher'))
          or public.has_role((select auth.uid()), 'admin')
        )
    )
    and exists (
      select 1 from public.questions q
      where q.id = question_id
        and (q.publication_state = 'approved'
          or (q.author_id = (select auth.uid())
            and public.has_role((select auth.uid()), 'teacher')))
    )
  );
