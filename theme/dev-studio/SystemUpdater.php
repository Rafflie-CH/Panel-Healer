<?php

namespace App\Services\Nusantara;

use App\Jobs\Updates\UpdateAgentJob;
use App\Jobs\Updates\UpdatePanelJob;
use App\Models\Node;
use App\Repositories\Agent\DaemonConfigurationRepository;
use App\Services\Helpers\SoftwareVersionService;
use App\Services\Updates\InstallationTypeService;
use App\Services\Updates\SoftwareUpdateStatusService;
use Illuminate\Support\Facades\File;
use Throwable;

/**
 * Auto update "semua software" (panel Reviactyl) + semua node/agent (Wings).
 *
 * Semua update nurunin job bawaan Reviactyl (UpdatePanelJob / UpdateAgentJob),
 * jadi alurnya sama kayak tombol di halaman Software Update — kita cuma nambah
 * saklar otomatis + tombol dari kartu Nusantara.
 */
class SystemUpdater
{
    public const CHANNEL = 'stable';

    private const BUSY_STATES = ['queued', 'downloading', 'validating', 'backing_up', 'installing', 'migrating', 'restarting'];

    public function state(): array
    {
        $file = $this->stateFile();
        if (!File::exists($file)) {
            return ['auto_panel' => false, 'auto_agents' => false];
        }

        $data = json_decode((string) File::get($file), true);

        return is_array($data) ? $data + ['auto_panel' => false, 'auto_agents' => false] : ['auto_panel' => false, 'auto_agents' => false];
    }

    public function setAuto(string $target, bool $enabled): void
    {
        $key = $target === 'agents' ? 'auto_agents' : 'auto_panel';
        $state = $this->state();
        $state[$key] = $enabled;

        $file = $this->stateFile();
        File::ensureDirectoryExists(dirname($file));
        File::put($file, json_encode($state, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        @chmod($file, 0664);
    }

    private function stateFile(): string
    {
        return storage_path('app/nusantara/system-update.json');
    }

    public function status(): array
    {
        return [
            'panel' => $this->panel(),
            'agents' => $this->agents(),
            'message' => '',
        ];
    }

    public function panel(): array
    {
        $state = $this->state();
        $current = (string) config('app.version');
        $latest = null;
        $supported = true;

        try {
            $versions = app(SoftwareVersionService::class);
            $raw = $versions->getPanel(self::CHANNEL);
            $latest = $raw === 'error' || $raw === '' ? null : $raw;
            $supported = app(InstallationTypeService::class)->panelSupportsAutomaticUpdates();
        } catch (Throwable) {
            $latest = null;
        }

        $statuses = app(SoftwareUpdateStatusService::class);
        $status = $statuses->get($statuses->panelKey());

        $outdated = $latest !== null && version_compare($latest, $current, '>');

        return [
            'current' => $current,
            'latest' => $latest,
            'outdated' => $outdated,
            'supported' => $supported,
            'busy' => $this->busy($status),
            'state' => $status['state'] ?? null,
            'note' => $status['message'] ?? null,
            'auto' => (bool) ($state['auto_panel'] ?? false),
        ];
    }

    /**
     * Daftar node/agent + status updatenya. Node yang ga bisa dihubungi
     * ditandain reachable=false, ga bikin error.
     */
    public function agents(): array
    {
        $state = $this->state();
        $latest = null;
        $list = [];
        $outdated = 0;
        $unreachable = 0;
        $busy = 0;

        try {
            $versions = app(SoftwareVersionService::class);
            $raw = $versions->getDaemon(self::CHANNEL);
            $latest = $raw === 'error' || $raw === '' ? null : $raw;
        } catch (Throwable) {
            $latest = null;
        }

        $repository = app(DaemonConfigurationRepository::class);
        $statuses = app(SoftwareUpdateStatusService::class);

        foreach (Node::query()->orderBy('name')->get() as $node) {
            try {
                $information = $repository->setNode($node)->getSystemInformation();
                $current = (string) ($information['version'] ?? 'unknown');
                $type = InstallationTypeService::normalize($information['installation_type'] ?? null);
                $status = $statuses->get($statuses->agentKey($node->id));
                $isOutdated = $latest !== null
                    && $current !== 'unknown'
                    && !$this->isLatestDaemon($current, $latest);
                $isBusy = $this->busy($status);

                $reachable = true;
            } catch (Throwable) {
                $current = 'unknown';
                $type = InstallationTypeService::UNKNOWN;
                $status = $statuses->get($statuses->agentKey($node->id));
                $isOutdated = false;
                $isBusy = $this->busy($status);
                $reachable = false;
                $unreachable++;
            }

            if ($isOutdated) {
                $outdated++;
            }
            if ($isBusy) {
                $busy++;
            }

            $list[] = [
                'id' => $node->id,
                'name' => $node->name,
                'current' => $current,
                'latest' => $latest,
                'outdated' => $isOutdated,
                'reachable' => $reachable,
                'native' => $type === InstallationTypeService::NATIVE,
                'installation_type' => $type,
                'busy' => $isBusy,
                'state' => $status['state'] ?? null,
            ];
        }

        return [
            'total' => count($list),
            'outdated' => $outdated,
            'unreachable' => $unreachable,
            'busy' => $busy,
            'latest' => $latest,
            'nodes' => $list,
            'auto' => (bool) ($state['auto_agents'] ?? false),
            'message' => $outdated > 0
                ? $outdated . ' node ketinggalan versi, tinggal gas update.'
                : ($list ? 'Semua node udh versi paling baru.' : 'Belum ada node yang kedaftar.'),
        ];
    }

    public function updatePanel(): array
    {
        $info = $this->panel();

        if (!$info['supported']) {
            return ['queued' => false, 'message' => 'Panel ini ga support update otomatis (bukan instalasi native).'];
        }
        if ($info['busy']) {
            return ['queued' => false, 'message' => 'Update panel lain masih jalan, sabar dulu.'];
        }
        if (!$info['outdated'] || $info['latest'] === null) {
            return ['queued' => false, 'message' => 'Panel udh versi paling baru (v' . $info['current'] . ').'];
        }

        $statuses = app(SoftwareUpdateStatusService::class);
        $statuses->set($statuses->panelKey(), 'queued', trans('admin/updates.status.queued'), (string) $info['latest']);

        try {
            UpdatePanelJob::dispatch((string) $info['latest'], self::CHANNEL);
        } catch (Throwable $e) {
            $statuses->set($statuses->panelKey(), 'failed', trans('admin/updates.status.panel_failed'), (string) $info['latest']);

            return ['queued' => false, 'message' => 'Gagal antri update panel: ' . $e->getMessage()];
        }

        return ['queued' => true, 'message' => 'Update panel v' . $info['latest'] . ' diantrikan. Panel maintenance bentar terus balik sendiri.'];
    }

    public function updateAgents(): array
    {
        $data = $this->agents();
        $queued = 0;
        $statuses = app(SoftwareUpdateStatusService::class);

        foreach ($data['nodes'] as $node) {
            if (!$node['reachable'] || !$node['outdated'] || !$node['native'] || $node['busy']) {
                continue;
            }
            if ($data['latest'] === null) {
                continue;
            }

            $key = $statuses->agentKey((int) $node['id']);
            $statuses->set($key, 'queued', trans('admin/updates.status.queued'), (string) $data['latest']);

            try {
                UpdateAgentJob::dispatch((int) $node['id'], (string) $data['latest'], self::CHANNEL);
                $queued++;
            } catch (Throwable $e) {
                $statuses->set($key, 'failed', trans('admin/updates.status.agent_failed'), (string) $data['latest']);
            }
        }

        if ($data['total'] === 0) {
            return ['queued' => 0, 'message' => 'Belum ada node yang kedaftar, ga ada yang diupdate.'];
        }

        return [
            'queued' => $queued,
            'message' => $queued > 0
                ? $queued . ' node diantrikan update, tunggu bentar.'
                : 'Ga ada node yang perlu diupdate.',
        ];
    }

    private function busy(?array $status): bool
    {
        return in_array($status['state'] ?? null, self::BUSY_STATES, true);
    }

    private function isLatestDaemon(string $current, string $latest): bool
    {
        if ($current === 'develop') {
            return $latest === 'develop';
        }

        return version_compare($current, $latest, '>=');
    }
}
