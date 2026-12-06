<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * Shared Antares leaderboard. Scores live under storage/ (not web-public).
 * Clients must claim a one-time session token before posting a score.
 */
class AntaresHighScoreController extends Controller
{
    private const SLOTS = 10;

    private const MAX_SCORE = 999_999;

    private const TOKEN_TTL_SECONDS = 6 * 60 * 60;

    public function index(): JsonResponse
    {
        return response()->json($this->board());
    }

    public function session(Request $request): JsonResponse
    {
        $token = Str::random(40);

        Cache::put($this->tokenCacheKey($token), [
            'ip' => $request->ip(),
            'created_at' => now()->timestamp,
        ], self::TOKEN_TTL_SECONDS);

        return response()->json([
            'token' => $token,
            'expires_in' => self::TOKEN_TTL_SECONDS,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'size:40'],
            'initials' => ['required', 'string', 'max:3', 'regex:/^[A-Za-z]+$/'],
            'score' => ['required', 'integer', 'min:1', 'max:'.self::MAX_SCORE],
        ]);

        $cacheKey = $this->tokenCacheKey($validated['token']);
        $session = Cache::pull($cacheKey);

        if (! is_array($session)) {
            return response()->json(['message' => 'Invalid or expired score session.'], 403);
        }

        $entry = [
            'initials' => $this->normalizeInitials($validated['initials']),
            'score' => (int) $validated['score'],
        ];

        $board = $this->board();
        $board[] = $entry;
        $board = $this->sortAndTrim($board);
        $this->writeBoard($board);

        return response()->json($board);
    }

    private function board(): array
    {
        $path = $this->dataPath();
        if (! is_file($path)) {
            return [];
        }

        $raw = file_get_contents($path);
        $decoded = json_decode($raw !== false ? $raw : '[]', true);
        if (! is_array($decoded)) {
            return [];
        }

        $board = [];
        foreach ($decoded as $row) {
            $entry = $this->normalizeEntry($row);
            if ($entry !== null) {
                $board[] = $entry;
            }
        }

        return $this->sortAndTrim($board);
    }

    private function writeBoard(array $board): void
    {
        $path = $this->dataPath();
        $dir = dirname($path);
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $json = json_encode(array_values($board), JSON_PRETTY_PRINT);
        $tmp = $path.'.tmp';
        file_put_contents($tmp, $json === false ? '[]' : $json, LOCK_EX);
        rename($tmp, $path);
    }

    private function dataPath(): string
    {
        return storage_path('app/antares-high-scores.json');
    }

    private function tokenCacheKey(string $token): string
    {
        return 'antares-high-score-token:'.$token;
    }

    private function normalizeEntry(mixed $row): ?array
    {
        if (! is_array($row)) {
            return null;
        }

        $score = $row['score'] ?? null;
        $initials = $row['initials'] ?? null;
        if (! is_numeric($score) || ! is_string($initials)) {
            return null;
        }

        $points = (int) floor((float) $score);
        if ($points < 1 || $points > self::MAX_SCORE) {
            return null;
        }

        return [
            'initials' => $this->normalizeInitials($initials),
            'score' => $points,
        ];
    }

    private function normalizeInitials(string $value): string
    {
        $clean = strtoupper(preg_replace('/[^A-Za-z]/', '', $value) ?? '');
        return substr(str_pad($clean, 3, 'A'), 0, 3);
    }

    private function sortAndTrim(array $board): array
    {
        usort($board, fn (array $a, array $b) => $b['score'] <=> $a['score']);

        return array_values(array_slice($board, 0, self::SLOTS));
    }
}
