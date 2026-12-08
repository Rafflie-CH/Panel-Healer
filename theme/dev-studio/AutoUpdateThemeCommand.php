<?php

namespace App\Console\Commands\Nusantara;

use App\Services\Nusantara\SystemUpdater;
use App\Services\Nusantara\ThemeUpdater;
use Illuminate\Console\Command;
use Throwable;

class AutoUpdateThemeCommand extends Command
{
    protected $signature = 'nusantara:auto-update
        {--force : Update tema walau versi sama}
        {--all : Update tema + semua node + panel sekaligus}
        {--theme : Cuma tema}
        {--panel : Cuma panel (semua software)}
        {--agents : Cuma semua node/agent}';

    protected $description = 'Auto update tema Nusantara, panel Reviactyl, dan semua node sesuai saklar di admin.';

    public function handle(ThemeUpdater $theme, SystemUpdater $system): int
    {
        $explicit = $this->option('all') || $this->option('theme') || $this->option('panel') || $this->option('agents');
        $force = (bool) $this->option('force');

        $themeState = $theme->state();
        $systemState = $system->state();

        $wantTheme = $this->option('all') || $this->option('theme') || (!$explicit && (!empty($themeState['auto']) || $force));
        $wantAgents = $this->option('all') || $this->option('agents') || (!$explicit && !empty($systemState['auto_agents']));
        $wantPanel = $this->option('all') || $this->option('panel') || (!$explicit && !empty($systemState['auto_panel']));

        if (!$wantTheme && !$wantAgents && !$wantPanel) {
            $this->line('Auto update lagi mati, dilewatin.');

            return self::SUCCESS;
        }

        $failed = 0;

        if ($wantTheme) {
            try {
                $result = $theme->update($force);
                $this->info('[tema] ' . ($result['message'] ?? 'Selesai.'));
            } catch (Throwable $e) {
                $this->error('[tema] Gagal update tema: ' . $e->getMessage());
                $failed++;
            }
        }

        // Node dulu, panel terakhir: update panel bikin maintenance + restart queue.
        if ($wantAgents) {
            $result = $system->updateAgents();
            $this->info('[node] ' . $result['message']);
        }

        if ($wantPanel) {
            $result = $system->updatePanel();
            if ($result['queued']) {
                $this->info('[panel] ' . $result['message']);
            } else {
                $this->line('[panel] ' . $result['message']);
            }
        }

        return $failed > 0 ? self::FAILURE : self::SUCCESS;
    }
}
