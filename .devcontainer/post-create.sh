#!/usr/bin/env bash
# One-time setup after the dev container is created. Starts nothing.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> Environment file"
bash .devcontainer/init-env.sh

echo "==> uv (same version as CI)"
python -m pip install --user --disable-pip-version-check --quiet "uv==0.13.10"
export PATH="$HOME/.local/bin:$PATH"

echo "==> Backend dependencies (uv.lock)"
(cd backend && uv sync --frozen)

echo "==> Frontend dependencies (package-lock.json)"
(cd frontend && npm ci --no-fund --no-audit)

cat <<'EOF'

Setup complete. Nothing is running yet. Next steps (see README "GitHub Codespaces"):
  Full stack:   docker compose up --build -d      then open the "Console (Docker Compose)" port (8080)
  Hot reload:   see README "Hot-reload development"
  Claude Code:  claude
EOF
