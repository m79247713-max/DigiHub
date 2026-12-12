-- Store moderator feedback for all reviewed content types.
alter table public.questions
  add column if not exists review_note text;
alter table public.library_resources
  add column if not exists review_note text;

comment on column public.questions.review_note is
  'Moderator feedback explaining an approval or rejection decision.';
comment on column public.library_resources.review_note is
  'Moderator feedback explaining an approval or rejection decision.';

-- Administrators need display names to identify content submitters in the review queue.
drop policy if exists profiles_admin_read on public.profiles;
create policy profiles_admin_read on public.profiles
  for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));
