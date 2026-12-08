-- Floor School polls. One tap per member per poll; no free text. Counts are public once the poll is approved.
alter table public.fs_posts drop constraint if exists fs_posts_kind_check;
alter table public.fs_posts add constraint fs_posts_kind_check check (kind in ('news', 'insight', 'riddle', 'sort', 'callout', 'video', 'poll'));

create table if not exists public.fs_votes (
  post_id text not null references public.fs_posts(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  choice smallint not null check (choice between 0 and 5),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.fs_votes enable row level security;
drop policy if exists fs_votes_mine on public.fs_votes;
create policy fs_votes_mine on public.fs_votes for select to authenticated using (user_id = auth.uid());
drop policy if exists fs_votes_cast on public.fs_votes;
create policy fs_votes_cast on public.fs_votes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.fs_posts p where p.id = post_id and p.kind = 'poll' and p.status = 'approved'));
drop policy if exists fs_votes_wipe on public.fs_votes;
create policy fs_votes_wipe on public.fs_votes for delete to authenticated using (user_id = auth.uid());
revoke all on public.fs_votes from anon, authenticated;
grant select, insert, delete on public.fs_votes to authenticated;

-- Totals per option, approved polls only. Nobody sees who voted for what.
create or replace function public.fs_poll_counts() returns table (post_id text, choice smallint, n bigint)
language sql stable security definer set search_path = public as $$
  select v.post_id, v.choice, count(*) from public.fs_votes v
  join public.fs_posts p on p.id = v.post_id and p.status = 'approved'
  group by v.post_id, v.choice;
$$;
revoke all on function public.fs_poll_counts() from public;
grant execute on function public.fs_poll_counts() to anon, authenticated;
