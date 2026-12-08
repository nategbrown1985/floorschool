-- Floor School. Lives in the same backend as The VideoBookclub; every table is prefixed fs_ and nothing touches the VideoBookclub tables.

-- Who can approve artifacts.
create table if not exists public.fs_admins (email text primary key);
alter table public.fs_admins enable row level security;
revoke all on public.fs_admins from anon, authenticated;
insert into public.fs_admins (email) values ('nate.brown@preshift.app') on conflict do nothing;

create or replace function public.fs_is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.fs_admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.fs_is_admin() from public, anon;
grant execute on function public.fs_is_admin() to anon, authenticated;

-- Follows, useful/save reactions and notify-me requests. Each row belongs to one member.
create table if not exists public.fs_follows (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  channel text not null check (char_length(channel) <= 40),
  created_at timestamptz not null default now(),
  primary key (user_id, channel)
);
create table if not exists public.fs_reactions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  post_id text not null check (char_length(post_id) <= 80),
  kind text not null check (kind in ('useful', 'save')),
  created_at timestamptz not null default now(),
  primary key (user_id, post_id, kind)
);
create table if not exists public.fs_notify (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  channel text not null check (char_length(channel) <= 40),
  created_at timestamptz not null default now(),
  primary key (user_id, channel)
);
alter table public.fs_follows enable row level security;
alter table public.fs_reactions enable row level security;
alter table public.fs_notify enable row level security;
drop policy if exists fs_follows_own on public.fs_follows;
create policy fs_follows_own on public.fs_follows for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists fs_reactions_own on public.fs_reactions;
create policy fs_reactions_own on public.fs_reactions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists fs_notify_own on public.fs_notify;
create policy fs_notify_own on public.fs_notify for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.fs_follows, public.fs_reactions, public.fs_notify from anon;
grant select, insert, delete on public.fs_follows, public.fs_reactions, public.fs_notify to authenticated;

-- Public "found this useful" counts. Counts only, never who.
create or replace function public.fs_useful_counts() returns table (post_id text, n bigint)
language sql security definer set search_path = public stable as $$
  select post_id, count(*) from public.fs_reactions where kind = 'useful' group by post_id;
$$;
revoke all on function public.fs_useful_counts() from public;
grant execute on function public.fs_useful_counts() to anon, authenticated;

-- Artifacts members post. Nobody but the author and an admin sees one until an admin approves it.
create table if not exists public.fs_artifacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  module text not null check (module ~ '^0[1-6]$'),
  ran_on text not null default '' check (char_length(ran_on) <= 400),
  found text not null default '' check (char_length(found) <= 600),
  changed text not null default '' check (char_length(changed) <= 600),
  display_as text not null check (char_length(display_as) between 1 and 80),
  image_path text check (image_path is null or char_length(image_path) <= 200),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 300),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.fs_artifacts enable row level security;
drop policy if exists fs_art_read on public.fs_artifacts;
create policy fs_art_read on public.fs_artifacts for select to anon, authenticated
  using (status = 'approved' or user_id = auth.uid() or public.fs_is_admin());
drop policy if exists fs_art_insert on public.fs_artifacts;
create policy fs_art_insert on public.fs_artifacts for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and reviewed_at is null and review_note is null);
drop policy if exists fs_art_delete on public.fs_artifacts;
create policy fs_art_delete on public.fs_artifacts for delete to authenticated using (user_id = auth.uid() or public.fs_is_admin());
drop policy if exists fs_art_review on public.fs_artifacts;
create policy fs_art_review on public.fs_artifacts for update to authenticated using (public.fs_is_admin()) with check (public.fs_is_admin());
revoke all on public.fs_artifacts from anon, authenticated;
grant select on public.fs_artifacts to anon;
grant select, insert, delete, update on public.fs_artifacts to authenticated;

-- Screenshots. Members upload only into a folder named for their own id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fs-artifacts', 'fs-artifacts', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists fs_upload_own on storage.objects;
create policy fs_upload_own on storage.objects for insert to authenticated
  with check (bucket_id = 'fs-artifacts' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists fs_delete_own on storage.objects;
create policy fs_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'fs-artifacts' and ((storage.foldername(name))[1] = auth.uid()::text or public.fs_is_admin()));
