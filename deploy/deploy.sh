#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

export IMAGE_TAG="${1:-latest}"

echo "==> Pulling ARM64 images (tag: ${IMAGE_TAG})..."
docker compose --profile tools pull migrate web

echo "==> Ensuring PostgreSQL is running and healthy..."
docker compose up -d --wait db

echo "==> Running Drizzle migrations and idempotent seed..."
docker compose --profile tools run --rm -T migrate

echo "==> Starting/updating web container..."
docker compose up -d --no-deps web

echo "==> Waiting for http://127.0.0.1:3000/api/health..."
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:3000/api/health 2>/dev/null | grep -q '"ok":true'; then
    echo "✓ la-recette-web is healthy"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "✗ la-recette-web failed healthcheck after 60s" >&2
    docker compose logs --tail=50 web >&2
    exit 1
  fi
  sleep 2
done

echo "==> Pruning old unused Docker images..."
docker image prune -f

echo "✓ Deployment complete!"
