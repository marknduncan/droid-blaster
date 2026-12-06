# Antares high-score API (markduncan.me)

Drop these files into the Statamic/Laravel site so `/antares/` can use a real Laravel API instead of a public JSON file.

## Install

From this folder (or copy by hand into `~/Herd/markduncan.me`):

```bash
cp app/Http/Controllers/AntaresHighScoreController.php ~/Herd/markduncan.me/app/Http/Controllers/
cp routes/api.php ~/Herd/markduncan.me/routes/
# Merge bootstrap: ensure withRouting includes api: __DIR__.'/../routes/api.php'
cp bootstrap/app.php ~/Herd/markduncan.me/bootstrap/app.php
```

Or from the game repo:

```bash
npm run install:site-api
```

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/antares/high-scores` | Public board |
| POST | `/api/antares/high-scores/session` | One-time play token |
| POST | `/api/antares/high-scores` | Submit `{ token, initials, score }` |

Scores are stored at `storage/app/antares-high-scores.json` (not under `public/`). Tokens are single-use, cached, rate-limited. A raw POST without a valid token is rejected.

## Check

```bash
curl -s http://markduncan.me.test/api/antares/high-scores
curl -s -X POST http://markduncan.me.test/api/antares/high-scores/session \
  -H 'Accept: application/json'
```
