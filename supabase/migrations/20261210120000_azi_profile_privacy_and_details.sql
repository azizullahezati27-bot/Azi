alter table public.azi_app_profiles add column if not exists surname text not null default '', add column if not exists cover_photo_url text, add column if not exists birthday date, add column if not exists is_private boolean not null default false;

drop policy if exists "azi_app_profiles_read" on public.azi_app_profiles;
create policy "azi_app_profiles_read" on public.azi_app_profiles
for select to anon, authenticated
using (
  not is_private
  or id = (select auth.uid())
  or exists (
    select 1 from public.azi_app_follows f
    where f.follower_id = (select auth.uid()) and f.following_id = id
  )
);

drop policy if exists "azi_app_posts_read" on public.azi_app_posts;
create policy "azi_app_posts_read" on public.azi_app_posts
for select to anon, authenticated
using (
  exists (
    select 1 from public.azi_app_profiles p
    where p.id = author_id
      and (
        not p.is_private
        or p.id = (select auth.uid())
        or exists (
          select 1 from public.azi_app_follows f
          where f.follower_id = (select auth.uid()) and f.following_id = p.id
        )
      )
  )
);

drop policy if exists "azi_app_comments_read" on public.azi_app_comments;
create policy "azi_app_comments_read" on public.azi_app_comments
for select to anon, authenticated
using (exists (select 1 from public.azi_app_posts p where p.id = post_id));

drop policy if exists "azi_app_likes_read" on public.azi_app_post_likes;
create policy "azi_app_likes_read" on public.azi_app_post_likes
for select to anon, authenticated
using (exists (select 1 from public.azi_app_posts p where p.id = post_id));
