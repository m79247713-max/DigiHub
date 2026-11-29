-- Student learning records, approved library catalogue, competitions and portfolio.
create table public.student_notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  subject text not null default '',
  body text not null check (char_length(trim(body)) between 1 and 50000),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index student_notes_owner_updated_idx on public.student_notes(owner_id, updated_at desc);
alter table public.student_notes enable row level security;
create policy "student_notes_owner_all" on public.student_notes
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table public.revision_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  subject text not null default '',
  prompt text not null check (char_length(trim(prompt)) between 1 and 10000),
  correction text not null check (char_length(trim(correction)) between 1 and 10000),
  review_due_at timestamptz not null default now(),
  interval_days integer not null default 1 check (interval_days between 1 and 365),
  repetitions integer not null default 0 check (repetitions >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index revision_items_due_idx on public.revision_items(owner_id, review_due_at);
alter table public.revision_items enable row level security;
create policy "revision_items_owner_all" on public.revision_items
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table public.library_resources (
  id uuid primary key default gen_random_uuid(),
  uploader_id uuid not null references auth.users(id),
  title text not null check (char_length(trim(title)) between 1 and 180),
  description text not null default '',
  resource_type text not null check (resource_type in ('pdf', 'document', 'video_link', 'link')),
  object_path text,
  external_url text,
  subject text not null default '',
  grade smallint check (grade between 1 and 12),
  review_status public.review_state not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (object_path is not null or external_url is not null)
);
alter table public.library_resources enable row level security;
create policy "library_approved_or_uploader_read" on public.library_resources
  for select to authenticated using (
    review_status = 'approved' or uploader_id = auth.uid() or public.has_role(auth.uid(), 'admin')
  );
create policy "library_teacher_submit" on public.library_resources
  for insert to authenticated with check (
    uploader_id = auth.uid() and public.has_role(auth.uid(), 'teacher')
    and review_status = 'pending'
  );
create policy "library_admin_review" on public.library_resources
  for update to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create table public.competition_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 180),
  description text not null default '',
  category text not null default 'scientific',
  starts_at timestamptz,
  ends_at timestamptz,
  registration_closes_at timestamptz,
  state public.exam_state not null default 'draft',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);
alter table public.competition_events enable row level security;
create policy "competition_events_published_read" on public.competition_events
  for select to authenticated using (state = 'published' or public.has_role(auth.uid(), 'admin'));
create policy "competition_events_admin_manage" on public.competition_events
  for all to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create table public.competition_registrations (
  event_id uuid not null references public.competition_events(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  registered_at timestamptz not null default now(),
  status text not null default 'registered' check (status in ('registered', 'withdrawn', 'completed')),
  primary key (event_id, student_id)
);
alter table public.competition_registrations enable row level security;
create policy "competition_registration_read_own_or_admin" on public.competition_registrations
  for select to authenticated using (student_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "competition_registration_join_published" on public.competition_registrations
  for insert to authenticated with check (
    student_id = auth.uid()
    and exists (select 1 from public.competition_events e where e.id = event_id
      and e.state = 'published'
      and (e.registration_closes_at is null or now() <= e.registration_closes_at))
  );
create policy "competition_registration_admin_update" on public.competition_registrations
  for update to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  description text not null default '',
  artifact_url text,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.portfolio_items enable row level security;
create policy "portfolio_owner_or_public_read" on public.portfolio_items
  for select to authenticated using (owner_id = auth.uid() or visibility = 'public');
create policy "portfolio_owner_insert" on public.portfolio_items
  for insert to authenticated with check (owner_id = auth.uid());
create policy "portfolio_owner_update" on public.portfolio_items
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "portfolio_owner_delete" on public.portfolio_items
  for delete to authenticated using (owner_id = auth.uid());

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  body text not null default '',
  category text not null default 'system',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_owner_created_idx on public.notifications(owner_id, created_at desc);
alter table public.notifications enable row level security;
create policy "notifications_owner_read" on public.notifications
  for select to authenticated using (owner_id = auth.uid());
create policy "notifications_owner_mark_read" on public.notifications
  for update to authenticated using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

comment on table public.library_resources is 'Only approved resources are visible to students; file storage policies must additionally protect object paths.';
comment on table public.competition_registrations is 'Student registrations are self-service only for published events within registration windows.';
comment on table public.notifications is 'Notifications are created by trusted server workflows; clients can read and mark their own items.';
