#!/bin/sh
# Run the full SafeAge Assist test suite.
# Works both locally and inside Docker containers.
#
# Usage:
#   sh run_tests.sh              # run everything
#   sh run_tests.sh backend      # backend tests only
#   sh run_tests.sh agents       # agent tests only
#   sh run_tests.sh docker       # run inside running containers

set -e
TARGET=${1:-all}
PASS=0
FAIL=0

run_backend() {
  echo ""
  echo "══════════════════════════════════════════════"
  echo "  BACKEND TESTS"
  echo "══════════════════════════════════════════════"
  cd backend
  python -m pytest tests/ -v --tb=short 2>&1
  cd ..
}

run_agents() {
  echo ""
  echo "══════════════════════════════════════════════"
  echo "  AGENT TESTS"
  echo "══════════════════════════════════════════════"
  cd agents
  python -m pytest tests/ -v --tb=short 2>&1
  cd ..
}

run_docker_backend() {
  echo "Running backend tests inside container..."
  docker exec safeage-backend python -m pytest tests/ -v --tb=short
}

run_docker_agents() {
  echo "Running agent tests inside container..."
  docker exec safeage-agents python -m pytest tests/ -v --tb=short
}

case "$TARGET" in
  backend)    run_backend ;;
  agents)     run_agents ;;
  docker)     run_docker_backend && run_docker_agents ;;
  all)        run_backend && run_agents ;;
  *)
    echo "Unknown target: $TARGET"
    echo "Usage: sh run_tests.sh [backend|agents|docker|all]"
    exit 1
    ;;
esac

echo ""
echo "══════════════════════════════════════════════"
echo "  ALL TESTS COMPLETE"
echo "══════════════════════════════════════════════"
