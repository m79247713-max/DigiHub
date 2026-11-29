-- DigiHub 1.0.0: shared identity, planner, learning content and support foundation.
-- Apply with Supabase CLI after creating a project. Never put service-role keys in clients.

create type public.app_role as enum ('student', 'teacher', 'counselor', 'parent', 'admin');
create type public.review_state as enum ('draft', 'pending', 'approved', 'rejected');
create type public.exam_state as enum ('draft', 'scheduled', 'published', 'closed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  grade smallint check (grade between 1 and 12),
  locale text not null default 'fa' check (locale in ('fa', 'en')),
  calendar_preference text not null default 'jalali' check (calendar_preference in ('jalali', 'gregorian')),
  timezone text not null default 'Asia/Tehran',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Role assignments are provisioned by trusted server/admin tooling, never by a client.
create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id),
  primary key (user_id, role)
);

create function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
$$;

create table public.planner_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  details text not null default '',
  starts_at timestamptz,
  due_at timestamptz,
  is_all_day boolean not null default false,
  completed_at timestamptz,
  recurrence jsonb not null default '{}'::jsonb,
  client_mutation_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, client_mutation_id),
  check (due_at is null or starts_at is null or due_at >= starts_at)
);
create index planner_entries_owner_start_idx on public.planner_entries(owner_id, starts_at);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  subject text not null default '',
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0 and duration_seconds <= 86400),
  session_kind text not null default 'focus' check (session_kind in ('focus', 'pomodoro', 'review', 'class')),
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);
create index study_sessions_owner_started_idx on public.study_sessions(owner_id, started_at desc);

-- Teacher uploads enter review; approved content is the only student-visible content.
create table public.teacher_submissions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  content_kind text not null check (content_kind in ('handout', 'question_set', 'exam', 'announcement')),
  title text not null check (char_length(trim(title)) between 1 and 180),
  payload jsonb not null default '{}'::jsonb,
  review_status public.review_state not null default 'pending',
  reviewer_id uuid references auth.users(id),
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Question stems and answer keys are deliberately stored in separate tables.
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id),
  subject text not null,
  grade smallint check (grade between 1 and 12),
  chapter text not null default '',
  topic text not null default '',
  difficulty smallint check (difficulty between 1 and 5),
  question_type text not null default 'multiple_choice'
    check (question_type in ('multiple_choice', 'short_answer', 'essay', 'true_false')),
  stem jsonb not null,
  explanation jsonb,
  publication_state public.review_state not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_taxonomy_idx on public.questions(subject, grade, chapter, topic);

create table public.question_answer_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  answer_payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id),
  title text not null check (char_length(trim(title)) between 1 and 180),
  description text not null default '',
  state public.exam_state not null default 'draft',
  opens_at timestamptz,
  closes_at timestamptz,
  duration_seconds integer check (duration_seconds between 60 and 86400),
  negative_marking boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (closes_at is null or opens_at is null or closes_at > opens_at)
);

create table public.exam_questions (
  exam_id uuid not null references public.exams(id) on delete cascade,
  question_id uuid not null references public.questions(id),
  position integer not null check (position >= 0),
  points numeric(7,2) not null default 1 check (points > 0),
  primary key (exam_id, question_id),
  unique (exam_id, position)
);

-- Attempts and scoring are server-owned. Clients may create/read their own attempts,
-- but cannot write scores or answer keys directly.
create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id),
  student_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric(9,2),
  result_payload jsonb,
  created_at timestamptz not null default now()
);
create index exam_attempts_student_idx on public.exam_attempts(student_id, created_at desc);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(trim(subject)) between 1 and 180),
  category text not null default 'general',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'waiting_user', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.support_replies (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  message text not null check (char_length(trim(message)) between 1 and 10000),
  is_staff_reply boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id),
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable RLS everywhere; policies below are intentionally least-privilege.
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.planner_entries enable row level security;
alter table public.study_sessions enable row level security;
alter table public.teacher_submissions enable row level security;
alter table public.questions enable row level security;
alter table public.question_answer_keys enable row level security;
alter table public.exams enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.support_tickets enable row level security;
alter table public.support_replies enable row level security;
alter table public.audit_events enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "roles_select_own" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create policy "planner_owner_all" on public.planner_entries
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "study_sessions_owner_all" on public.study_sessions
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "submissions_author_read" on public.teacher_submissions
  for select to authenticated using (author_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "submissions_teacher_insert" on public.teacher_submissions
  for insert to authenticated with check (
    author_id = auth.uid() and public.has_role(auth.uid(), 'teacher')
  );
create policy "submissions_admin_review" on public.teacher_submissions
  for update to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create policy "questions_student_published_read" on public.questions
  for select to authenticated using (
    publication_state = 'approved'
    or author_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
  );
create policy "questions_teacher_insert" on public.questions
  for insert to authenticated with check (
    author_id = auth.uid() and public.has_role(auth.uid(), 'teacher')
    and publication_state in ('draft', 'pending')
  );
create policy "questions_author_update" on public.questions
  for update to authenticated using (
    author_id = auth.uid() and public.has_role(auth.uid(), 'teacher')
  ) with check (
    author_id = auth.uid() and public.has_role(auth.uid(), 'teacher')
    and publication_state in ('draft', 'pending')
  );
create policy "questions_admin_approval" on public.questions
  for update to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
create policy "answer_keys_question_owner_or_admin" on public.question_answer_keys
  for all to authenticated using (
    public.has_role(auth.uid(), 'admin')
    or exists (select 1 from public.questions q
      where q.id = question_id and q.author_id = auth.uid())
  ) with check (
    public.has_role(auth.uid(), 'admin')
    or exists (select 1 from public.questions q
      where q.id = question_id and q.author_id = auth.uid())
  );

create policy "exams_visible_when_published" on public.exams
  for select to authenticated using (
    state = 'published'
    or author_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
  );
create policy "exams_teacher_insert" on public.exams
  for insert to authenticated with check (
    author_id = auth.uid() and public.has_role(auth.uid(), 'teacher')
    and state = 'draft'
  );
create policy "exams_author_update" on public.exams
  for update to authenticated using (
    author_id = auth.uid() and public.has_role(auth.uid(), 'teacher')
  ) with check (
    author_id = auth.uid() and public.has_role(auth.uid(), 'teacher')
    and state in ('draft', 'scheduled')
  );
create policy "exams_admin_publish_or_close" on public.exams
  for update to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
create policy "exam_questions_visible_with_published_exam" on public.exam_questions
  for select to authenticated using (
    exists (select 1 from public.exams e where e.id = exam_id and e.state = 'published')
  );
create policy "exam_questions_staff_manage" on public.exam_questions
  for all to authenticated using (
    exists (select 1 from public.exams e where e.id = exam_id and
      (e.author_id = auth.uid() or public.has_role(auth.uid(), 'admin')))
  ) with check (
    exists (select 1 from public.exams e where e.id = exam_id and
      (e.author_id = auth.uid() or public.has_role(auth.uid(), 'admin')))
    and exists (select 1 from public.questions q where q.id = question_id
      and (q.publication_state = 'approved' or
        (q.author_id = auth.uid() and public.has_role(auth.uid(), 'teacher'))))
  );
create policy "attempts_student_read_own" on public.exam_attempts
  for select to authenticated using (
    student_id = auth.uid() or public.has_role(auth.uid(), 'admin')
  );
create policy "attempts_student_start" on public.exam_attempts
  for insert to authenticated with check (
    student_id = auth.uid()
    and exists (select 1 from public.exams e where e.id = exam_id
      and e.state = 'published'
      and (e.opens_at is null or now() >= e.opens_at)
      and (e.closes_at is null or now() < e.closes_at))
  );

-- Prevent clients from forging scores or submitting server-owned result fields at attempt creation.
create function public.protect_exam_attempt_server_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.score := null;
  new.result_payload := null;
  new.submitted_at := null;
  return new;
end;
$$;
create trigger protect_exam_attempt_server_fields
before insert on public.exam_attempts
for each row execute function public.protect_exam_attempt_server_fields();

create policy "tickets_owner_or_admin_read" on public.support_tickets
  for select to authenticated using (
    owner_id = auth.uid() or public.has_role(auth.uid(), 'admin')
  );
create policy "tickets_owner_create" on public.support_tickets
  for insert to authenticated with check (owner_id = auth.uid());
create policy "tickets_admin_update" on public.support_tickets
  for update to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
create policy "replies_ticket_owner_or_admin_read" on public.support_replies
  for select to authenticated using (
    exists (select 1 from public.support_tickets t where t.id = ticket_id
      and (t.owner_id = auth.uid() or public.has_role(auth.uid(), 'admin')))
  );
create policy "replies_admin_insert" on public.support_replies
  for insert to authenticated with check (
    author_id = auth.uid() and is_staff_reply = true
    and public.has_role(auth.uid(), 'admin')
  );

create policy "audit_admin_read" on public.audit_events
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

comment on table public.question_answer_keys is
  'Restricted answer-key storage. Never expose this table to student clients or public APIs.';
comment on table public.exam_attempts is
  'Client inserts are limited to starting an attempt; scoring and answer persistence must use trusted server functions.';
comment on table public.audit_events is
  'Append-only administrative/security audit trail; writes belong to trusted server-side code.';
