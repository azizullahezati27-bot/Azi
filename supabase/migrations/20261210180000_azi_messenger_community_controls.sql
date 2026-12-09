-- Additional member administration and channel leave permissions.
drop policy if exists azi_messenger_group_members_manage on public.azi_messenger_group_members;
create policy azi_messenger_group_members_manage on public.azi_messenger_group_members for update to authenticated
using (public.azi_is_group_admin(group_id) and role <> 'owner')
with check (public.azi_is_group_admin(group_id) and role <> 'owner');
drop policy if exists azi_messenger_channel_members_leave on public.azi_messenger_channel_members;
create policy azi_messenger_channel_members_leave on public.azi_messenger_channel_members for delete to authenticated
using (user_id=auth.uid() or exists(select 1 from public.azi_messenger_channels c where c.id=channel_id and c.owner_id=auth.uid()));
drop policy if exists azi_messenger_channel_members_manage on public.azi_messenger_channel_members;
create policy azi_messenger_channel_members_manage on public.azi_messenger_channel_members for update to authenticated
using (exists(select 1 from public.azi_messenger_channels c where c.id=channel_id and c.owner_id=auth.uid()))
with check (exists(select 1 from public.azi_messenger_channels c where c.id=channel_id and c.owner_id=auth.uid()));
