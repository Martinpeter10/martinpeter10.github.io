#!/bin/sh
# Run a SQL file against a DailyJamm Supabase project through the Management
# API, using the personal access token stored in the macOS Keychain.
#
#   supabase/run-sql.sh nonprod supabase/migrations/0016_mixtape.app_dev.sql
#   supabase/run-sql.sh nonprod -q "select 1"
#   supabase/run-sql.sh prod --approved supabase/migrations/0016_mixtape.public.sql
#
# One-time setup (prompts for the token; nothing lands in shell history):
#   security add-generic-password -a "$USER" -s dailyjamm-supabase-token -w
#
# The token is ORG-WIDE: it can reach production. The guard below is the only
# thing standing between a nonprod command and prod, so prod requires an
# explicit --approved flag, used only after the user's release approval
# (gate 2 in CLAUDE.md). The token is read at run time and never printed.
set -eu

PROD_REF=desvghzavijzffjhqshe
NONPROD_REF=uyvozabvhhaqhypnquzd

usage() { echo "usage: $0 nonprod|prod [--approved] (FILE | -q SQL)" >&2; exit 2; }

[ $# -ge 2 ] || usage
ENV=$1; shift
case "$ENV" in
  nonprod) REF=$NONPROD_REF ;;
  prod)
    REF=$PROD_REF
    [ "${1:-}" = "--approved" ] || { echo "refusing prod without --approved (release gate 2)" >&2; exit 3; }
    shift ;;
  *) usage ;;
esac

if [ "${1:-}" = "-q" ]; then
  [ $# -eq 2 ] || usage
  SQL=$2
else
  [ $# -eq 1 ] && [ -f "$1" ] || usage
  # A schema-specific file must match the environment: public only on prod.
  case "$1" in
    *.public.sql) [ "$ENV" = prod ] || { echo "refusing a .public.sql file on nonprod" >&2; exit 3; } ;;
    *.app_dev.sql|*.app_tst.sql) [ "$ENV" = nonprod ] || { echo "refusing a nonprod file on prod" >&2; exit 3; } ;;
  esac
  SQL=$(cat "$1")
fi

TOKEN=$(security find-generic-password -a "$USER" -s dailyjamm-supabase-token -w 2>/dev/null) \
  || { echo "no token in Keychain (service dailyjamm-supabase-token) - see setup above" >&2; exit 4; }

BODY=$(printf '%s' "$SQL" | python3 -I -c 'import json,sys; print(json.dumps({"query": sys.stdin.read()}))')

# Header via stdin so the token never appears in the process list.
printf 'Authorization: Bearer %s\n' "$TOKEN" | curl -sS --fail-with-body \
  -X POST "https://api.supabase.com/v1/projects/$REF/database/query" \
  -H @- -H 'Content-Type: application/json' --data-binary "$BODY"
echo
