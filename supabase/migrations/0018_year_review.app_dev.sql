-- GENERATED FROM 0018_year_review.sql - DO NOT EDIT BY HAND.
-- Target schema: app_dev
-- Regenerate with ./generate.sh after changing the template.

-- ═══════════════════════════════════════════════════════════════════════════
-- DailyJamm v4.0.0 - "Your <year> in DailyJamm" (a Wrapped) on the leaderboards page.
-- Template; app_dev must be substituted. Regenerate with ./generate.sh
--
-- One call, signed in only, returns the player's own review of ONE CALENDAR
-- YEAR (Jan 1 - Dec 31, ending today if the year is not over):
--
--   lifetime   - every daily game ever recorded (ours + other sites)
--   the year:
--     totals      games played, days active, average per active day
--     games       most played, ours and other sites mixed, in order
--     streaks     longest run of days playing anything; the current run
--                 (current year only); days every one of our games was finished
--     months      Jan..Dec buckets of that year, empty months included
--     weekdays    plays by weekday
--     highlights  per our game: plays, best result, the game's own
--                 "notable" count (perfect Chain Links, boxes shut...)
--     first       the first game of the year
--
-- WHICH YEAR. get_year_review(p_year). Omitted, it is the year a Wrapped
-- opened today would show: in January the year just ended, otherwise this
-- year. The client decides WHEN to show it (Dec 1 - Jan 15, first in 2027,
-- see yearreview.js); the server only bounds p_year to 2026..this year.
--
-- WHAT COUNTS AS PLAYED. Our games: a `scores` row, which submit_score writes
-- once per player per game per day when the game is FINISHED (signed-out
-- plays reach it through dj_score_queue). Other sites: a `linked_marks` row,
-- the player's own "I played it" mark (set by following our link, clearable).
--
-- RETENTION CHANGE. linked_marks used to be pruned after 30 days, which made
-- a year of other-site games impossible. They are now kept 400 days (13
-- months and a bit, so a whole calendar year is always there in January).
-- The privacy policy says so. scores were never pruned.
--
-- Nothing here ranks anyone and nothing is public: it reads only auth.uid()'s
-- rows. Granted to `authenticated` alone.
-- ═══════════════════════════════════════════════════════════════════════════

set search_path = app_dev;

-- ── keep other-site marks 400 days instead of 30 ─────────────────────────
create or replace function set_linked_mark(p_game text, p_day date, p_played boolean)
returns jsonb
language plpgsql
security definer
set search_path = app_dev, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    return jsonb_build_object('saved', false, 'reason', 'not_authenticated');
  end if;
  if coalesce(p_game, '') !~ '^[A-Za-z0-9_-]{1,40}$' then
    return jsonb_build_object('saved', false, 'reason', 'bad_game');
  end if;
  if not dj_local_day_ok(p_day) then
    return jsonb_build_object('saved', false, 'reason', 'bad_day');
  end if;

  if coalesce(p_played, false) then
    insert into linked_marks (user_id, day, game, updated_at)
    values (v_user, p_day, p_game, now())
    on conflict (user_id, day, game) do update set updated_at = now();
  else
    delete from linked_marks where user_id = v_user and day = p_day and game = p_game;
  end if;

  -- 400 days: the year review needs a whole rolling year of these.
  delete from linked_marks where user_id = v_user and day < p_day - 400;

  return jsonb_build_object('saved', true);
end;
$$;


-- ── the review ───────────────────────────────────────────────────────────
-- The zero-argument version from the first draft of this migration (dev only)
-- must go: two candidates for a call with no arguments is PGRST203.
drop function if exists get_year_review();

create or replace function get_year_review(p_year int default null)
returns jsonb
language plpgsql
security definer
set search_path = app_dev, pg_temp
stable
as $$
declare
  v_user   uuid := auth.uid();
  v_today  date := dj_today();
  v_year   int;
  v_start  date;
  v_end    date;
  v_ours   int  := (select count(*) from game_defs);
  v_out    jsonb;
begin
  if v_user is null then
    return jsonb_build_object('signed_in', false);
  end if;

  v_year := coalesce(p_year,
    case when extract(month from v_today) = 1 then extract(year from v_today)::int - 1
         else extract(year from v_today)::int end);
  if v_year < 2026 or v_year > extract(year from v_today)::int then
    return jsonb_build_object('signed_in', true, 'error', 'bad_year');
  end if;
  v_start := make_date(v_year, 1, 1);
  v_end   := least(make_date(v_year, 12, 31), v_today);

  with plays as (
    select 'ours'::text as src, s.game, s.day, s.score, s.created_at
      from scores s where s.user_id = v_user
    union all
    select 'linked', m.game, m.day, null::int, m.updated_at
      from linked_marks m where m.user_id = v_user
  ),
  win as (
    select * from plays where day between v_start and v_end
  ),
  days as (
    select distinct day from win
  ),
  -- gaps-and-islands: consecutive days share (day - row_number)
  runs as (
    select day - (row_number() over (order by day))::int as grp, day from days
  ),
  islands as (
    select min(day) as first_day, max(day) as last_day, count(*) as len
      from runs group by grp
  ),
  months as (
    select to_char(m, 'YYYY-MM') as month,
           (select count(*) from win w where date_trunc('month', w.day) = m) as plays
      from generate_series(make_date(v_year, 1, 1)::timestamp,
                           make_date(v_year, 12, 1)::timestamp, interval '1 month') m
  ),
  weekdays as (
    select d as dow, (select count(*) from win w where extract(isodow from w.day) = d) as plays
      from generate_series(1, 7) d
  ),
  by_game as (
    select src, game, count(*) as plays, max(day) as last_day
      from win group by src, game
  ),
  highlights as (
    select g.game, g.label, g.score_label, g.notable_label, g.sort_mult,
           count(w.*) as plays,
           case when g.sort_mult = -1 then min(w.score) else max(w.score) end as best,
           count(*) filter (where case g.notable_op
               when 'eq'  then w.score =  g.notable_value
               when 'gte' then w.score >= g.notable_value
               when 'lte' then w.score <= g.notable_value
               when 'gt'  then w.score >  g.notable_value
               when 'lt'  then w.score <  g.notable_value
               else false end) as notable
      from game_defs g
      join win w on w.src = 'ours' and w.game = g.game
     group by g.game, g.label, g.score_label, g.notable_label, g.sort_mult, g.sort_order
  ),
  full_mix as (
    select day from win where src = 'ours'
     group by day having count(distinct game) >= v_ours
  ),
  first_play as (
    select src, game, day from win order by day, created_at limit 1
  ),
  -- Chip games (game_defs.global_kind = 'chips'): each day's session net and
  -- the running total for the year, for the chip chart. A score row IS the
  -- day's net; the stack itself is not recorded per day (it also moves with
  -- the daily bonus), so this is chips won or lost this year, from 0 on Jan 1.
  chip_days as (
    select w.game, g.label, g.sort_order, w.day, w.score as net,
           sum(w.score) over (partition by w.game order by w.day) as total
      from win w join game_defs g on g.game = w.game
     where w.src = 'ours' and g.global_kind = 'chips'
  ),
  chip_games as (
    select game, label, sort_order,
           jsonb_agg(jsonb_build_object('day', day, 'net', net, 'total', total) order by day) as points
      from chip_days group by game, label, sort_order
  )
  select jsonb_build_object(
    'signed_in', true,
    'year', v_year,
    'current', v_end = v_today,
    'from', v_start,
    'to', v_end,
    'lifetime', jsonb_build_object(
      'plays', (select count(*) from plays),
      'ours',  (select count(*) from plays where src = 'ours'),
      'days',  (select count(distinct day) from plays),
      'since', (select min(day) from plays)),
    'totals', jsonb_build_object(
      'plays', (select count(*) from win),
      'ours',  (select count(*) from win where src = 'ours'),
      'linked',(select count(*) from win where src = 'linked'),
      'days',  (select count(*) from days),
      'per_day', (select case when count(*) = 0 then 0
                    else round((select count(*) from win)::numeric / count(*), 1) end from days)),
    'streaks', jsonb_build_object(
      'longest', coalesce((select max(len) from islands), 0),
      -- Only a year still in progress has a current run. A run that reached
      -- yesterday still counts: today is not over.
      'current', case when v_end = v_today then
                   coalesce((select len from islands where last_day >= v_today - 1
                              order by last_day desc limit 1), 0) end,
      'full_mix_days', (select count(*) from full_mix)),
    'games', coalesce((select jsonb_agg(jsonb_build_object(
                'src', src, 'game', game, 'plays', plays, 'last', last_day)
              order by plays desc, last_day desc, game) from by_game), '[]'::jsonb),
    'months', (select jsonb_agg(jsonb_build_object('month', month, 'plays', plays) order by month) from months),
    'weekdays', (select jsonb_agg(jsonb_build_object('dow', dow, 'plays', plays) order by dow) from weekdays),
    'highlights', coalesce((select jsonb_agg(jsonb_build_object(
                'game', game, 'label', label, 'score_label', score_label,
                'notable_label', notable_label, 'sort_mult', sort_mult,
                'plays', plays, 'best', best, 'notable', notable)
              order by plays desc, game) from highlights), '[]'::jsonb),
    'first', (select jsonb_build_object('src', src, 'game', game, 'day', day) from first_play),
    'chips', coalesce((select jsonb_agg(jsonb_build_object('game', game, 'label', label, 'points', points)
              order by sort_order, game) from chip_games), '[]'::jsonb),
    -- Playlist size against the average player who has one. A playlist is
    -- current state, not a year's. The average is only returned once at
    -- least 5 OTHER players have a playlist - below that it would come close
    -- to revealing one person's count. Aggregate only; no list is exposed.
    'playlist', (
      with sizes as (
        select user_id, jsonb_array_length(favorites) as n
          from user_prefs
         where jsonb_typeof(favorites) = 'array' and jsonb_array_length(favorites) > 0
      )
      select jsonb_build_object(
        'mine', coalesce((select n from sizes where user_id = v_user), 0),
        'players', (select count(*) from sizes),
        'avg', case when (select count(*) from sizes where user_id <> v_user) >= 5
                    then (select round(avg(n)::numeric, 1) from sizes) end))
  ) into v_out;

  return v_out;
end;
$$;

revoke all on function get_year_review(int) from public, anon;
grant execute on function get_year_review(int) to authenticated;

do $$
begin
  if has_function_privilege('anon', 'app_dev.get_year_review(int)', 'execute') then
    raise exception '0018: get_year_review is executable by anon';
  end if;
end $$;
