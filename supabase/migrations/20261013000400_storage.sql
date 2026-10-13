-- ============================================================================
-- Cafy — image storage
--
-- One public bucket for public site images only. Anyone can fetch a file by
-- its public URL; only admins can upload, replace or delete. Supabase enforces
-- the size and type limits below on the server, whatever the browser sends.
-- Never put private files in this bucket.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "admins can list site media"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()));

create policy "admins can upload site media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'site-media' and (select private.is_admin()));

create policy "admins can update site media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()))
  with check (bucket_id = 'site-media' and (select private.is_admin()));

create policy "admins can delete site media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()));
