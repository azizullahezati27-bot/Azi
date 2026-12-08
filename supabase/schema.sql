-- AZi app schema for the shared Supabase project.
-- AZi's app data is isolated in azi_app_* tables; existing app tables are preserved.
-- Authentication is shared at the Supabase project level (auth.users).
-- Safe to re-run: policies are dropped/recreated, tables/indexes use IF NOT EXISTS.

create table if not exists public.azi_app_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'کاربر AZi',
  avatar_url text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint azi_app_profiles_bio_length check (char_length(bio) <= 180)
);

create table if not exists public.azi_app_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '',
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint azi_app_posts_body_or_image check (char_length(trim(body)) > 0 or image_url is not null),
  constraint azi_app_posts_body_length check (char_length(body) <= 10000)
);

create table if not exists public.azi_app_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.azi_app_posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.azi_app_post_likes (
  post_id uuid not null references public.azi_app_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists azi_app_posts_created_at_idx on public.azi_app_posts (created_at desc);
create index if not exists azi_app_posts_author_id_idx on public.azi_app_posts (author_id);
create index if not exists azi_app_comments_post_created_idx on public.azi_app_comments (post_id, created_at);
create index if not exists azi_app_likes_user_idx on public.azi_app_post_likes (user_id);

alter table public.azi_app_profiles enable row level security;
alter table public.azi_app_posts enable row level security;
alter table public.azi_app_comments enable row level security;
alter table public.azi_app_post_likes enable row level security;

drop policy if exists "azi_app_profiles_read" on public.azi_app_profiles;
drop policy if exists "azi_app_profiles_insert_own" on public.azi_app_profiles;
drop policy if exists "azi_app_profiles_update_own" on public.azi_app_profiles;
drop policy if exists "azi_app_posts_read" on public.azi_app_posts;
drop policy if exists "azi_app_posts_insert_own" on public.azi_app_posts;
drop policy if exists "azi_app_posts_update_own" on public.azi_app_posts;
drop policy if exists "azi_app_posts_delete_own" on public.azi_app_posts;
drop policy if exists "azi_app_comments_read" on public.azi_app_comments;
drop policy if exists "azi_app_comments_insert_own" on public.azi_app_comments;
drop policy if exists "azi_app_comments_delete_own" on public.azi_app_comments;
drop policy if exists "azi_app_likes_read" on public.azi_app_post_likes;
drop policy if exists "azi_app_likes_insert_own" on public.azi_app_post_likes;
drop policy if exists "azi_app_likes_delete_own" on public.azi_app_post_likes;

create policy "azi_app_profiles_read" on public.azi_app_profiles for select to anon, authenticated using (true);
create policy "azi_app_profiles_insert_own" on public.azi_app_profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "azi_app_profiles_update_own" on public.azi_app_profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "azi_app_posts_read" on public.azi_app_posts for select to anon, authenticated using (true);
create policy "azi_app_posts_insert_own" on public.azi_app_posts for insert to authenticated with check ((select auth.uid()) = author_id);
create policy "azi_app_posts_update_own" on public.azi_app_posts for update to authenticated using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);
create policy "azi_app_posts_delete_own" on public.azi_app_posts for delete to authenticated using ((select auth.uid()) = author_id);
create policy "azi_app_comments_read" on public.azi_app_comments for select to anon, authenticated using (true);
create policy "azi_app_comments_insert_own" on public.azi_app_comments for insert to authenticated with check ((select auth.uid()) = author_id);
create policy "azi_app_comments_delete_own" on public.azi_app_comments for delete to authenticated using ((select auth.uid()) = author_id);
create policy "azi_app_likes_read" on public.azi_app_post_likes for select to anon, authenticated using (true);
create policy "azi_app_likes_insert_own" on public.azi_app_post_likes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "azi_app_likes_delete_own" on public.azi_app_post_likes for delete to authenticated using ((select auth.uid()) = user_id);

grant select on public.azi_app_profiles, public.azi_app_posts, public.azi_app_comments, public.azi_app_post_likes to anon;
grant select, insert, update, delete on public.azi_app_profiles, public.azi_app_posts, public.azi_app_comments, public.azi_app_post_likes to authenticated;

-- Public image bucket for public social-feed images (maximum 5 MB per file).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('azi-app-media', 'azi-app-media', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "azi_app_media_public_read" on storage.objects;
drop policy if exists "azi_app_media_upload_own_folder" on storage.objects;
drop policy if exists "azi_app_media_update_own_folder" on storage.objects;
drop policy if exists "azi_app_media_delete_own_folder" on storage.objects;

create policy "azi_app_media_public_read" on storage.objects for select to anon, authenticated using (bucket_id = 'azi-app-media');
create policy "azi_app_media_upload_own_folder" on storage.objects for insert to authenticated with check (bucket_id = 'azi-app-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "azi_app_media_update_own_folder" on storage.objects for update to authenticated using (bucket_id = 'azi-app-media' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'azi-app-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "azi_app_media_delete_own_folder" on storage.objects for delete to authenticated using (bucket_id = 'azi-app-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Secure audio/video call sessions for AZi. Realtime delivers incoming-call events.
create table if not exists public.azi_app_calls (
  id uuid primary key default gen_random_uuid(),
  caller_id uuid not null references public.azi_app_profiles(id) on delete cascade,
  callee_id uuid not null references public.azi_app_profiles(id) on delete cascade,
  call_type text not null check (call_type in ('audio','video')),
  status text not null default 'ringing' check (status in ('ringing','accepted','rejected','cancelled','ended','missed')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  ended_at timestamptz,
  constraint azi_app_calls_not_self check (caller_id <> callee_id)
);
create index if not exists azi_app_calls_caller_created_idx on public.azi_app_calls(caller_id, created_at desc);
create index if not exists azi_app_calls_callee_created_idx on public.azi_app_calls(callee_id, created_at desc);
alter table public.azi_app_calls enable row level security;
drop policy if exists "azi_app_calls_select_participants" on public.azi_app_calls;
create policy "azi_app_calls_select_participants" on public.azi_app_calls for select to authenticated
using ((select auth.uid()) = caller_id or (select auth.uid()) = callee_id);
drop policy if exists "azi_app_calls_insert_caller" on public.azi_app_calls;
create policy "azi_app_calls_insert_caller" on public.azi_app_calls for insert to authenticated
with check ((select auth.uid()) = caller_id and caller_id <> callee_id
  and exists (select 1 from public.azi_app_profiles p where p.id = callee_id)
  and status = 'ringing');
drop policy if exists "azi_app_calls_update_participants" on public.azi_app_calls;
create policy "azi_app_calls_update_participants" on public.azi_app_calls for update to authenticated
using ((select auth.uid()) = caller_id or (select auth.uid()) = callee_id)
with check ((select auth.uid()) = caller_id or (select auth.uid()) = callee_id);
revoke all on public.azi_app_calls from anon, public;
grant select, insert on public.azi_app_calls to authenticated;
grant update (status, accepted_at, ended_at) on public.azi_app_calls to authenticated;
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
    and schemaname = 'public' and tablename = 'azi_app_calls') then
    alter publication supabase_realtime add table public.azi_app_calls;
  end if;
end $$;

-- Restrict call updates to status timestamps only, even when project default grants are broad.
revoke all privileges on table public.azi_app_calls from anon, public, authenticated;
revoke update (id, caller_id, callee_id, call_type, status, created_at, accepted_at, ended_at)
  on table public.azi_app_calls from authenticated;
grant select, insert on table public.azi_app_calls to authenticated;
grant update (status, accepted_at, ended_at) on table public.azi_app_calls to authenticated;

-- Anonymous Auth sessions must not be allowed to place or join direct calls.
drop policy if exists "azi_app_calls_select_participants" on public.azi_app_calls;
create policy "azi_app_calls_select_participants" on public.azi_app_calls for select to authenticated
using (coalesce((select auth.jwt()->>'is_anonymous') = 'false', false)
  and ((select auth.uid()) = caller_id or (select auth.uid()) = callee_id));
drop policy if exists "azi_app_calls_insert_caller" on public.azi_app_calls;
create policy "azi_app_calls_insert_caller" on public.azi_app_calls for insert to authenticated
with check (coalesce((select auth.jwt()->>'is_anonymous') = 'false', false)
  and (select auth.uid()) = caller_id and caller_id <> callee_id
  and exists (select 1 from public.azi_app_profiles p where p.id = callee_id)
  and status = 'ringing');
drop policy if exists "azi_app_calls_update_participants" on public.azi_app_calls;
create policy "azi_app_calls_update_participants" on public.azi_app_calls for update to authenticated
using (coalesce((select auth.jwt()->>'is_anonymous') = 'false', false)
  and ((select auth.uid()) = caller_id or (select auth.uid()) = callee_id))
with check (coalesce((select auth.jwt()->>'is_anonymous') = 'false', false)
  and ((select auth.uid()) = caller_id or (select auth.uid()) = callee_id));
