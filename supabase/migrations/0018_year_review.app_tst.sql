-- GENERATED FROM 0018_year_review.sql - DO NOT EDIT BY HAND.
-- Target schema: app_tst
-- Regenerate with ./generate.sh after changing the template.

-- ═══════════════════════════════════════════════════════════════════════════
-- DailyJamm v4.0.0 - "Your year in DailyJamm" on the leaderboards page.
-- Template; app_tst must be substituted. Regenerate with ./generate.sh
--
-- One call, signed in only, returns the player's own review:
--
--   lifetime   - every daily game ever recorded (ours + other sites)
--   rolling 12 months (the last 365 puzzle days, ending today):
--     totals      games played, days active, average per active day
--     games       most played, ours and other sites mixed, in order
--     streaks     longest and current run of days playing anything;
--                 days every one of our games was finished
--     months      12 month buckets, empty months included
--     weekdays    plays by weekday
--     highlights  per our game: plays, best result, the game's own
--                 "notable" count (perfect Chain Links, boxes shut...)
--     first       the first game in the window
--
-- WHAT COUNTS AS PLAYED. Our games: a `scores` row, which submit_score writes
-- once per player per game per day when the game is FINISHED (signed-out
-- plays reach it through dj_score_queue). Other sites: a `linked_marks` row,
-- the player's own "I played it" mark (set by following our link, clearable).
--
-- RETENTION CHANGE. linked_marks used to be pruned after 30 days, which made
-- a year of other-site games impossible. They are now kept 400 days (13
-- months and a bit, so the rolling year is always whole). The privacy policy
-- says so. scores were never pruned.
--
-- Nothing here ranks anyone and nothing is public: it reads only auth.uid()'s
-- rows. Granted to `authenticated` alone.
-- ═══════════════════════════════════════════════════════════════════════════

set search_path = app_tst;

-- ── keep other-site marks 400 days instead of 30 ─────────────────────────
create or replace function set_linked_mark(p_game text, p_day date, p_played boolean)
returns jsonb
language plpgsql
security definer
set search_path = app_tst, pg_temp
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
create or replace function get_year_review()
returns jsonb
language plpgsql
security definer
set search_path = app_tst, pg_temp
stable
as $$
declare
  v_user   uuid := auth.uid();
  v_end    date := dj_today();
  v_start  date := dj_today() - 364;
  v_ours   int  := (select count(*) from game_defs);
  v_out    jsonb;
begin
  if v_user is null then
    return jsonb_build_object('signed_in', false);
  end if;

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
      -- Exactly 12 buckets ending this month. (From v_start's month it was 13,
      -- with two Decembers.) Plays older than the oldest bucket still count
      -- everywhere else; they just have no bar.
      from generate_series(date_trunc('month', v_end::timestamp) - interval '11 months',
                           date_trunc('month', v_end::timestamp), interval '1 month') m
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
  )
  select jsonb_build_object(
    'signed_in', true,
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
      -- A run still counts as current if it reached yesterday: today is not over.
      'current', coalesce((select len from islands where last_day >= v_end - 1
                            order by last_day desc limit 1), 0),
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
    'first', (select jsonb_build_object('src', src, 'game', game, 'day', day) from first_play)
  ) into v_out;

  return v_out;
end;
$$;

revoke all on function get_year_review() from public, anon;
grant execute on function get_year_review() to authenticated;

do $$
begin
  if has_function_privilege('anon', 'app_tst.get_year_review()', 'execute') then
    raise exception '0018: get_year_review is executable by anon';
  end if;
end $$;
