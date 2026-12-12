-- Apply the same grade boundary to direct Storage object reads.
-- This is defense in depth alongside library_resources RLS.
drop policy if exists "digihub_library_approved_or_owner_read" on storage.objects;

create policy "digihub_library_approved_or_owner_read" on storage.objects
  for select to authenticated using (
    bucket_id = 'digihub-library'
    and (
      public.has_role((select auth.uid()), 'admin')
      or exists (
        select 1
        from public.library_resources r
        where r.object_path = name
          and (
            r.uploader_id = (select auth.uid())
            or (
              r.review_status = 'approved'
              and (
                r.grade is null
                or exists (
                  select 1 from public.profiles p
                  where p.id = (select auth.uid())
                    and p.grade = r.grade
                )
              )
            )
          )
      )
    )
  );

comment on policy "digihub_library_approved_or_owner_read" on storage.objects is
  'Private library objects are readable by their uploader/admin or by students only when the linked resource is approved and grade-neutral or matches the student profile.';
