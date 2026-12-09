-- AZi social activity notifications: likes, comments, and new followers.
-- The existing azi_notifications table remains shared with the legacy social app.
alter table public.azi_notifications
  drop constraint if exists azi_notifications_notification_type_check;
alter table public.azi_notifications
  add constraint azi_notifications_notification_type_check
  check (notification_type in ('friend_request','friend_accepted','direct_message','app_like','app_comment','app_follow','app_message'));

create or replace function public.azi_app_notify_post_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_actor_id uuid;
  v_actor_name text;
  v_type text;
  v_title text;
  v_post_id uuid;
begin
  if tg_table_name = 'azi_app_post_likes' then
    v_post_id := new.post_id;
    v_actor_id := new.user_id;
    select p.author_id into v_owner from public.azi_app_posts p where p.id = new.post_id;
    v_type := 'app_like';
    v_title := 'پست شما پسندیده شد';
  elsif tg_table_name = 'azi_app_comments' then
    v_post_id := new.post_id;
    v_actor_id := new.author_id;
    select p.author_id into v_owner from public.azi_app_posts p where p.id = new.post_id;
    v_type := 'app_comment';
    v_title := 'نظر جدید روی پست شما';
  else
    return new;
  end if;
  select coalesce(p.display_name, 'یک کاربر AZi') into v_actor_name
    from public.azi_app_profiles p where p.id = v_actor_id;
  if v_owner is not null and v_owner <> v_actor_id then
    insert into public.azi_notifications(user_id, actor_id, notification_type, entity_id, title, body)
    values (
      v_owner,
      case when exists (select 1 from public.profiles p where p.id = v_actor_id)
        then v_actor_id else null end,
      v_type,
      v_post_id,
      v_title,
      coalesce(v_actor_name, 'یک کاربر AZi') ||
        case when v_type = 'app_like' then ' پست شما را پسندید.' else ' روی پست شما نظر نوشت.' end
    );
  end if;
  return new;
end;
$$;

create or replace function public.azi_app_notify_new_follower()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_name text;
begin
  select coalesce(p.display_name, 'یک کاربر AZi') into v_actor_name
    from public.azi_app_profiles p where p.id = new.follower_id;
  insert into public.azi_notifications(user_id, actor_id, notification_type, entity_id, title, body)
  values (
    new.following_id,
    case when exists (select 1 from public.profiles p where p.id = new.follower_id)
      then new.follower_id else null end,
    'app_follow',
    new.follower_id,
    'دنبال‌کننده جدید',
    coalesce(v_actor_name, 'یک کاربر AZi') || ' شما را دنبال کرد.'
  );
  return new;
end;
$$;

drop trigger if exists azi_app_like_notification on public.azi_app_post_likes;
create trigger azi_app_like_notification after insert on public.azi_app_post_likes
for each row execute function public.azi_app_notify_post_owner();

drop trigger if exists azi_app_comment_notification on public.azi_app_comments;
create trigger azi_app_comment_notification after insert on public.azi_app_comments
for each row execute function public.azi_app_notify_post_owner();

drop trigger if exists azi_app_follow_notification on public.azi_app_follows;
create trigger azi_app_follow_notification after insert on public.azi_app_follows
for each row execute function public.azi_app_notify_new_follower();

create or replace function public.azi_app_notify_new_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_name text;
begin
  if new.sender_id = new.recipient_id then return new; end if;
  select coalesce(p.display_name, 'یک کاربر AZi') into v_actor_name
    from public.azi_app_profiles p where p.id = new.sender_id;
  insert into public.azi_notifications(user_id, actor_id, notification_type, entity_id, title, body)
  values (
    new.recipient_id,
    case when exists (select 1 from public.profiles p where p.id = new.sender_id)
      then new.sender_id else null end,
    'app_message',
    new.id,
    'پیام خصوصی جدید',
    coalesce(v_actor_name, 'یک کاربر AZi') || ' برای شما پیام فرستاد.'
  );
  return new;
end;
$$;

drop trigger if exists azi_app_message_notification on public.azi_app_messages;
create trigger azi_app_message_notification after insert on public.azi_app_messages
for each row execute function public.azi_app_notify_new_message();

revoke all on function public.azi_app_notify_post_owner() from public, anon, authenticated;
revoke all on function public.azi_app_notify_new_follower() from public, anon, authenticated;
revoke all on function public.azi_app_notify_new_message() from public, anon, authenticated;

grant select, update, delete on public.azi_notifications to authenticated;
alter table public.azi_notifications enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'azi_notifications'
  ) then
    alter publication supabase_realtime add table public.azi_notifications;
  end if;
end $$;
