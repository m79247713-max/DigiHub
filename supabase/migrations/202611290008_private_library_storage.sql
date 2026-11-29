-- Private educational file bucket. Students can read only objects linked to approved resources.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'digihub-library',
  'digihub-library',
  false,
  52428800,
  array['application/pdf', 'image/png', 'image/jpeg']
)
on conflict (id) do nothing;

create policy "digihub_library_teacher_upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'digihub-library'
    and public.has_role(auth.uid(), 'teacher')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "digihub_library_approved_or_owner_read" on storage.objects
  for select to authenticated using (
    bucket_id = 'digihub-library'
    and (
      public.has_role(auth.uid(), 'admin')
      or exists (select 1 from public.library_resources r
        where r.object_path = name
          and (r.review_status = 'approved' or r.uploader_id = auth.uid()))
    )
  );

create policy "digihub_library_teacher_delete_own" on storage.objects
  for delete to authenticated using (
    bucket_id = 'digihub-library'
    and public.has_role(auth.uid(), 'teacher')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "digihub_library_admin_delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'digihub-library' and public.has_role(auth.uid(), 'admin')
  );

comment on policy "digihub_library_approved_or_owner_read" on storage.objects is
  'Private library files are visible to their uploader/admin or to students only after the linked resource is approved.';
