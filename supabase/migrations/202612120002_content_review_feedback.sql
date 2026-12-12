-- Store moderator feedback for all reviewed content types.
alter table public.questions
  add column if not exists review_note text;
alter table public.library_resources
  add column if not exists review_note text;

comment on column public.questions.review_note is
  'Moderator feedback explaining an approval or rejection decision.';
comment on column public.library_resources.review_note is
  'Moderator feedback explaining an approval or rejection decision.';
