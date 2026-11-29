-- Students may withdraw their own competition registration; only admins may change other statuses.
create policy "competition_registration_withdraw_own" on public.competition_registrations
  for update to authenticated using (
    student_id = auth.uid() and status = 'registered'
  ) with check (
    student_id = auth.uid() and status = 'withdrawn'
  );
