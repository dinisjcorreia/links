-- Create a table for public profiles
create table profiles (
  id uuid references auth.users on delete cascade not null primary key,
  updated_at timestamp with time zone,
  username text unique,
  full_name text,
  avatar_url text,
  website text,

  constraint username_length check (char_length(username) >= 3)
);

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security for more details.
alter table profiles enable row level security;

create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check ((select auth.uid()) = id);

create policy "Users can update own profile." on profiles
  for update using ((select auth.uid()) = id);

-- This triggers a profile creation on user signup
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url, username)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'username');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Create a table for folders
create table folders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  position integer,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table folders enable row level security;

create policy "Folders are viewable by everyone." on folders
  for select using (true);

create policy "Users can insert their own folders." on folders
  for insert with check ((select auth.uid()) = user_id);

create policy "Users can update their own folders." on folders
  for update using ((select auth.uid()) = user_id);

create policy "Users can delete their own folders." on folders
  for delete using ((select auth.uid()) = user_id);

-- Create a table for links
create table links (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  folder_id uuid references folders on delete set null,
  title text not null,
  url text not null,
  position integer,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table links enable row level security;

create policy "Links are viewable by everyone." on links
  for select using (true);

create policy "Users can insert their own links." on links
  for insert with check ((select auth.uid()) = user_id);

create policy "Users can update their own links." on links
  for update using ((select auth.uid()) = user_id);

create policy "Users can delete their own links." on links
  for delete using ((select auth.uid()) = user_id);

-- Create avatars bucket
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Allow public access to avatars
create policy "Avatar images are publicly accessible."
  on storage.objects for select
  using ( bucket_id = 'avatars' );

-- Allow authenticated users to upload avatars
create policy "Anyone can upload an avatar."
  on storage.objects for insert
  with check ( bucket_id = 'avatars' and auth.role() = 'authenticated' );

-- Allow users to update their own avatar
create policy "Users can update their own avatar."
  on storage.objects for update
  using ( auth.uid() = owner )
  with check ( bucket_id = 'avatars' );
