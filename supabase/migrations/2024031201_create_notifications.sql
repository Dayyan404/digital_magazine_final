-- NOTIFICATIONS TABLE
create table public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null, -- Recipient
  actor_id uuid references public.profiles(id) on delete cascade,         -- Person who triggered it
  type text not null,                                                     -- 'like', 'comment', 'post_approved', 'magazine_submission', etc.
  post_id uuid references public.posts(id) on delete cascade,
  magazine_id uuid references public.magazines(id) on delete cascade,
  content text,                                                            -- Optional message snippet
  is_read boolean default false,
  created_at timestamptz default now()
);

-- Turn on RLS
alter table public.notifications enable row level security;

-- POLICIES
create policy "Users can view relevant notifications"
  on notifications for select
  using ( auth.uid() = user_id or auth.uid() = actor_id );

create policy "Users can update own notifications"
  on notifications for update
  using ( auth.uid() = user_id );

create policy "Users can insert notifications"
  on notifications for insert
  with check ( auth.role() = 'authenticated' and (actor_id is null or auth.uid() = actor_id) );

-- Enable Realtime
alter publication supabase_realtime add table notifications;

-- PROFILE SYNC (Run this once to fix legacy users)
insert into public.profiles (id, email, full_name, role)
select id, email, raw_user_meta_data->>'full_name', 'user'
from auth.users
where id not in (select id from public.profiles)
on conflict (id) do nothing;
