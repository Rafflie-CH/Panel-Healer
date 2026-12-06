<?php

namespace App\Console\Commands\Nusantara;

use App\Services\Nusantara\ThemeUpdater;
use Illuminate\Console\Command;
use Throwable;

class AutoUpdateThemeCommand extends Command
{
    protected $signature = 'nusantara:auto-update {--force : Update walau versi sama}';

    protected $description = 'Auto update tema Nusantara kalau saklar auto update lagi nyala.';

    public function handle(ThemeUpdater $updater): int
    {
        $state = $updater->state();
        if (empty($state['auto']) && !$this->option('force')) {
            $this->line('Auto update lagi mati, dilewatin.');

            return self::SUCCESS;
        }

        try {
            $result = $updater->update((bool) $this->option('force'));
            $this->info($result['message'] ?? 'Selesai.');

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->error('Gagal update tema: ' . $e->getMessage());

            return self::FAILURE;
        }
    }
}
