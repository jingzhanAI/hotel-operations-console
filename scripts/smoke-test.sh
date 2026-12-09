#!/usr/bin/env bash
# End-to-end smoke test against a running stack (docker compose up).
#
#   DEMO_PASSWORD=... bash scripts/smoke-test.sh
#
# Checks the public/protected boundary, sign-in, and role-based access through
# nginx, exactly as a browser would reach the app. Exits non-zero on failure.
set -uo pipefail

APP_URL="${APP_URL:-http://localhost:8080}"
API="$APP_URL/api"
: "${DEMO_PASSWORD:?Set DEMO_PASSWORD to the demo account password}"

jar_dir="$(mktemp -d)"
trap 'rm -rf "$jar_dir"' EXIT
failures=0

# expect <description> <expected HTTP status> <curl args...>
expect() {
  local name="$1" want="$2"
  shift 2
  local got
  got="$(curl --silent --output /dev/null --write-out '%{http_code}' --max-time 15 "$@")"
  if [[ "$got" == "$want" ]]; then
    echo "PASS  $name ($got)"
  else
    echo "FAIL  $name: expected $want, got $got"
    failures=$((failures + 1))
  fi
}

# sign_in <username>: stores the session cookie in a per-user cookie jar.
sign_in() {
  expect "$1 signs in" 200 --cookie-jar "$jar_dir/$1" \
    -X POST -H "Content-Type: application/json" \
    --data "{\"username\":\"$1\",\"password\":\"$DEMO_PASSWORD\"}" "$API/auth/login"
}

expect "web app is served" 200 "$APP_URL/"
expect "deep links fall back to the app" 200 "$APP_URL/some/deep/link"
expect "health is public" 200 "$API/health"
expect "data requires sign-in" 401 "$API/rooms"
expect "wrong password is rejected" 401 -X POST -H "Content-Type: application/json" \
  --data '{"username":"manager","password":"definitely-wrong"}' "$API/auth/login"

sign_in manager
expect "manager reads room summary" 200 --cookie "$jar_dir/manager" "$API/rooms/summary"
expect "manager reads guests" 200 --cookie "$jar_dir/manager" "$API/guests"

sign_in housekeeping
expect "housekeeping reads tasks" 200 --cookie "$jar_dir/housekeeping" "$API/housekeeping-tasks"
expect "housekeeping is denied guests" 403 --cookie "$jar_dir/housekeeping" "$API/guests"

if ((failures > 0)); then
  echo "$failures check(s) failed."
  exit 1
fi
echo "All checks passed."
