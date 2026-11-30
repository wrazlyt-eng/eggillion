-- Eggillion database setup. In Supabase: SQL Editor → New query → paste all of this → Run.

create table if not exists public.answers (
  id          bigint generated always as identity primary key,
  player      text not null check (char_length(player) between 1 and 64),
  player_name text not null default '' check (char_length(player_name) <= 20),
  day         date not null,
  prompt      text not null check (char_length(prompt) between 1 and 60),
  answer_key  text not null check (char_length(answer_key) between 1 and 60),
  raw         text not null default '' check (char_length(raw) <= 60),
  bank_tier   smallint not null default 4 check (bank_tier between 0 and 5),
  daily       boolean not null default true,
  created_at  timestamptz not null default now()
);

-- one daily answer per player per prompt per day (stops double-submitting)
create unique index if not exists answers_one_daily
  on public.answers (player, day, prompt) where daily;

create index if not exists answers_day_idx on public.answers (day) where daily;
create index if not exists answers_prompt_idx on public.answers (prompt, answer_key);

-- how many different players gave each answer, and answered each prompt
create or replace view public.prompt_counts with (security_invoker = on) as
  select prompt, answer_key, count(distinct player)::int as players
  from public.answers group by prompt, answer_key;

create or replace view public.prompt_totals with (security_invoker = on) as
  select prompt, count(distinct player)::int as players
  from public.answers group by prompt;

-- security: anyone can read and add answers; nobody can edit or delete them from the site
alter table public.answers enable row level security;

drop policy if exists "anyone can read answers" on public.answers;
create policy "anyone can read answers" on public.answers
  for select to anon, authenticated using (true);

drop policy if exists "anyone can add answers" on public.answers;
create policy "anyone can add answers" on public.answers
  for insert to anon, authenticated
  with check (day between current_date - 1 and current_date + 1);

grant select, insert on public.answers to anon, authenticated;
grant select on public.prompt_counts, public.prompt_totals to anon, authenticated;
