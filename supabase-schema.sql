-- VTizen Audio: chạy toàn bộ trong Supabase SQL Editor
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default 'Người dùng',
  role text not null default 'user' check (role in ('user','admin')),
  status text not null default 'active' check (status in ('active','deletion_requested','suspended')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id,email,display_name)
  values (new.id,new.email,coalesce(new.raw_user_meta_data->>'display_name','Người dùng'))
  on conflict (id) do update set email=excluded.email;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.site_content (
  id integer primary key check (id=1),
  content jsonb not null default '{"stories":[],"music":[],"posts":[],"events":[]}'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
insert into public.site_content(id,content) values(1,'{"stories":[],"music":[],"posts":[],"events":[]}'::jsonb) on conflict(id) do nothing;

create table if not exists public.user_library (
  user_id uuid primary key references auth.users(id) on delete cascade,
  favorites text[] not null default '{}',
  history text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  story_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.site_content enable row level security;
alter table public.user_library enable row level security;
alter table public.comments enable row level security;

-- Raw site content is restricted to Admin; a filtered public RPC is created after helper functions below.
drop policy if exists "Public read site content" on public.site_content;
drop policy if exists "Admin read site content" on public.site_content;

-- SECURITY DEFINER helper avoids recursive RLS when checking the Admin role.
create or replace function public.vt_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and status='active');
$$;
revoke all on function public.vt_is_admin() from public;
grant execute on function public.vt_is_admin() to authenticated;

-- Only one Admin account is allowed. This index also prevents accidental promotion of a second account.
create unique index if not exists profiles_single_admin_idx on public.profiles ((role)) where role='admin';

create or replace function public.vt_is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and status='active');
$$;
revoke all on function public.vt_is_active_user() from public;
grant execute on function public.vt_is_active_user() to authenticated;

create policy "Admin read site content" on public.site_content for select to authenticated
using (public.vt_is_admin());

-- Public readers receive stories/music/events and published posts only; drafts remain private.
create or replace function public.vt_public_site_content()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_set(
    coalesce((select content from public.site_content where id=1), '{}'::jsonb),
    '{posts}',
    coalesce((
      select jsonb_agg(p.value order by p.ord)
      from jsonb_array_elements(coalesce((select content->'posts' from public.site_content where id=1), '[]'::jsonb))
        with ordinality as p(value, ord)
      where coalesce(p.value->>'published', 'true') <> 'false'
        and btrim(coalesce(p.value->>'title', '')) <> ''
    ), '[]'::jsonb),
    true
  );
$$;
revoke all on function public.vt_public_site_content() from public;
grant execute on function public.vt_public_site_content() to anon, authenticated;

-- Profiles: each user sees own profile; active Admins can view all profiles.
drop policy if exists "Read own profile or admin" on public.profiles;
create policy "Read own profile or admin" on public.profiles for select to authenticated
using (auth.uid()=id or public.vt_is_admin());
drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles for update to authenticated
using (auth.uid()=id and status='active') with check (auth.uid()=id and role='user' and status in ('active','deletion_requested'));
-- A normal browser session may edit only display_name and request deletion; it cannot promote itself.
revoke update on public.profiles from authenticated;
grant update (display_name,status) on public.profiles to authenticated;
drop policy if exists "Admin manages other account status" on public.profiles;
create policy "Admin manages other account status" on public.profiles for update to authenticated
using (public.vt_is_admin() and id <> auth.uid())
with check (public.vt_is_admin() and id <> auth.uid());

-- Only active Admins can change published content.
drop policy if exists "Admin writes site content" on public.site_content;
create policy "Admin writes site content" on public.site_content for all to authenticated
using (public.vt_is_admin())
with check (public.vt_is_admin());

-- Users manage only their own reading library.
drop policy if exists "Own library all" on public.user_library;
create policy "Own library all" on public.user_library for all to authenticated
using (auth.uid()=user_id and public.vt_is_active_user())
with check (auth.uid()=user_id and public.vt_is_active_user());

-- Anyone can read comments; signed-in users can post as themselves.
drop policy if exists "Public read comments" on public.comments;
create policy "Public read comments" on public.comments for select using (true);
drop policy if exists "Signed users insert comments" on public.comments;
create policy "Signed users insert comments" on public.comments for insert to authenticated
with check (auth.uid()=user_id and public.vt_is_active_user());

-- Public bucket: audio and cover URLs must be playable by visitors without signing in.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('vtizen-media','vtizen-media',true,52428800,array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav','audio/webm','audio/flac'])
on conflict(id) do update set name=excluded.name, public=excluded.public, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

-- Signed-in Admins may upload/update/delete files in the VTizen bucket.
drop policy if exists "Admin upload VTizen media" on storage.objects;
create policy "Admin upload VTizen media" on storage.objects for insert to authenticated
with check (bucket_id='vtizen-media' and public.vt_is_admin());
drop policy if exists "Admin update VTizen media" on storage.objects;
create policy "Admin update VTizen media" on storage.objects for update to authenticated
using (bucket_id='vtizen-media' and public.vt_is_admin())
with check (bucket_id='vtizen-media' and public.vt_is_admin());
drop policy if exists "Admin delete VTizen media" on storage.objects;
create policy "Admin delete VTizen media" on storage.objects for delete to authenticated
using (bucket_id='vtizen-media' and public.vt_is_admin());


-- Explicit table privileges (RLS policies above still decide which rows are accessible).
revoke all on public.site_content from anon, authenticated;
grant select, insert, update on public.site_content to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.user_library to authenticated;
grant select on public.comments to anon, authenticated;
grant insert, delete on public.comments to authenticated;
