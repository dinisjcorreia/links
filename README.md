Links
(`links-fawn-iota.vercel.app`)
=====

A personal link hub built with Next.js (App Router) and Supabase. Authenticated users can manage a profile, create folders, add/edit/delete links (in folders or at the root), upload an avatar, and reorder everything. The public home page shows the profile and links in the saved order.

Stack
-----
- Next.js 16 (App Router) with React 19
- Supabase (Auth, Postgres, Storage)
- Tailwind CSS 4

Features
--------
- Email/password auth with Supabase
- Dashboard for folders and links: create, edit, delete, move between folders, reorder (↑/↓)
- Root (uncategorized) links supported
- Settings page: update username, full name, avatar upload, email/password
- Public home page mirrors the saved order for folders and links

Getting started
---------------
1) Install deps: `npm install`  
2) Environment (e.g. `.env.local`):
```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```
3) Run dev server: `npm run dev` then open `http://localhost:3000`.

Database schema
---------------
Use the Supabase SQL editor to create/update tables. Minimal schema (includes ordering columns):
```sql
create table if not exists profiles (
  id uuid references auth.users on delete cascade not null primary key,
  updated_at timestamptz,
  username text unique,
  full_name text,
  avatar_url text,
  website text,
  constraint username_length check (char_length(username) >= 3)
);

create table if not exists folders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  position integer,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

create table if not exists links (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  folder_id uuid references folders on delete set null,
  title text not null,
  url text not null,
  position integer,
  created_at timestamptz default timezone('utc'::text, now()) not null
);
```

Reordering UX
-------------
- Dashboard: use the ↑ / ↓ controls next to folders and links (inside folders and in “Uncategorized Links”).  
- Ordering is saved via `position` and reflected on the public home page.

Scripts
-------
- `npm run dev` – start the Next.js dev server.
- `npm run build` – production build.
- `npm run start` – run the built app.
- `npm run lint` – lint the project.
