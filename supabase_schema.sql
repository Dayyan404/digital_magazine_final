-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- PROFILES TABLE
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text,
  full_name text,
  avatar_url text,
  role text default 'user' check (role in ('admin', 'user')),
  created_at timestamptz default now()
);

-- Turn on RLS
alter table public.profiles enable row level security;

-- PROFILES POLICIES
create policy "Public profiles are viewable by everyone" 
  on profiles for select 
  using ( true );

create policy "Users can update own profile" 
  on profiles for update 
  using ( auth.uid() = id );

-- POSTS TABLE
create table public.posts (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  content text,
  cover_image text,
  author_id uuid references public.profiles(id) not null,
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now()
);

-- Turn on RLS
alter table public.posts enable row level security;

-- POSTS POLICIES
create policy "Approved posts are viewable by everyone" 
  on posts for select 
  using ( status = 'approved' );

create policy "Admins can view all posts" 
  on posts for select 
  using ( 
    exists ( select 1 from profiles where id = auth.uid() and role = 'admin' )
  );

create policy "Authors can view own posts" 
  on posts for select 
  using ( auth.uid() = author_id );

create policy "Authenticated users can insert posts" 
  on posts for insert 
  with check ( auth.uid() = author_id );

create policy "Authors can update own pending posts" 
  on posts for update 
  using ( auth.uid() = author_id and status = 'pending' );

create policy "Admins can update any post" 
  on posts for update 
  using ( 
    exists ( select 1 from profiles where id = auth.uid() and role = 'admin' )
  );

create policy "Admins can delete any post" 
  on posts for delete 
  using ( 
    exists ( select 1 from profiles where id = auth.uid() and role = 'admin' )
  );

-- REACTIONS TABLE
create table public.reactions (
  id uuid default uuid_generate_v4() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  type text check (type in ('like', 'love', 'insight')),
  unique(post_id, user_id)
);

-- Turn on RLS
alter table public.reactions enable row level security;

-- REACTIONS POLICIES
create policy "Reactions are viewable by everyone" 
  on reactions for select 
  using ( true );

create policy "Authenticated users can insert reactions" 
  on reactions for insert 
  with check ( auth.uid() = user_id );

create policy "Users can delete own reactions" 
  on reactions for delete 
  using ( auth.uid() = user_id );

create policy "Users can update own reactions" 
  on reactions for update 
  using ( auth.uid() = user_id );

-- COMMENTS TABLE
create table public.comments (
  id uuid default uuid_generate_v4() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comment text not null,
  created_at timestamptz default now()
);

-- Turn on RLS
alter table public.comments enable row level security;

-- COMMENTS POLICIES
create policy "Comments are viewable by everyone" 
  on comments for select 
  using ( true );

create policy "Authenticated users can insert comments" 
  on comments for insert 
  with check ( auth.uid() = user_id );

create policy "Admins can delete comments" 
  on comments for delete 
  using ( 
    exists ( select 1 from profiles where id = auth.uid() and role = 'admin' )
  );

-- TRIGGER FOR NEW USER -> PROFILE
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'user');
  return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if exists to avoid error on rerun
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- STORAGE BUCKET SCRIPT (Run in SQL Editor if needed, or use UI)
-- insert into storage.buckets (id, name, public) values ('post-covers', 'post-covers', true);
-- create policy "Public Access" on storage.objects for select using ( bucket_id = 'post-covers' );
-- create policy "Authenticated users can upload" on storage.objects for insert with check ( bucket_id = 'post-covers' and auth.role() = 'authenticated' );
