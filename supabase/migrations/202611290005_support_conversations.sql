-- Manual support conversations: students can send ticket messages, staff replies remain role-gated.
alter table public.support_tickets
  add column initial_message text not null default ''
  check (char_length(initial_message) <= 10000);

create policy "replies_ticket_owner_insert_user_message" on public.support_replies
  for insert to authenticated with check (
    author_id = auth.uid()
    and is_staff_reply = false
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.owner_id = auth.uid()
    )
  );

comment on table public.support_replies is
  'Ticket conversation messages. Students may insert their own non-staff messages; only admins may insert staff replies.';
