#!/usr/bin/env bash
# Copy the Antares Laravel high-score API into the Statamic site.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SITE="${ANTARES_SITE_ROOT:-$HOME/Herd/markduncan.me}"
SRC="$ROOT/hosting/markduncan.me"

if [[ ! -d "$SITE" ]]; then
  echo "Site not found at $SITE (set ANTARES_SITE_ROOT)." >&2
  exit 1
fi

mkdir -p "$SITE/app/Http/Controllers" "$SITE/routes" "$SITE/bootstrap"
cp "$SRC/app/Http/Controllers/AntaresHighScoreController.php" "$SITE/app/Http/Controllers/"
cp "$SRC/routes/api.php" "$SITE/routes/api.php"

# Ensure bootstrap/app.php registers the api routes file.
if grep -q "api: __DIR__.'/../routes/api.php'" "$SITE/bootstrap/app.php" 2>/dev/null; then
  echo "bootstrap/app.php already registers api routes."
else
  cp "$SRC/bootstrap/app.php" "$SITE/bootstrap/app.php"
  echo "Updated bootstrap/app.php to register routes/api.php."
fi

echo "Installed Antares high-score API into $SITE"
echo "Try: curl -s http://markduncan.me.test/api/antares/high-scores"
