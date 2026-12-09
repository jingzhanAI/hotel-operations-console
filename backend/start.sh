#!/bin/sh
# Container entry point: migrate, optionally seed, then serve.
set -e

alembic upgrade head

if [ "${SEED_DEMO_DATA:-false}" = "true" ]; then
  # Inserts fictional demo data only when the database is empty.
  python -m app.seed
fi

exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --proxy-headers --forwarded-allow-ips="*"
