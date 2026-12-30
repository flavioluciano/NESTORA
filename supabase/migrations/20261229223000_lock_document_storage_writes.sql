-- Family document files are written only by the nestora-household Edge Function
-- using the service role. Signed-in members receive temporary preview URLs from that function.

drop policy if exists family_documents_insert on storage.objects;
drop policy if exists family_documents_update on storage.objects;
drop policy if exists family_documents_delete on storage.objects;

-- Keep read access for members of the family folder, in addition to signed URLs.
drop policy if exists family_documents_select on storage.objects;
create policy family_documents_select
on storage.objects for select
to authenticated
using (
  bucket_id = 'family-documents'
  and public.is_family_member(((storage.foldername(name))[1])::uuid)
);
