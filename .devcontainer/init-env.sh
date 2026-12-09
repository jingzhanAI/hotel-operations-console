#!/usr/bin/env bash
# Create .env from .env.example with freshly generated secrets.
#
# - Never overwrites an existing .env.
# - Prefers values from the environment (e.g. GitHub Codespaces secrets
#   JWT_SECRET / DEMO_PASSWORD / POSTGRES_PASSWORD) over generated ones.
# - Never prints secret values; .env is git-ignored and readable only by you.
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ -f .env ]]; then
  echo "init-env: .env already exists; leaving it unchanged."
  exit 0
fi

# Hex output only: safe inside URLs (DATABASE_URL) and .env files.
random_hex() { openssl rand -hex "$1"; }

jwt_secret="${JWT_SECRET:-$(random_hex 32)}"
demo_password="${DEMO_PASSWORD:-$(random_hex 12)}"
postgres_password="${POSTGRES_PASSWORD:-$(random_hex 16)}"
# Codespaces serves forwarded ports over HTTPS, so the session cookie can be Secure.
cookie_secure=$([[ "${CODESPACES:-}" == "true" ]] && echo true || echo false)

if ((${#jwt_secret} < 32)); then
  echo "init-env: JWT_SECRET must be at least 32 characters." >&2
  exit 1
fi

umask 077 # the new file is created readable by the owner only
tmp="$(mktemp .env.XXXXXX)"
trap 'rm -f "$tmp"' EXIT

# Rewrite only the keys we own; copy every other line (comments included) as is.
while IFS= read -r line || [[ -n "$line" ]]; do
  case "$line" in
    JWT_SECRET=*) printf 'JWT_SECRET=%s\n' "$jwt_secret" ;;
    DEMO_PASSWORD=*) printf 'DEMO_PASSWORD=%s\n' "$demo_password" ;;
    POSTGRES_PASSWORD=*) printf 'POSTGRES_PASSWORD=%s\n' "$postgres_password" ;;
    COOKIE_SECURE=*) printf 'COOKIE_SECURE=%s\n' "$cookie_secure" ;;
    DATABASE_URL=*)
      printf 'DATABASE_URL=postgresql+psycopg://hotelops:%s@localhost:5432/hotelops\n' "$postgres_password"
      ;;
    *) printf '%s\n' "$line" ;;
  esac
done <.env.example >"$tmp"

mv "$tmp" .env
chmod 600 .env
trap - EXIT

echo "init-env: created .env with generated secrets (COOKIE_SECURE=$cookie_secure)."
echo "init-env: demo logins are manager / frontdesk / housekeeping."
echo "init-env: show the demo password with:  grep ^DEMO_PASSWORD= .env"
