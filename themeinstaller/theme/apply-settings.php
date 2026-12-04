<?php

$values = [
    // Branding
    'settings::app:name' => 'RafzHost Nusantara',
    'settings::app:logo' => '/themes/nusantara/logo.svg',
    'settings::app:icon' => '/themes/nusantara/icon.svg',
    'settings::designify:site_title' => 'RafzHost Nusantara',
    'settings::designify:site_description' => 'Panel Nusantara — dibuat di Indonesia oleh RafzHost.',
    'settings::designify:site_color' => '#E3B04B',
    'settings::designify:customCopyright' => '1',
    'settings::designify:copyright' => 'Tema Nusantara · Dibuat di Indonesia oleh [RafzHost](https://t.me/rafzbotz)',

    // Layout & type
    'settings::designify:layoutType' => 'accent',
    'settings::designify:radius' => '18px',
    'settings::designify:fontFamily' => 'Plus Jakarta Sans',
    'settings::designify:background' => 'none',
    'settings::designify:backgroundOverlay' => '0',

    // Palette — dark
    'settings::designify:colorPrimary' => '#E3B04B',
    'settings::designify:colorSuccess' => '#2FA36B',
    'settings::designify:colorDanger' => '#D8573F',
    'settings::designify:colorSecondary' => '#0B1B2E',
    'settings::designify:color50' => '#F4F8FB',
    'settings::designify:color100' => '#DCE8F2',
    'settings::designify:color200' => '#B9CEE0',
    'settings::designify:color300' => '#8FAAC2',
    'settings::designify:color400' => '#658199',
    'settings::designify:color500' => '#45647F',
    'settings::designify:color600' => '#2B4A66',
    'settings::designify:color700' => '#183A57',
    'settings::designify:color800' => '#10293F',
    'settings::designify:color900' => '#0A1B2C',
    'settings::designify:color950' => '#05101C',

    // Palette — light (ivory)
    'settings::designify:color50L' => '#10141A',
    'settings::designify:color100L' => '#1C232C',
    'settings::designify:color200L' => '#2C3540',
    'settings::designify:color300L' => '#4A5563',
    'settings::designify:color400L' => '#606C7B',
    'settings::designify:color500L' => '#788492',
    'settings::designify:color600L' => '#9AA4AF',
    'settings::designify:color700L' => '#C6CDD5',
    'settings::designify:color800L' => '#E2E6EB',
    'settings::designify:color900L' => '#F6F1E5',
    'settings::designify:color950L' => '#FCF8EF',

    // Extra sidebar button
    'settings::designify:sidebarButtons' => json_encode([
        ['label' => 'Bantuan Telegram', 'url' => 'https://t.me/rafzbotz', 'newTab' => true],
    ]),
];

$repo = app(\App\Contracts\Repository\SettingsRepositoryInterface::class);

foreach ($values as $key => $value) {
    try {
        $repo->set($key, $value);
        echo "set {$key}\n";
    } catch (\Throwable $e) {
        echo "FAIL {$key}: {$e->getMessage()}\n";
    }
}

try {
    \Cache::forget('settings');
} catch (\Throwable $e) {
}

echo "done\n";
