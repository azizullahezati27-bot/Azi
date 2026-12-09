drop policy if exists "Anonymous read published AZi videos" on public.azi_user_videos;
drop policy if exists "Users read own and published videos" on public.azi_user_videos;
create policy "AZi videos visible by profile privacy" on public.azi_user_videos
for select to anon, authenticated
using (
  user_id = (select auth.uid())
  or (
    visibility = 'public'
    and exists (
      select 1 from public.azi_app_profiles p
      where p.id = user_id
        and (
          not p.is_private
          or p.id = (select auth.uid())
          or exists (
            select 1 from public.azi_app_follows f
            where f.follower_id = (select auth.uid()) and f.following_id = p.id
          )
        )
    )
  )
);

drop policy if exists "AZi user videos owner or published read" on storage.objects;
drop policy if exists "Anonymous read published AZi video files" on storage.objects;
create policy "AZi user videos visible by profile privacy" on storage.objects
for select to anon, authenticated
using (
  bucket_id = 'aziwish-user-videos'
  and exists (
    select 1 from public.azi_user_videos v
    where v.object_path = objects.name
      and (
        v.user_id = (select auth.uid())
        or (
          v.visibility = 'public'
          and exists (
            select 1 from public.azi_app_profiles p
            where p.id = v.user_id
              and (
                not p.is_private
                or p.id = (select auth.uid())
                or exists (
                  select 1 from public.azi_app_follows f
                  where f.follower_id = (select auth.uid()) and f.following_id = p.id
                )
              )
          )
        )
      )
  )
);