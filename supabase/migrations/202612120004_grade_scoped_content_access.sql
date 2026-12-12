-- Enforce grade-scoped student access at the database boundary.
-- Grade-neutral content remains visible to all authenticated students.
-- Authors and administrators retain their moderation access.

drop policy if exists "questions_student_published_read" on public.questions;
create policy "questions_student_published_read" on public.questions
  for select to authenticated using (
    (
      publication_state = 'approved'
      and (
        grade is null
        or exists (
          select 1 from public.profiles p
          where p.id = (select auth.uid())
            and p.grade = questions.grade
        )
      )
    )
    or author_id = (select auth.uid())
    or public.has_role((select auth.uid()), 'admin')
  );

drop policy if exists "library_approved_or_uploader_read" on public.library_resources;
create policy "library_approved_or_uploader_read" on public.library_resources
  for select to authenticated using (
    (
      review_status = 'approved'
      and (
        grade is null
        or exists (
          select 1 from public.profiles p
          where p.id = (select auth.uid())
            and p.grade = library_resources.grade
        )
      )
    )
    or uploader_id = (select auth.uid())
    or public.has_role((select auth.uid()), 'admin')
  );

comment on policy "questions_student_published_read" on public.questions is
  'Students can read approved questions only when grade-neutral or matching their profile grade; authors and admins retain access.';
comment on policy "library_approved_or_uploader_read" on public.library_resources is
  'Students can read approved resources only when grade-neutral or matching their profile grade; uploaders and admins retain access.';
