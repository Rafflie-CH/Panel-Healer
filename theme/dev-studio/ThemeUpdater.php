<?php

namespace App\Services\Nusantara;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

class ThemeUpdater
{
    public const REPO_RAW = 'https://raw.githubusercontent.com/Rafflie-CH/Panel-Healer/main';
    public const REPO_TARBALL = 'https://codeload.github.com/Rafflie-CH/Panel-Healer/tar.gz/refs/heads/main';

    private const THEME_DIR = 'themes/nusantara';

    public function themePath(string $sub = ''): string
    {
        return public_path(self::THEME_DIR . ($sub ? '/' . ltrim($sub, '/') : ''));
    }

    public function localVersion(): string
    {
        $file = $this->themePath('VERSION');

        return File::exists($file) ? trim((string) File::get($file)) : '0';
    }

    public function remoteVersion(bool $fresh = false): ?string
    {
        $cache = $this->state();
        $now = time();
        if (!$fresh && !empty($cache['latest']) && !empty($cache['checked_at']) && $now - (int) $cache['checked_at'] < 600) {
            return (string) $cache['latest'];
        }

        try {
            $res = Http::timeout(10)->withHeaders(['Accept' => 'text/plain'])->get(self::REPO_RAW . '/theme/nusantara/VERSION');
            $version = $res->ok() ? trim((string) $res->body()) : '';
            if ($version !== '' && preg_match('/^[0-9]{1,6}$/', $version)) {
                $cache['latest'] = $version;
                $cache['checked_at'] = $now;
                $this->writeState($cache);

                return $version;
            }
        } catch (Throwable) {
            // offline / GitHub down: fall back to last known
        }

        return !empty($cache['latest']) ? (string) $cache['latest'] : null;
    }

    public function state(): array
    {
        $file = $this->stateFile();
        if (!File::exists($file)) {
            return ['auto' => false, 'latest' => null, 'checked_at' => null, 'updated_at' => null];
        }
        $data = json_decode((string) File::get($file), true);

        return is_array($data) ? $data + ['auto' => false] : ['auto' => false];
    }

    private function writeState(array $data): void
    {
        $file = $this->stateFile();
        File::ensureDirectoryExists(dirname($file));
        File::put($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        @chmod($file, 0664);
    }

    private function stateFile(): string
    {
        return storage_path('app/nusantara/theme-update.json');
    }

    public function setAuto(bool $enabled): void
    {
        $state = $this->state();
        $state['auto'] = $enabled;
        $this->writeState($state);
    }

    public function status(bool $fresh = false): array
    {
        $state = $this->state();
        $current = $this->localVersion();
        $latest = $this->remoteVersion($fresh);
        $outdated = $latest !== null && version_compare($latest, $current, '>');
        $busy = File::exists(storage_path('app/nusantara/theme-update.lock'));

        return [
            'current' => $current,
            'latest' => $latest,
            'outdated' => $outdated,
            'auto' => (bool) ($state['auto'] ?? false),
            'busy' => $busy,
            'updated_at' => $state['updated_at'] ?? null,
            'updated_human' => $this->human($state['updated_at'] ?? null),
            'checked_at' => $state['checked_at'] ?? null,
            'checked_human' => $this->human($state['checked_at'] ?? null),
            'message' => $outdated ? 'Versi v' . $latest . ' udh keluar, tinggal gas update.' : 'Tema lu udh versi paling baru.',
            'auto_supported' => true,
        ];
    }

    private function human(?int $ts): ?string
    {
        if (!$ts) {
            return null;
        }

        $diff = max(0, time() - (int) $ts);
        if ($diff < 60) {
            return 'baru aja';
        }
        if ($diff < 3600) {
            return intdiv($diff, 60) . ' menit lalu';
        }
        if ($diff < 86400) {
            return intdiv($diff, 3600) . ' jam lalu';
        }

        return intdiv($diff, 86400) . ' hari lalu';
    }

    /**
     * Pastiin aset baru (misal editor pendamping) ikut kebaca panel.
     * Dipanggil tiap update biar panel lama gak ketinggalan <script>-nya.
     */
    private function patchWrapperAssets(string $version): void
    {
        $blade = resource_path('views/templates/wrapper.blade.php');
        if (!File::exists($blade) || !is_writable($blade)) {
            return;
        }

        $original = (string) File::get($blade);
        $s = $original;
        $base = '/themes/nusantara/';

        $needed = [
            'nusantara/dev-editor.css' => '<link rel="stylesheet" href="' . $base . 'dev-editor.css?v=' . $version . '">',
            'nusantara/dev-editor.js' => '<script defer src="' . $base . 'dev-editor.js?v=' . $version . '"></script>',
        ];

        foreach ($needed as $key => $tag) {
            if (strpos($s, $key) === false && strpos($s, '</head>') !== false) {
                $s = str_replace('</head>', '    ' . $tag . "\n</head>", $s);
            }
        }

        $s = (string) preg_replace(
            '#(/themes/nusantara/[A-Za-z0-9._-]+\.(?:css|js))\?v=[0-9]+#i',
            '$1?v=' . $version,
            $s
        );

        if ($s !== $original) {
            File::put($blade, $s);
        }
    }

    /**
     * Tarik paket tema terbaru dari GitHub lalu pasang ke public/themes/nusantara.
     * Aman: kalau gagal di tengah jalan, folder lama dibiarkan.
     */
    public function update(bool $force = false): array
    {
        $lock = storage_path('app/nusantara/theme-update.lock');
        File::ensureDirectoryExists(dirname($lock));
        if (File::exists($lock)) {
            throw new RuntimeException('Update lain masih jalan. Tunggu bentar.');
        }
        File::put($lock, (string) time());

        $tmp = storage_path('app/nusantara/tmp-' . bin2hex(random_bytes(4)));
        $tarball = $tmp . '/nusantara.tar.gz';

        try {
            $local = $this->localVersion();
            $remote = $this->remoteVersion(true);
            if (!$force && $remote !== null && !version_compare($remote, $local, '>')) {
                return ['ok' => true, 'updated' => false, 'version' => $local, 'message' => 'Tema udh paling baru (v' . $local . ').'];
            }

            File::ensureDirectoryExists($tmp);
            $res = Http::timeout(60)->withOptions(['sink' => $tarball])->get(self::REPO_TARBALL);
            if (!$res->ok() || !File::exists($tarball) || File::size($tarball) < 1000) {
                throw new RuntimeException('Gagal ngunduh paket tema dari GitHub.');
            }

            $extract = $tmp . '/x';
            File::ensureDirectoryExists($extract);
            $cmd = 'tar -xzf ' . escapeshellarg($tarball) . ' -C ' . escapeshellarg($extract) . ' 2>&1';
            @exec($cmd, $out, $code);
            if ($code !== 0) {
                throw new RuntimeException('Gagal ekstrak paket: ' . implode(' ', (array) $out));
            }

            $roots = glob($extract . '/*', GLOB_ONLYDIR) ?: [];
            if (!$roots) {
                throw new RuntimeException('Isi paket ga valid.');
            }
            $src = $roots[0] . '/theme/nusantara';
            if (!File::isDirectory($src)) {
                throw new RuntimeException('Folder theme/nusantara ga ada di paket.');
            }

            File::ensureDirectoryExists($this->themePath());
            foreach (File::allFiles($src) as $file) {
                $rel = $file->getRelativePathname();
                $dest = $this->themePath($rel);
                File::ensureDirectoryExists(dirname($dest));
                File::copy($file->getPathname(), $dest);
                @chmod($dest, 0644);
            }

            $installed = $this->localVersion();
            $this->patchWrapperAssets($installed);

            // dev studio (kalau folder panel ngizinin)
            $studio = $roots[0] . '/theme/dev-studio';
            if (File::isDirectory($studio)) {
                $map = [
                    'dev-studio.blade.php' => resource_path('views/nusantara/dev-studio.blade.php'),
                    'subdomain.blade.php' => resource_path('views/nusantara/subdomain.blade.php'),
                    'DevStudioController.php' => app_path('Http/Controllers/Nusantara/DevStudioController.php'),
                    'SubdomainController.php' => app_path('Http/Controllers/Nusantara/SubdomainController.php'),
                    'ThemePrefsController.php' => app_path('Http/Controllers/Nusantara/ThemePrefsController.php'),
                    'ThemeUpdateController.php' => app_path('Http/Controllers/Nusantara/ThemeUpdateController.php'),
                    'ThemeUpdater.php' => app_path('Services/Nusantara/ThemeUpdater.php'),
                    'SystemUpdater.php' => app_path('Services/Nusantara/SystemUpdater.php'),
                    'SetLocaleCommand.php' => app_path('Console/Commands/Nusantara/SetLocaleCommand.php'),
                    'nusantara-routes.php' => base_path('routes/nusantara.php'),
                ];
                foreach ($map as $name => $dest) {
                    $file = $studio . '/' . $name;
                    if (!File::exists($file)) {
                        continue;
                    }
                    File::ensureDirectoryExists(dirname($dest));
                    if (is_writable(dirname($dest)) || File::exists($dest) && is_writable($dest)) {
                        File::copy($file, $dest);
                        @chmod($dest, 0644);
                    }
                }
            }

            $state = $this->state();
            $state['latest'] = $installed;
            $state['updated_at'] = time();
            $state['checked_at'] = time();
            $this->writeState($state);

            try {
                \Illuminate\Support\Facades\Artisan::call('view:clear');
                \Illuminate\Support\Facades\Artisan::call('route:clear');
            } catch (Throwable) {
            }

            return [
                'ok' => true,
                'updated' => true,
                'version' => $installed,
                'message' => 'Tema Nusantara v' . $installed . ' udh kepasang. Kerasin refresh (Ctrl+Shift+R) buat liat hasilnya.',
            ];
        } finally {
            File::deleteDirectory($tmp);
            @unlink($lock);
        }
    }
}
