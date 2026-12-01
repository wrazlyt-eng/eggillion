-- EGGILLION safety pass (additive / non-destructive; no data is deleted).

-- 1) The trivia game is retired: make its table read-only. Old answers stay.
drop policy if exists "anyone can add answers" on public.answers;
revoke insert on public.answers from anon, authenticated;

-- 2) Leaderboard name filter (also applied in the browser). Matches letters only, so "F.u.c.k" is caught;
--    the word list avoids short words that hide inside normal names (Dickens, Hancock, grapes…).
create or replace function public.weigh_name_ok(n text) returns boolean
language sql immutable set search_path = '' as $$
  select n is null or lower(regexp_replace(n, '[^a-zA-Z]', '', 'g')) !~
    '(fuck|shit|bitch|cunt|nigg|faggot|pussy|whore|slut|nazi|hitler|retard|porn|asshole|twat|kike|cumshot|dildo|jizz)'
$$;
alter table public.weigh_plays drop constraint if exists weigh_plays_name_ok;
alter table public.weigh_plays add constraint weigh_plays_name_ok check (public.weigh_name_ok(player_name)) not valid;
alter table public.weigh_names drop constraint if exists weigh_names_name_ok;
alter table public.weigh_names add constraint weigh_names_name_ok check (public.weigh_name_ok(name)) not valid;

-- 3) Anti-flood: at most 300 round rows (= 50 players) per network per day.
--    The network is stored only as a salted hash, and that column is not readable by the public.
create table if not exists public.weigh_secret (k text primary key, v text not null);
alter table public.weigh_secret enable row level security;             -- no policies: nobody outside can read it
revoke all on public.weigh_secret from anon, authenticated;
insert into public.weigh_secret (k, v) values ('ip_salt', md5(random()::text || clock_timestamp()::text) || md5(random()::text))
  on conflict (k) do nothing;

alter table public.weigh_plays add column if not exists net_hash text;
create index if not exists weigh_plays_day_net_idx on public.weigh_plays (day, net_hash);

create or replace function public.weigh_plays_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ip text; salt text; n int;
begin
  begin
    ip := trim(split_part(coalesce((current_setting('request.headers', true))::json ->> 'x-forwarded-for', ''), ',', 1));
  exception when others then ip := '';
  end;
  if coalesce(ip, '') = '' then new.net_hash := null; return new; end if;
  select v into salt from public.weigh_secret where k = 'ip_salt';
  new.net_hash := md5(ip || coalesce(salt, ''));
  select count(*) into n from public.weigh_plays where day = new.day and net_hash = new.net_hash;
  if n >= 300 then raise exception 'too many plays from this network today' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists weigh_plays_guard on public.weigh_plays;
create trigger weigh_plays_guard before insert on public.weigh_plays for each row execute function public.weigh_plays_guard();

-- the public can read everything except net_hash
revoke select on public.weigh_plays from anon, authenticated;
grant select (id, player, player_name, day, round_no, round_id, guess_g, points, game_version, created_at)
  on public.weigh_plays to anon, authenticated;

-- 4) Leaderboard only counts sane games (six different objects) and masks any bad name that slipped in earlier.
create or replace view public.weigh_daily with (security_invoker = on) as
  select p.day, p.player,
         case when public.weigh_name_ok(coalesce(max(n.name), max(p.player_name))) then coalesce(max(n.name), max(p.player_name)) else '' end as player_name,
         sum(p.points)::int as total,
         count(*)::int as rounds
  from public.weigh_plays p
  left join public.weigh_names n on n.player = p.player and n.day = p.day
  group by p.day, p.player
  having count(distinct p.round_id) = count(*);
grant select on public.weigh_daily to anon, authenticated;

-- follow-up: the trigger function must not be callable directly over the API
revoke execute on function public.weigh_plays_guard() from public, anon, authenticated;
