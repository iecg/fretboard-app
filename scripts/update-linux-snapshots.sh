#!/bin/bash
set -euo pipefail

# Detect Docker socket (prioritize Colima, then default)
if [ -z "${DOCKER_HOST:-}" ]; then
  if [ -S "$HOME/.colima/default/docker.sock" ]; then
    export DOCKER_HOST="unix://$HOME/.colima/default/docker.sock"
    echo "Using Colima Docker socket"
  elif [ -S "/var/run/docker.sock" ]; then
    export DOCKER_HOST="unix:///var/run/docker.sock"
    echo "Using default Docker socket"
  fi
fi

# Check if Docker is reachable
if ! docker info >/dev/null 2>&1; then
  echo "Error: Docker daemon not found. Please start Docker Desktop or Colima."
  exit 1
fi

# Extract the installed Playwright version (lockfile-resolved, not the range)
PW_VERSION="$(node -p "require('@playwright/test/package.json').version")"

if [ -z "$PW_VERSION" ] || [ "$PW_VERSION" = "undefined" ]; then
  echo "Error: Could not determine installed @playwright/test version."
  exit 1
fi

PNPM_VERSION="$(node -p "require('./package.json').packageManager.replace(/^pnpm@/, '')")"

if [ -z "$PNPM_VERSION" ] || [ "$PNPM_VERSION" = "undefined" ]; then
  echo "Error: Could not determine pnpm version from package.json packageManager field."
  exit 1
fi

echo "Updating Linux visual baselines using Playwright v$PW_VERSION..."

# Run the update command inside the container
# We use an anonymous volume for node_modules to avoid corrupting the host's node_modules
# We call playwright directly to ensure arguments are handled correctly (args before --update-snapshots)
# --ipc=host: required for Chromium in Docker. The default /dev/shm size
# (64 MB) is too small for fullPage screencast stitching of large pages
# (e.g. the expanded Progression inspector + fretboard), and the renderer
# crashes mid-capture with "screencast.showOverlays: Target page, context or
# browser has been closed". See https://playwright.dev/docs/docker.
docker run --rm \
  --ipc=host \
  --user root \
  -e PNPM_VERSION="$PNPM_VERSION" \
  -v "$(pwd):/work" \
  -v /work/node_modules \
  -w /work \
  "mcr.microsoft.com/playwright:v$PW_VERSION-jammy" \
  bash -lc 'npm install -g "pnpm@$PNPM_VERSION" && pnpm install --frozen-lockfile && pnpm run build && pnpm exec playwright test --config=playwright.config.visual.ts "$@" --update-snapshots' -- "$@"

echo "Linux snapshots updated successfully."
