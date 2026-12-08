-- AZi app schema for the existing shared Supabase project.
-- All AZi-specific tables use the azi_app_ prefix to avoid collisions
-- with the existing AZI-wish tables. This migration is non-destructive.
-- Authentication uses this Supabase project's shared auth.users account pool.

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
