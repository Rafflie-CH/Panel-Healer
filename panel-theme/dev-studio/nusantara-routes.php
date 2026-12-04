<?php

use App\Http\Controllers\Nusantara\DevStudioController;
use Illuminate\Support\Facades\Route;

/*
 | Nusantara routes — registered before the SPA catch-all.
 */
Route::get('/dev-studio', [DevStudioController::class, 'index'])->name('nusantara.dev-studio');
