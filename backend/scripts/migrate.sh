#!/bin/sh
# Run Alembic migrations inside the container.
# Usage:
#   docker exec safeage-backend sh scripts/migrate.sh          # upgrade to head
#   docker exec safeage-backend sh scripts/migrate.sh downgrade -1

set -e
CMD=${1:-upgrade}
ARG=${2:-head}

echo "[migrate] Running: alembic $CMD $ARG"
alembic $CMD $ARG
echo "[migrate] Done."
