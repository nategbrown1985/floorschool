-- Floor School channel posts. Scheduled jobs drop drafts through fs_ingest; nothing is public until an admin approves it.
create table if not exists public.fs_posts (
  id text primary key check (char_length(id) between 3 and 120),
  channel text not null check (channel in ('news', 'floor', 'mind', 'cornell')),
  kind text not null check (kind in ('news', 'insight', 'riddle', 'sort', 'callout', 'video')),
  data jsonb not null,
  source_url text check (source_url is null or char_length(source_url) <= 500),
  status text not null default 'draft' check (status in ('draft', 'approved', 'skipped')),
  created_at timestamptz not null default now(),
  published_at timestamptz
);
alter table public.fs_posts enable row level security;
drop policy if exists fs_posts_read on public.fs_posts;
create policy fs_posts_read on public.fs_posts for select to anon, authenticated using (status = 'approved' or public.fs_is_admin());
drop policy if exists fs_posts_review on public.fs_posts;
create policy fs_posts_review on public.fs_posts for update to authenticated using (public.fs_is_admin()) with check (public.fs_is_admin());
revoke all on public.fs_posts from anon, authenticated;
grant select on public.fs_posts to anon;
grant select, update on public.fs_posts to authenticated;

-- One secret the morning jobs present. Stored hashed; nobody can read it through the API.
create extension if not exists pgcrypto;
create table if not exists public.fs_ingest_keys (hash text primary key, label text not null, created_at timestamptz not null default now());
alter table public.fs_ingest_keys enable row level security;
revoke all on public.fs_ingest_keys from anon, authenticated;

-- Jobs call this with their key and a JSON array of drafts. Drafts only: the job can never approve or publish.
create or replace function public.fs_ingest(key text, posts jsonb) returns int
language plpgsql security definer set search_path = public, extensions as $$
declare p jsonb; n int := 0;
begin
  if not exists (select 1 from public.fs_ingest_keys where hash = encode(digest(key, 'sha256'), 'hex')) then
    raise exception 'bad key';
  end if;
  if jsonb_typeof(posts) <> 'array' or jsonb_array_length(posts) > 20 then raise exception 'bad batch'; end if;
  for p in select * from jsonb_array_elements(posts) loop
    insert into public.fs_posts (id, channel, kind, data, source_url, status)
    values (p->>'id', p->>'channel', p->>'kind', p->'data', p->>'source_url', 'draft')
    on conflict (id) do nothing;
    if found then n := n + 1; end if;
  end loop;
  return n;
end;
$$;
revoke all on function public.fs_ingest(text, jsonb) from public;
grant execute on function public.fs_ingest(text, jsonb) to anon;
