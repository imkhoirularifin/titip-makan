#!/bin/sh
set -eu

echo "Running database migrations..."
node ./scripts/migrate.mjs

echo "Starting Next.js server on ${HOSTNAME:-0.0.0.0}:${PORT:-3000}..."
exec node server.js
