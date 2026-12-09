insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('azi-app-profile-media','azi-app-profile-media',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "AZi profile media read by profile privacy" on storage.objects;
drop policy if exists "AZi profile media owners upload" on storage.objects;
drop policy if exists "AZi profile media owners update" on storage.objects;
drop policy if exists "AZi profile media owners delete" on storage.objects;

create policy "AZi profile media read by profile privacy" on storage.objects
for select to anon,authenticated
using (
 bucket_id='azi-app-profile-media'
 and exists (
   select 1 from public.azi_app_profiles p
   where p.id=(storage.foldername(name))[1]::uuid
     and (p.id=(select auth.uid()) or not p.is_private or exists (
       select 1 from public.azi_app_follows f
       where f.follower_id=(select auth.uid()) and f.following_id=p.id
     ))
 )
);
create policy "AZi profile media owners upload" on storage.objects
for insert to authenticated
with check (bucket_id='azi-app-profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "AZi profile media owners update" on storage.objects
for update to authenticated
using (bucket_id='azi-app-profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='azi-app-profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "AZi profile media owners delete" on storage.objects
for delete to authenticated
using (bucket_id='azi-app-profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text);