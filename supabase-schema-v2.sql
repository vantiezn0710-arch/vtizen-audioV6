-- VTizen Audio: SCHEMA V2 (chạy SAU supabase-schema.sql, có thể chạy lại nhiều lần)
-- 1) Bình luận: trả lời + tim
alter table public.comments add column if not exists parent_id uuid references public.comments(id) on delete cascade;
create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (comment_id, user_id));
alter table public.comment_likes enable row level security;
drop policy if exists "read likes" on public.comment_likes;
create policy "read likes" on public.comment_likes for select using (true);
drop policy if exists "like as self" on public.comment_likes;
create policy "like as self" on public.comment_likes for insert to authenticated with check (auth.uid()=user_id and public.vt_is_active_user());
drop policy if exists "unlike as self" on public.comment_likes;
create policy "unlike as self" on public.comment_likes for delete to authenticated
using (auth.uid()=user_id and public.vt_is_active_user());
drop policy if exists "delete own or admin comment" on public.comments;
create policy "delete own or admin comment" on public.comments for delete to authenticated
using ((auth.uid()=user_id and public.vt_is_active_user()) or public.vt_is_admin());

-- 2) Điểm + thời gian online (cho bảng xếp hạng)
alter table public.profiles add column if not exists online_seconds integer not null default 0;
alter table public.profiles add column if not exists points integer not null default 0;
alter table public.profiles add column if not exists last_ping timestamptz;
create or replace function public.vt_ping() returns void language plpgsql security definer set search_path=public as $$
begin
  update public.profiles set online_seconds=online_seconds+60, last_ping=now()
  where id=auth.uid() and status='active' and (last_ping is null or last_ping < now()-interval '50 seconds');
end $$;
revoke all on function public.vt_ping() from public; grant execute on function public.vt_ping() to authenticated;
create or replace function public.vt_points_comment() returns trigger language plpgsql security definer set search_path=public as $$
begin update public.profiles set points=points+3 where id=new.user_id; return new; end $$;
drop trigger if exists vt_t_comment on public.comments;
create trigger vt_t_comment after insert on public.comments for each row execute procedure public.vt_points_comment();
create or replace function public.vt_points_like() returns trigger language plpgsql security definer set search_path=public as $$
begin update public.profiles set points=points+1 where id=(select user_id from public.comments where id=new.comment_id) and id<>new.user_id; return new; end $$;
drop trigger if exists vt_t_like on public.comment_likes;
create trigger vt_t_like after insert on public.comment_likes for each row execute procedure public.vt_points_like();
create or replace function public.vt_leaderboard() returns table(display_name text, online_seconds integer, points integer)
language sql stable security definer set search_path=public as $$
  select display_name, online_seconds, points from public.profiles
  where role='user' and status='active' order by (points + online_seconds/60) desc limit 30;
$$;
grant execute on function public.vt_leaderboard() to anon, authenticated;

-- 3) Liên hệ Admin
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 1 and 60),
  email text not null check (char_length(email) between 3 and 200),
  subject text not null check (char_length(subject) between 1 and 120),
  body text not null check (char_length(body) between 1 and 3000),
  status text not null default 'new' check (status in ('new','done')),
  admin_reply text,
  created_at timestamptz not null default now());
alter table public.messages enable row level security;
drop policy if exists "send message" on public.messages;
create policy "send message" on public.messages for insert to anon, authenticated
with check (status='new' and admin_reply is null and (user_id is null or (user_id=auth.uid() and public.vt_is_active_user())));
drop policy if exists "read own or admin messages" on public.messages;
create policy "read own or admin messages" on public.messages for select to authenticated using (user_id=auth.uid() or public.vt_is_admin());
drop policy if exists "admin updates messages" on public.messages;
create policy "admin updates messages" on public.messages for update to authenticated using (public.vt_is_admin()) with check (public.vt_is_admin());

-- 4) Playlist chia sẻ
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  is_public boolean not null default true,
  share_code text not null unique default substr(md5(random()::text || clock_timestamp()::text),1,8),
  created_at timestamptz not null default now());
create table if not exists public.playlist_items (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  story_id text not null,
  added_at timestamptz not null default now(),
  primary key (playlist_id, story_id));
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
drop policy if exists "read playlists" on public.playlists;
create policy "read playlists" on public.playlists for select using (is_public or owner=auth.uid());
drop policy if exists "own playlists write" on public.playlists;
create policy "own playlists write" on public.playlists for all to authenticated
using (owner=auth.uid() and public.vt_is_active_user())
with check (owner=auth.uid() and public.vt_is_active_user());
drop policy if exists "read items" on public.playlist_items;
create policy "read items" on public.playlist_items for select using (exists(select 1 from public.playlists p where p.id=playlist_id and (p.is_public or p.owner=auth.uid())));
drop policy if exists "own items write" on public.playlist_items;
create policy "own items write" on public.playlist_items for all to authenticated
using (public.vt_is_active_user() and exists(select 1 from public.playlists p where p.id=playlist_id and p.owner=auth.uid()))
with check (public.vt_is_active_user() and exists(select 1 from public.playlists p where p.id=playlist_id and p.owner=auth.uid()));


-- Explicit privileges. RLS policies remain the authority for data visibility and ownership.
grant select on public.comment_likes to anon, authenticated;
grant insert, delete on public.comment_likes to authenticated;
grant select on public.messages to authenticated;
grant insert on public.messages to anon, authenticated;
grant update on public.messages to authenticated;
grant select, insert, update, delete on public.playlists to authenticated;
grant select on public.playlists to anon;
grant select, insert, update, delete on public.playlist_items to authenticated;
grant select on public.playlist_items to anon;
