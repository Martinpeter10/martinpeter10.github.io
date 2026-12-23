-- GENERATED FROM 0019_delete_account.sql - DO NOT EDIT BY HAND.
-- Target schema: app_dev
-- Regenerate with ./generate.sh after changing the template.

-- ═══════════════════════════════════════════════════════════════════════════
-- DailyJamm - players can delete their own account (Dec 2026 privacy patch).
-- Template; app_dev must be substituted. Regenerate with ./generate.sh
--
-- Until now deletion meant emailing us. delete_my_account() removes the
-- caller's auth.users row, and every table that holds player data references
-- auth.users(id) ON DELETE CASCADE (profiles, scores, game_stats, game_state,
-- progress, user_prefs, linked_marks, name_history; name_reports.reporter_id
-- is SET NULL, and reports ABOUT the player cascade through profiles). One
-- delete therefore removes everything, in every schema.
--
-- NONPROD NOTE: app_dev and app_tst share one auth.users (one project), so a
-- delete from either environment removes that tester from both. Expected.
--
-- The id comes from the verified JWT (auth.uid()), never from an argument, so
-- a player can only ever delete themselves. authenticated only.
-- ═══════════════════════════════════════════════════════════════════════════

set search_path = app_dev;

create or replace function delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;

do $$
begin
  if has_function_privilege('anon', 'app_dev.delete_my_account()', 'execute') then
    raise exception '0019: delete_my_account is executable by anon';
  end if;
end $$;
