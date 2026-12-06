<?php

use App\Http\Controllers\AntaresHighScoreController;
use Illuminate\Support\Facades\Route;

/*
| Antares high scores — called from the static game at /antares/
| Prefixed with /api by Laravel (see bootstrap/app.php).
*/

Route::prefix('antares')->group(function () {
    Route::get('high-scores', [AntaresHighScoreController::class, 'index'])
        ->middleware('throttle:60,1');

    Route::post('high-scores/session', [AntaresHighScoreController::class, 'session'])
        ->middleware('throttle:30,1');

    Route::post('high-scores', [AntaresHighScoreController::class, 'store'])
        ->middleware('throttle:20,1');
});
