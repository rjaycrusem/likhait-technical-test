#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_URL="http://localhost:5173"
BACKEND_URL="http://localhost:3000/api"

usage() {
  cat <<'USAGE'
Usage:
  ./run-linux.sh                 Build and run the full app with Docker Compose
  ./run-linux.sh --detach        Build and run the app in the background
  ./run-linux.sh logs            Follow service logs
  ./run-linux.sh stop            Stop the app without deleting data
  ./run-linux.sh reset           Delete Docker volumes, then rebuild and run
  ./run-linux.sh migrate         Run Rails database migrations
  ./run-linux.sh test            Run backend RSpec tests
  ./run-linux.sh lint            Run backend RuboCop checks
  ./run-linux.sh build           Run the frontend production build
  ./run-linux.sh check           Run tests, lint, and the frontend build
  ./run-linux.sh help            Show this help

App URLs:
  Frontend:    http://localhost:5173
  Backend API: http://localhost:3000/api
USAGE
}

fail() {
  printf 'Error: %s\n' "$1" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "$1 is required but was not found."
}

compose() {
  if docker compose version >/dev/null 2>&1; then
    docker compose "$@"
  elif command -v docker-compose >/dev/null 2>&1; then
    docker-compose "$@"
  else
    fail "Docker Compose is required. Install Docker Desktop or the Docker Compose plugin."
  fi
}

start_stack() {
  printf 'Starting the Expense System with Docker Compose...\n'
  printf 'Frontend:    %s\n' "$FRONTEND_URL"
  printf 'Backend API: %s\n' "$BACKEND_URL"
  compose up --build "$@"
}

prepare_test_database() {
  compose exec -T -e MYSQL_PWD=rootpassword db mysql --user=root --execute \
    "CREATE DATABASE IF NOT EXISTS expense_system_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; GRANT ALL PRIVILEGES ON expense_system_test.* TO 'expense_user'@'%'; FLUSH PRIVILEGES;"
  compose exec -T -e RAILS_ENV=test backend bundle exec rails db:test:prepare
}

run_backend_tests() {
  prepare_test_database
  compose exec -T -e RAILS_ENV=test backend bundle exec rspec
}

cd "$ROOT_DIR"

command="${1:-start}"

case "$command" in
  help|--help|-h)
    usage
    exit 0
    ;;
  start|run|up|--detach|-d|detach|logs|stop|down|reset|migrate|test|lint|build|check)
    ;;
  *)
    usage >&2
    exit 1
    ;;
esac

require_command docker
docker info >/dev/null 2>&1 || fail "Docker is not running or this user cannot access the Docker daemon."

case "$command" in
  start|run|up)
    shift || true
    start_stack "$@"
    ;;
  --detach|-d|detach)
    start_stack --detach
    printf '\nThe app is running in the background.\n'
    ;;
  logs)
    compose logs --follow
    ;;
  stop|down)
    compose down
    ;;
  reset)
    shift || true
    printf 'This will delete the MySQL and dependency Docker volumes for this project.\n'
    if [[ "${1:-}" == "--yes" || "${1:-}" == "-y" ]]; then
      answer="yes"
    else
      read -r -p 'Continue? [y/N] ' answer
    fi
    case "$answer" in
      [yY]|[yY][eE][sS])
        compose down --volumes --remove-orphans
        start_stack
        ;;
      *)
        printf 'Reset cancelled.\n'
        ;;
    esac
    ;;
  migrate)
    compose exec backend bundle exec rails db:migrate
    ;;
  test)
    run_backend_tests
    ;;
  lint)
    compose exec -T backend bundle exec rubocop
    ;;
  build)
    compose exec -T frontend npm run build
    ;;
  check)
    run_backend_tests
    compose exec -T backend bundle exec rubocop
    compose exec -T frontend npm run build
    ;;
esac
