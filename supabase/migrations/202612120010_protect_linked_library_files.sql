-- Do not let a teacher remove a file that is already referenced by a library resource.
-- Unlinked uploads can still be cleaned up when the metadata insert fails.
drop policy if exists "digihub_library_teacher_delete_own" on storage.objects;

create policy "digihub_library_teacher_delete_unlinked_own" on storage.objects
  for delete to authenticated using (
    bucket_id = 'digihub-library'
    and public.has_role(auth.uid(), 'teacher')
    and (storage.foldername(name))[1] = auth.uid()::text
    and not exists (
      select 1
      from public.library_resources r
      where r.object_path = name
    )
  );

comment on policy "digihub_library_teacher_delete_unlinked_own" on storage.objects is
  'Teachers may clean up their own unlinked uploads, but cannot delete files referenced by library resources.';
