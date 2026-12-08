-- AZi initial Supabase schema
-- Run this in the SQL Editor of the dedicated AZi Supabase project.
-- Public feed is readable by everyone; writes require an authenticated account.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'کاربر AZi',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null default '',
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_content_or_image check (length(trim(content)) > 0 or image_url is not null),
  constraint posts_content_length check (length(content) <= 10000)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (length(trim(content)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_user_id_idx on public.posts (user_id);
create index if not exists comments_post_created_idx on public.comments (post_id, created_at);
create index if not exists post_likes_user_idx on public.post_likes (user_id);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.post_likes enable row level security;

drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
  on public.profiles for select to anon, authenticated using (true);

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile"
  on public.profiles for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Posts are publicly readable" on public.posts;
create policy "Posts are publicly readable"
  on public.posts for select to anon, authenticated using (true);

drop policy if exists "Authenticated users create own posts" on public.posts;
create policy "Authenticated users create own posts"
  on public.posts for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Authors update own posts" on public.posts;
create policy "Authors update own posts"
  on public.posts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Authors delete own posts" on public.posts;
create policy "Authors delete own posts"
  on public.posts for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Comments are publicly readable" on public.comments;
create policy "Comments are publicly readable"
  on public.comments for select to anon, authenticated using (true);

drop policy if exists "Authenticated users create own comments" on public.comments;
create policy "Authenticated users create own comments"
  on public.comments for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Authors delete own comments" on public.comments;
create policy "Authors delete own comments"
  on public.comments for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Likes are publicly readable" on public.post_likes;
create policy "Likes are publicly readable"
  on public.post_likes for select to anon, authenticated using (true);

drop policy if exists "Users add their own likes" on public.post_likes;
create policy "Users add their own likes"
  on public.post_likes for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove their own likes" on public.post_likes;
create policy "Users remove their own likes"
  on public.post_likes for delete to authenticated using ((select auth.uid()) = user_id);

-- New public-schema tables are not necessarily exposed by default in current Supabase projects.
grant select on public.profiles, public.posts, public.comments, public.post_likes to anon;
grant select, insert, update, delete on public.profiles, public.posts, public.comments, public.post_likes to authenticated;
