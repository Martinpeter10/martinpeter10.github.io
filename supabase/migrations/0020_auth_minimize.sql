-- ═══════════════════════════════════════════════════════════════════════════
-- DailyJamm - store only what we need from Google sign-in (Dec 2026 privacy patch).
-- Not a template: auth is per PROJECT, so run once on nonprod and once on
-- prod (prod only after gate-2 approval).
--
-- Supabase Auth copies the Google ID token's claims into
-- auth.users.raw_user_meta_data and auth.identities.identity_data - including
-- the player's real name and profile-picture URL - and records the IP address
-- and browser (user agent) on every auth.sessions row. DailyJamm never reads
-- any of these: players choose a username, and the email is all we keep.
-- The privacy policy says so, so this enforces it.
--
-- BEFORE triggers strip them on every write (Supabase rewrites the metadata on
-- each sign-in and the session on each token refresh, so a one-off cleanup
-- would not stay clean). The email, Google's account id (sub) and the
-- verified flags are kept: sign-in needs them.
--
-- The trigger functions live in dj_private, which the API does not expose.
-- They only modify NEW, so they need no table privileges; the auth server's
-- role just needs to be able to call them.
-- ═══════════════════════════════════════════════════════════════════════════

create schema if not exists dj_private;
revoke all on schema dj_private from public, anon, authenticated;
grant usage on schema dj_private to supabase_auth_admin;

create or replace function dj_private.strip_google_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  drop_keys text[] := array['name', 'full_name', 'picture', 'avatar_url',
                            'given_name', 'family_name', 'nickname',
                            'preferred_username', 'locale'];
begin
  if tg_table_name = 'users' then
    new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb) - drop_keys;
  elsif tg_table_name = 'identities' then
    new.identity_data := coalesce(new.identity_data, '{}'::jsonb) - drop_keys;
  end if;
  return new;
end;
$$;

create or replace function dj_private.strip_session_device()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.ip := null;
  new.user_agent := null;
  return new;
end;
$$;

revoke all on function dj_private.strip_google_profile() from public, anon, authenticated;
revoke all on function dj_private.strip_session_device() from public, anon, authenticated;
grant execute on function dj_private.strip_google_profile() to supabase_auth_admin;
grant execute on function dj_private.strip_session_device() to supabase_auth_admin;

drop trigger if exists dj_strip_google_profile on auth.users;
create trigger dj_strip_google_profile
  before insert or update on auth.users
  for each row execute function dj_private.strip_google_profile();

drop trigger if exists dj_strip_google_profile on auth.identities;
create trigger dj_strip_google_profile
  before insert or update on auth.identities
  for each row execute function dj_private.strip_google_profile();

drop trigger if exists dj_strip_session_device on auth.sessions;
create trigger dj_strip_session_device
  before insert or update on auth.sessions
  for each row execute function dj_private.strip_session_device();

-- Clean what is already there (the triggers above do the stripping).
update auth.users      set raw_user_meta_data = raw_user_meta_data
 where raw_user_meta_data ?| array['name','full_name','picture','avatar_url'];
update auth.identities set identity_data = identity_data
 where identity_data ?| array['name','full_name','picture','avatar_url'];
update auth.sessions   set ip = null, user_agent = null
 where ip is not null or user_agent is not null;

do $$
begin
  if exists (select 1 from auth.users where raw_user_meta_data ?| array['name','full_name','picture','avatar_url'])
     or exists (select 1 from auth.identities where identity_data ?| array['name','full_name','picture','avatar_url'])
     or exists (select 1 from auth.sessions where ip is not null or user_agent is not null) then
    raise exception '0020: profile or device data is still stored';
  end if;
end $$;
