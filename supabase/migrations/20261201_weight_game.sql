-- EGGILLION weight game (v2) — additive, backward-compatible migration.
-- Leaves the trivia `answers` table and its views untouched; new scores live in their own tables
-- so trivia scores and weight-game scores never mix.

create table if not exists public.weigh_plays (
  id           bigint generated always as identity primary key,
  player       text not null check (char_length(player) between 1 and 64),
  player_name  text not null default '' check (char_length(player_name) <= 20),
  day          date not null,
  round_no     smallint not null check (round_no between 1 and 6),
  round_id     text not null check (char_length(round_id) between 1 and 48),
  guess_g      double precision not null check (guess_g >= 0 and guess_g < 1e10),
  points       smallint not null check (points between 0 and 100),
  game_version smallint not null default 2,
  created_at   timestamptz not null default now(),
  constraint weigh_plays_one_per_round unique (player, day, round_no)
);
create index if not exists weigh_plays_day_idx on public.weigh_plays (day);

-- optional leaderboard nickname, set once per player per day (insert-only, so nobody can rename anyone)
create table if not exists public.weigh_names (
  player     text not null check (char_length(player) between 1 and 64),
  day        date not null,
  name       text not null check (char_length(name) between 1 and 20),
  created_at timestamptz not null default now(),
  primary key (player, day)
);

create or replace view public.weigh_daily with (security_invoker = on) as
  select p.day, p.player,
         coalesce(max(n.name), max(p.player_name)) as player_name,
         sum(p.points)::int as total,
         count(*)::int as rounds
  from public.weigh_plays p
  left join public.weigh_names n on n.player = p.player and n.day = p.day
  group by p.day, p.player;

alter table public.weigh_plays enable row level security;
alter table public.weigh_names enable row level security;

drop policy if exists "read weigh plays" on public.weigh_plays;
create policy "read weigh plays" on public.weigh_plays for select to anon, authenticated using (true);
drop policy if exists "add weigh plays" on public.weigh_plays;
create policy "add weigh plays" on public.weigh_plays for insert to anon, authenticated
  with check (day between current_date - 1 and current_date + 1);

drop policy if exists "read weigh names" on public.weigh_names;
create policy "read weigh names" on public.weigh_names for select to anon, authenticated using (true);
drop policy if exists "add weigh names" on public.weigh_names;
create policy "add weigh names" on public.weigh_names for insert to anon, authenticated
  with check (day between current_date - 1 and current_date + 1);

grant select, insert on public.weigh_plays, public.weigh_names to anon, authenticated;
grant select on public.weigh_daily to anon, authenticated;
