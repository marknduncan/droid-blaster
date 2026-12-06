#!/usr/bin/env bash
# Copy the production Antares build into the Statamic site's public folder.
# Default target matches Laravel Herd: ~/Herd/markduncan.me/public/antares/
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SITE_PUBLIC="${ANTARES_SITE_PUBLIC:-$HOME/Herd/markduncan.me/public/antares}"

cd "$ROOT"
npm run build

mkdir -p "$SITE_PUBLIC"
rsync -a --delete "$ROOT/dist/" "$SITE_PUBLIC/"

echo "Published Antares → $SITE_PUBLIC"
echo "Open /antares/ on the site (Herd: http://markduncan.me.test/antares/)."
echo "If the ANTARES nav tab is missing, add a URL item in Main Navigation pointing to /antares/."
