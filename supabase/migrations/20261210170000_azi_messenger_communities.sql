-- AZi Messenger community groups and broadcast channels.
create table if not exists public.azi_messenger_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  created_by uuid not null references auth.users(id) on delete cascade,
  is_private boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.azi_messenger_group_members (
  group_id uuid not null references public.azi_messenger_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','moderator','member')),
  joined_at timestamptz not null default now(),
  primary key (group_id,user_id)
);
create table if not exists public.azi_messenger_group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.azi_messenger_groups(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create table if not exists public.azi_messenger_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  owner_id uuid not null references auth.users(id) on delete cascade,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.azi_messenger_channel_members (
  channel_id uuid not null references public.azi_messenger_channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'subscriber' check (role in ('owner','moderator','subscriber')),
  joined_at timestamptz not null default now(),
  primary key (channel_id,user_id)
);
create table if not exists public.azi_messenger_channel_posts (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.azi_messenger_channels(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists azi_messenger_group_messages_recent on public.azi_messenger_group_messages(group_id,created_at desc);
create index if not exists azi_messenger_channel_posts_recent on public.azi_messenger_channel_posts(channel_id,created_at desc);
create or replace function public.azi_is_group_member(target_group uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.azi_messenger_group_members m where m.group_id=target_group and m.user_id=auth.uid()) $$;
create or replace function public.azi_is_group_admin(target_group uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.azi_messenger_group_members m where m.group_id=target_group and m.user_id=auth.uid() and m.role in ('owner','admin','moderator')) $$;
create or replace function public.azi_is_channel_member(target_channel uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.azi_messenger_channel_members m where m.channel_id=target_channel and m.user_id=auth.uid()) $$;
alter table public.azi_messenger_groups enable row level security;
alter table public.azi_messenger_group_members enable row level security;
alter table public.azi_messenger_group_messages enable row level security;
alter table public.azi_messenger_channels enable row level security;
alter table public.azi_messenger_channel_members enable row level security;
alter table public.azi_messenger_channel_posts enable row level security;
drop policy if exists azi_messenger_groups_read on public.azi_messenger_groups;
create policy azi_messenger_groups_read on public.azi_messenger_groups for select to authenticated using (not is_private or created_by=auth.uid() or public.azi_is_group_member(id));
drop policy if exists azi_messenger_groups_create on public.azi_messenger_groups;
create policy azi_messenger_groups_create on public.azi_messenger_groups for insert to authenticated with check (created_by=auth.uid());
drop policy if exists azi_messenger_groups_update on public.azi_messenger_groups;
create policy azi_messenger_groups_update on public.azi_messenger_groups for update to authenticated using (created_by=auth.uid()) with check (created_by=auth.uid());
drop policy if exists azi_messenger_groups_delete on public.azi_messenger_groups;
create policy azi_messenger_groups_delete on public.azi_messenger_groups for delete to authenticated using (created_by=auth.uid());
drop policy if exists azi_messenger_group_members_read on public.azi_messenger_group_members;
create policy azi_messenger_group_members_read on public.azi_messenger_group_members for select to authenticated using (public.azi_is_group_member(group_id) or exists(select 1 from public.azi_messenger_groups g where g.id=group_id and g.created_by=auth.uid()));
drop policy if exists azi_messenger_group_members_add on public.azi_messenger_group_members;
create policy azi_messenger_group_members_add on public.azi_messenger_group_members for insert to authenticated with check (
  (user_id=auth.uid() and exists(select 1 from public.azi_messenger_groups g where g.id=group_id and (g.created_by=auth.uid() or g.is_private=false)))
  or public.azi_is_group_admin(group_id)
);
drop policy if exists azi_messenger_group_members_remove on public.azi_messenger_group_members;
create policy azi_messenger_group_members_remove on public.azi_messenger_group_members for delete to authenticated using (public.azi_is_group_admin(group_id) or user_id=auth.uid());
drop policy if exists azi_messenger_group_messages_read on public.azi_messenger_group_messages;
create policy azi_messenger_group_messages_read on public.azi_messenger_group_messages for select to authenticated using (public.azi_is_group_member(group_id));
drop policy if exists azi_messenger_group_messages_send on public.azi_messenger_group_messages;
create policy azi_messenger_group_messages_send on public.azi_messenger_group_messages for insert to authenticated with check (sender_id=auth.uid() and public.azi_is_group_member(group_id));
drop policy if exists azi_messenger_channels_read on public.azi_messenger_channels;
create policy azi_messenger_channels_read on public.azi_messenger_channels for select to authenticated using (is_public or owner_id=auth.uid() or public.azi_is_channel_member(id));
drop policy if exists azi_messenger_channels_create on public.azi_messenger_channels;
create policy azi_messenger_channels_create on public.azi_messenger_channels for insert to authenticated with check (owner_id=auth.uid());
drop policy if exists azi_messenger_channels_update on public.azi_messenger_channels;
create policy azi_messenger_channels_update on public.azi_messenger_channels for update to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists azi_messenger_channels_delete on public.azi_messenger_channels;
create policy azi_messenger_channels_delete on public.azi_messenger_channels for delete to authenticated using (owner_id=auth.uid());
drop policy if exists azi_messenger_channel_members_read on public.azi_messenger_channel_members;
create policy azi_messenger_channel_members_read on public.azi_messenger_channel_members for select to authenticated using (public.azi_is_channel_member(channel_id) or exists(select 1 from public.azi_messenger_channels c where c.id=channel_id and c.owner_id=auth.uid()));
drop policy if exists azi_messenger_channel_members_add on public.azi_messenger_channel_members;
create policy azi_messenger_channel_members_add on public.azi_messenger_channel_members for insert to authenticated with check (
  (user_id=auth.uid() and exists(select 1 from public.azi_messenger_channels c where c.id=channel_id and (c.owner_id=auth.uid() or c.is_public=true)))
  or exists(select 1 from public.azi_messenger_channels c where c.id=channel_id and c.owner_id=auth.uid())
);
drop policy if exists azi_messenger_channel_posts_read on public.azi_messenger_channel_posts;
create policy azi_messenger_channel_posts_read on public.azi_messenger_channel_posts for select to authenticated using (exists(select 1 from public.azi_messenger_channels c where c.id=channel_id and c.is_public) or public.azi_is_channel_member(channel_id));
drop policy if exists azi_messenger_channel_posts_send on public.azi_messenger_channel_posts;
create policy azi_messenger_channel_posts_send on public.azi_messenger_channel_posts for insert to authenticated with check (author_id=auth.uid() and exists(select 1 from public.azi_messenger_channels c where c.id=channel_id and c.owner_id=auth.uid()));
