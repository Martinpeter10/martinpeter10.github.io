-- GENERATED FROM 0016_mixtape.sql - DO NOT EDIT BY HAND.
-- Target schema: app_tst
-- Regenerate with ./generate.sh after changing the template.

-- ═══════════════════════════════════════════════════════════════════════════
-- DailyJamm v4.0.0 "Mixtape" - favorites follow the account, and the home
-- page can show today's progress for every game in one round trip.
-- Template; app_tst must be substituted. Regenerate with ./generate.sh
--
-- THREE THINGS
--
-- 1. user_prefs.favorites - the player's ordered favorites list, stored as
--    the `dj_favorites` localStorage value verbatim (site ids + custom links).
--    Same model as progress.stats (0009): a CACHE of the browser's list,
--    seeded UP on first sign-in, server wins afterwards. It never ranks and
--    nothing public reads it.
--
-- 2. linked_marks - "I played Wordle today" for the games on other sites.
--    We cannot observe those games, so the mark is the player's own claim:
--    set when they click through, clearable by hand. Keyed by the player's
--    LOCAL date, not dj_today(), because those sites reset at local
--    midnight. The client supplies the day; it is bounded to within a day
--    of server UTC so a row cannot be planted far in the past or future.
--
-- 3. get_home_state - one call that returns, for today:
--      - each of OUR games: { complete, state } (absent = not played), read
--        straight from game_state, which the games already write via
--        DJStore.saveDaily(). Nothing new is recorded for our games, so the
--        home page cannot drift from what the games themselves know.
--      - each linked game marked played on the player's local day
--      - the favorites list
--
-- NO CLIENT-WRITABLE POLICY anywhere, as everywhere else. Reads are
-- select-own; every write is a security definer function that takes the
-- user from auth.uid(), never the body.
-- ═══════════════════════════════════════════════════════════════════════════

set search_path = app_tst;

create table if not exists user_prefs (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  favorites  jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists linked_marks (
  user_id    uuid not null references auth.users(id) on delete cascade,
  day        date not null,
  game       text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, day, game)
);

alter table user_prefs   enable row level security;
alter table linked_marks enable row level security;

drop policy if exists user_prefs_read_own on user_prefs;
create policy user_prefs_read_own on user_prefs
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists linked_marks_read_own on linked_marks;
create policy linked_marks_read_own on linked_marks
  for select to authenticated using (auth.uid() = user_id);

-- Revoke EVERYTHING first. In `public`, Supabase's default privileges grant
-- all table rights to anon and authenticated (the 0013 trap), and revoking
-- from PUBLIC does not remove them.
revoke all on user_prefs   from public, anon, authenticated;
revoke all on linked_marks from public, anon, authenticated;
grant select on user_prefs   to authenticated;
grant select on linked_marks to authenticated;
grant all on user_prefs   to service_role;
grant all on linked_marks to service_role;


-- ── helpers ──────────────────────────────────────────────────────────────
-- A local calendar date is somewhere between UTC-12 and UTC+14, so it is
-- always within one day of the UTC date.
create or replace function dj_local_day_ok(p_day date)
returns boolean
language sql
stable
set search_path = app_tst, pg_temp
as $$
  select p_day between (now() at time zone 'UTC')::date - 1
                   and (now() at time zone 'UTC')::date + 1
$$;


-- ── get_home_state ───────────────────────────────────────────────────────
create or replace function get_home_state(p_local_day date default null)
returns jsonb
language plpgsql
security definer
set search_path = app_tst, pg_temp
stable
as $$
declare
  v_user  uuid := auth.uid();
  v_day   date := dj_today();
  v_games jsonb;
  v_links jsonb;
  v_favs  jsonb;
begin
  if v_user is null then
    return jsonb_build_object('signed_in', false);
  end if;

  -- The state blob comes back too, not just the flag. Four games (Themedle,
  -- Liar's Dice, Net Zero, Shut the Box) save their fresh board the moment
  -- the page opens, so "a row exists" does not mean "started". The client
  -- applies one per-game "has the player acted" rule to this blob - the SAME
  -- rule it applies to the local copy signed out - so the two cannot
  -- disagree. Blobs are small (under 2KB each in practice; 32KB is the cap).
  select coalesce(jsonb_object_agg(game,
           jsonb_build_object('complete', complete, 'state', state)), '{}'::jsonb)
    into v_games
    from game_state
   where user_id = v_user and day = v_day;

  if p_local_day is not null and dj_local_day_ok(p_local_day) then
    select coalesce(jsonb_agg(game order by game), '[]'::jsonb)
      into v_links
      from linked_marks
     where user_id = v_user and day = p_local_day;
  else
    v_links := '[]'::jsonb;
  end if;

  select favorites into v_favs from user_prefs where user_id = v_user;

  return jsonb_build_object(
    'signed_in', true,
    'day',       v_day,               -- the puzzle day (America/Chicago)
    'games',     v_games,
    'linked',    v_links,
    'favorites', v_favs               -- null means "never saved"
  );
end;
$$;


-- ── save_favorites ───────────────────────────────────────────────────────
-- p_merge = true is the first-sign-in seed: it writes only when the account
-- has never saved a list, so a desktop's favorites become the account's and
-- a fresh phone cannot blank them. Same contract as save_game_stats.
--
-- Validation mirrors favorites.js load(): an array of at most 100 items,
-- each { type: 'site', id } or { type: 'custom', id, title, url, icon },
-- custom URLs http(s) only. The client sanitises too; this is the backstop.
create or replace function save_favorites(p_favorites jsonb, p_merge boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = app_tst, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_item jsonb;
begin
  if v_user is null then
    return jsonb_build_object('saved', false, 'reason', 'not_authenticated');
  end if;
  if p_favorites is null or jsonb_typeof(p_favorites) <> 'array' then
    return jsonb_build_object('saved', false, 'reason', 'bad_favorites');
  end if;
  if jsonb_array_length(p_favorites) > 100 or pg_column_size(p_favorites) > 16384 then
    return jsonb_build_object('saved', false, 'reason', 'favorites_too_large');
  end if;

  for v_item in select * from jsonb_array_elements(p_favorites) loop
    if jsonb_typeof(v_item) <> 'object'
       or coalesce(v_item->>'id', '') !~ '^[A-Za-z0-9_-]{1,40}$' then
      return jsonb_build_object('saved', false, 'reason', 'bad_item');
    end if;
    if v_item->>'type' = 'site' then
      null;
    elsif v_item->>'type' = 'custom' then
      if coalesce(v_item->>'url', '') !~* '^https?://' or length(v_item->>'url') > 500
         or length(coalesce(v_item->>'title', '')) not between 1 and 40
         or coalesce(v_item->>'icon', '') !~ '^[a-z]{0,20}$' then
        return jsonb_build_object('saved', false, 'reason', 'bad_item');
      end if;
    else
      return jsonb_build_object('saved', false, 'reason', 'bad_item');
    end if;
  end loop;

  if p_merge and exists (select 1 from user_prefs
                          where user_id = v_user and favorites is not null) then
    return jsonb_build_object('saved', false, 'reason', 'already_seeded');
  end if;

  insert into user_prefs (user_id, favorites, updated_at)
  values (v_user, p_favorites, now())
  on conflict (user_id) do update set
    favorites  = excluded.favorites,
    updated_at = now();

  return jsonb_build_object('saved', true);
end;
$$;


-- ── set_linked_mark ──────────────────────────────────────────────────────
-- Marks (p_played = true) or unmarks a game on another site for the
-- player's local day. Ids are the favorites catalog's, checked for shape
-- only - the linked list lives in the client and changes without a
-- migration. Rows older than 30 days are pruned on every write; the mark
-- only ever matters for today.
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

  delete from linked_marks where user_id = v_user and day < p_day - 30;

  return jsonb_build_object('saved', true);
end;
$$;


-- ── grants: authenticated only, verified rather than trusted ─────────────
revoke all on function dj_local_day_ok(date)                from public, anon;
revoke all on function get_home_state(date)                 from public, anon;
revoke all on function save_favorites(jsonb, boolean)       from public, anon;
revoke all on function set_linked_mark(text, date, boolean) from public, anon;
grant execute on function dj_local_day_ok(date)                to authenticated;
grant execute on function get_home_state(date)                 to authenticated;
grant execute on function save_favorites(jsonb, boolean)       to authenticated;
grant execute on function set_linked_mark(text, date, boolean) to authenticated;

do $$
begin
  if has_function_privilege('anon', 'app_tst.get_home_state(date)', 'execute')
     or has_function_privilege('anon', 'app_tst.save_favorites(jsonb, boolean)', 'execute')
     or has_function_privilege('anon', 'app_tst.set_linked_mark(text, date, boolean)', 'execute')
     or has_table_privilege('anon', 'app_tst.user_prefs', 'select')
     or has_table_privilege('authenticated', 'app_tst.user_prefs', 'insert')
     or has_table_privilege('authenticated', 'app_tst.linked_marks', 'insert') then
    raise exception '0016: grants are wider than intended';
  end if;
end $$;
