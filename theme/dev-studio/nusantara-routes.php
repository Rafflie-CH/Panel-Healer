<?php

use App\Http\Controllers\Nusantara\DevStudioController;
use App\Http\Controllers\Nusantara\SubdomainController;
use App\Http\Controllers\Nusantara\ThemePrefsController;
use App\Http\Controllers\Nusantara\ThemeUpdateController;
use Illuminate\Support\Facades\Route;

/*
 | Nusantara routes — registered before the SPA catch-all.
 */
Route::get('/dev-studio', [DevStudioController::class, 'index'])->name('nusantara.dev-studio');

/* Subdomain manager — user bikin subdomain sendiri lewat Cloudflare */
Route::get('/subdomain', [SubdomainController::class, 'index'])->name('nusantara.subdomain');
Route::get('/nusantara/subdomain/list', [SubdomainController::class, 'list'])->name('nusantara.subdomain.list');
Route::post('/nusantara/subdomain', [SubdomainController::class, 'store'])->name('nusantara.subdomain.store');
Route::post('/nusantara/subdomain/settings', [SubdomainController::class, 'settingsSave'])->name('nusantara.subdomain.settings');
Route::delete('/nusantara/subdomain/{id}', [SubdomainController::class, 'destroy'])->name('nusantara.subdomain.destroy');

Route::get('/nusantara/prefs', [ThemePrefsController::class, 'show'])->name('nusantara.prefs.show');
Route::post('/nusantara/prefs', [ThemePrefsController::class, 'save'])->name('nusantara.prefs.save');

Route::get('/nusantara/theme/status', [ThemeUpdateController::class, 'status'])->name('nusantara.theme.status');
Route::post('/nusantara/theme/update', [ThemeUpdateController::class, 'update'])->name('nusantara.theme.update');
Route::post('/nusantara/theme/auto', [ThemeUpdateController::class, 'auto'])->name('nusantara.theme.auto');

Route::get('/nusantara/system/status', [ThemeUpdateController::class, 'systemStatus'])->name('nusantara.system.status');
Route::post('/nusantara/system/update', [ThemeUpdateController::class, 'systemUpdate'])->name('nusantara.system.update');
Route::post('/nusantara/system/auto', [ThemeUpdateController::class, 'systemAuto'])->name('nusantara.system.auto');
