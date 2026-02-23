<?php

use App\Http\Controllers\GeneralController;
use App\Http\Controllers\NoteController;

Route::post('/notes', [NoteController::class, 'store']);

Route::get('/notes', [NoteController::class, 'index']);

Route::get('/notes/drop', [NoteController::class, 'destroyAll']);

Route::delete('/notes/{id}', [NoteController::class, 'destroy']);

Route::put('/notes/{id}', [NoteController::class, 'update']);

Route::post('/matrix', [GeneralController::class, 'matrix']);

Route::post('/serialization', [GeneralController::class, 'serialization']);

Route::get('/', [GeneralController::class, 'root']);

