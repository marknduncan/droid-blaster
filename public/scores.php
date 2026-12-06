<?php
/**
 * Shared Antares high-score board.
 * GET  → JSON array of { initials, score }
 * POST → { initials, score } then returns the updated board
 * Data lives in scores.json beside this script (created on first write).
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$file = __DIR__ . '/scores.json';
$slots = 10;

function load_scores(string $file): array
{
    if (!is_file($file)) {
        return [];
    }
    $raw = file_get_contents($file);
    $data = json_decode($raw !== false ? $raw : '[]', true);
    return is_array($data) ? $data : [];
}

function normalize_entry(mixed $row): ?array
{
    if (!is_array($row)) {
        return null;
    }
    $score = $row['score'] ?? null;
    $initials = $row['initials'] ?? null;
    if (!is_numeric($score) || !is_string($initials)) {
        return null;
    }
    $clean = strtoupper(preg_replace('/[^A-Za-z]/', '', $initials) ?? '');
    $clean = substr(str_pad($clean, 3, 'A'), 0, 3);
    $points = (int) floor((float) $score);
    if ($points <= 0) {
        return null;
    }
    return ['initials' => $clean, 'score' => $points];
}

function save_scores(string $file, array $board): void
{
    $json = json_encode(array_values($board), JSON_PRETTY_PRINT);
    $tmp = $file . '.tmp';
    file_put_contents($tmp, $json === false ? '[]' : $json, LOCK_EX);
    rename($tmp, $file);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $board = array_values(array_filter(array_map('normalize_entry', load_scores($file))));
    usort($board, fn ($a, $b) => $b['score'] <=> $a['score']);
    echo json_encode(array_slice($board, 0, $slots));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = json_decode(file_get_contents('php://input') ?: '[]', true);
    $entry = normalize_entry(is_array($body) ? $body : null);
    if ($entry === null) {
        http_response_code(422);
        echo json_encode(['error' => 'bad score']);
        exit;
    }
    $board = array_values(array_filter(array_map('normalize_entry', load_scores($file))));
    $board[] = $entry;
    usort($board, fn ($a, $b) => $b['score'] <=> $a['score']);
    $board = array_slice($board, 0, $slots);
    save_scores($file, $board);
    echo json_encode($board);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'method']);
