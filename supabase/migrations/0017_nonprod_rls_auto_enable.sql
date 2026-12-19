-- ═══════════════════════════════════════════════════════════════════════════
-- DailyJamm - NONPROD PROJECT ONLY (uyvozabvhhaqhypnquzd). Not a template;
-- prod has no rls_auto_enable() and needs nothing.
--
-- public.rls_auto_enable() is Supabase's "auto-enable RLS on new tables"
-- feature: the function behind the `ensure_rls` event trigger. It was created
-- by the dashboard, not by this repo. KEEP IT - it is a safety net.
--
-- The problem was only its grants: it is SECURITY DEFINER in `public`, so
-- Supabase's default privileges made it EXECUTE-able by anon and
-- authenticated over /rest/v1/rpc (the 0010 trap again). An event-trigger
-- function cannot actually be run that way, but it should not be offered.
-- Event triggers do not check EXECUTE when they fire, so revoking leaves the
-- feature working - verified by creating a table in public afterwards and
-- confirming RLS came on.
-- ═══════════════════════════════════════════════════════════════════════════

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

do $$
begin
  if has_function_privilege('anon', 'public.rls_auto_enable()', 'execute')
     or has_function_privilege('authenticated', 'public.rls_auto_enable()', 'execute') then
    raise exception '0017: rls_auto_enable is still executable by a client role';
  end if;
end $$;
