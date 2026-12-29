#!/bin/bash
set -euo pipefail

# Keep CI visual rendering aligned with the Docker image used for Linux
# baseline generation. This avoids host runner font/package drift.
if [ -z "${DOCKER_HOST:-}" ]; then
  if [ -S "$HOME/.colima/default/docker.sock" ]; then
    export DOCKER_HOST="unix://$HOME/.colima/default/docker.sock"
    echo "Using Colima Docker socket"
  elif [ -S "/var/run/docker.sock" ]; then
    export DOCKER_HOST="unix:///var/run/docker.sock"
    echo "Using default Docker socket"
  fi
fi

if ! docker info >/dev/null 2>&1; then
  echo "Error: Docker daemon not found. Please start Docker Desktop or Colima."
  exit 1
fi

PW_VERSION="$(node -p "require('@playwright/test/package.json').version")"

if [ -z "$PW_VERSION" ] || [ "$PW_VERSION" = "undefined" ]; then
  echo "Error: Could not determine installed @playwright/test version"
  exit 1
fi

PNPM_VERSION="$(node -p "require('./package.json').packageManager.replace(/^pnpm@/, '')")"

if [ -z "$PNPM_VERSION" ] || [ "$PNPM_VERSION" = "undefined" ]; then
  echo "Error: Could not determine pnpm version from package.json packageManager field"
  exit 1
fi

echo "Running Linux visual regression tests using Playwright v$PW_VERSION..."

# --ipc=host: required for Chromium in Docker (Playwright docs). Without it,
# Chromium exhausts the default 64 MB /dev/shm during fullPage screencast of
# large pages and crashes with "Target page, context or browser has been closed".
docker run --rm \
  --ipc=host \
  --user root \
  -e PNPM_VERSION="$PNPM_VERSION" \
  -v "$(pwd):/work" \
  -v /work/node_modules \
  -w /work \
  "mcr.microsoft.com/playwright:v$PW_VERSION-jammy" \
  bash -lc 'npm install -g "pnpm@$PNPM_VERSION" && pnpm install --frozen-lockfile && pnpm exec playwright test --config=playwright.config.visual.ts "$@"' -- "$@"

echo "Linux visual regression tests completed successfully."