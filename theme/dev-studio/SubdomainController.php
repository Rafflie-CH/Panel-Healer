<?php

namespace App\Http\Controllers\Nusantara;

use App\Http\Controllers\Controller;
use App\Models\Server;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class SubdomainController extends Controller
{
    private const TABLE = 'nusantara_subdomains';
    private const SETTINGS = 'app/nusantara-network.json';

    /* ------------------------------------------------------------- helpers -- */

    private function ensureTable(): void
    {
        DB::statement('CREATE TABLE IF NOT EXISTS '.self::TABLE.' (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            user_id BIGINT UNSIGNED NOT NULL,
            server_id BIGINT UNSIGNED NOT NULL,
            name VARCHAR(191) NOT NULL,
            fqdn VARCHAR(191) NOT NULL,
            record_id VARCHAR(64) NULL,
            srv_record_id VARCHAR(64) NULL,
            port INT NULL,
            created_at TIMESTAMP NULL,
            updated_at TIMESTAMP NULL,
            UNIQUE KEY nusantara_subdomains_fqdn_unique (fqdn),
            KEY nusantara_subdomains_user_index (user_id)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
    }

    private function settings(): array
    {
        $path = storage_path(self::SETTINGS);
        if (!is_file($path)) {
            return [];
        }
        try {
            $raw = @file_get_contents($path);
            return json_decode(Crypt::decryptString($raw), true) ?: [];
        } catch (\Throwable $e) {
            return [];
        }
    }

    private function saveSettings(array $settings): void
    {
        $path = storage_path(self::SETTINGS);
        if (!is_dir(dirname($path))) {
            @mkdir(dirname($path), 0755, true);
        }
        file_put_contents($path, Crypt::encryptString(json_encode($settings)));
        @chmod($path, 0600);
    }

    private function serversFor(Request $request)
    {
        $user = $request->user();
        $shared = DB::table('subusers')->where('user_id', $user->id)->pluck('server_id')->all();

        return Server::query()
            ->where(function ($q) use ($user, $shared) {
                $q->where('owner_id', $user->id);
                if (count($shared) > 0) {
                    $q->orWhereIn('id', $shared);
                }
            })
            ->orderBy('name')
            ->get(['id', 'uuid', 'name']);
    }

    private function ownsServer(Request $request, int $serverId): bool
    {
        return $this->serversFor($request)->contains(fn ($s) => (int) $s->id === $serverId);
    }

    private function record(Request $request, int $id): ?object
    {
        $this->ensureTable();
        return DB::table(self::TABLE)->where('id', $id)->where('user_id', $request->user()->id)->first();
    }

    /* ---------------------------------------------------------------- page -- */

    public function index(Request $request)
    {
        $this->ensureTable();
        $settings = $this->settings();

        return view('nusantara.subdomain', [
            'servers' => $this->serversFor($request),
            'configured' => !empty($settings['token']) && !empty($settings['zone']) && !empty($settings['domain']),
            'baseDomain' => $settings['domain'] ?? '',
            'settings' => [
                'domain' => $settings['domain'] ?? '',
                'zone' => $settings['zone'] ?? '',
                'ip' => $settings['ip'] ?? '',
                'token_set' => !empty($settings['token']),
            ],
            'isAdmin' => (bool) $request->user()->root_admin,
            'csrf' => csrf_token(),
        ]);
    }

    public function list(Request $request): JsonResponse
    {
        $this->ensureTable();
        $rows = DB::table(self::TABLE)
            ->leftJoin('servers', 'servers.id', '=', self::TABLE.'.server_id')
            ->where(self::TABLE.'.user_id', $request->user()->id)
            ->orderByDesc(self::TABLE.'.id')
            ->get([self::TABLE.'.id', self::TABLE.'.name', self::TABLE.'.fqdn', self::TABLE.'.port', self::TABLE.'.created_at', 'servers.name as server']);

        return response()->json(['subdomains' => $rows]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->ensureTable();
        $settings = $this->settings();
        if (empty($settings['token']) || empty($settings['zone']) || empty($settings['domain']) || empty($settings['ip'])) {
            return response()->json(['message' => 'Admin belum nyetel Cloudflare (domain, zone, IP, token).'], 422);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:40', 'regex:/^[a-z0-9]([a-z0-9-]{0,30}[a-z0-9])?$/'],
            'server_id' => ['required', 'integer'],
            'port' => ['nullable', 'integer', 'min:1', 'max:65535'],
        ]);

        if (!$this->ownsServer($request, (int) $data['server_id'])) {
            return response()->json(['message' => 'Server itu bukan punya lu.'], 403);
        }

        $fqdn = $data['name'].'.'.$settings['domain'];
        if (DB::table(self::TABLE)->where('fqdn', $fqdn)->exists()) {
            return response()->json(['message' => 'Subdomain '.$fqdn.' udah dipakai.'], 422);
        }

        $api = rtrim($settings['api'] ?? 'https://api.cloudflare.com/client/v4', '/');
        $headers = ['Authorization' => 'Bearer '.$settings['token'], 'Content-Type' => 'application/json'];

        $record = Http::withHeaders($headers)->timeout(20)->post($api.'/zones/'.$settings['zone'].'/dns_records', [
            'type' => 'A',
            'name' => $fqdn,
            'content' => $settings['ip'],
            'ttl' => 1,
            'proxied' => false,
        ]);

        if (!$record->ok() || ($record->json('success') !== true)) {
            return response()->json(['message' => 'Cloudflare nolak: '.$this->cfError($record->json())], 422);
        }

        $recordId = $record->json('result.id');
        $srvId = null;

        if (!empty($data['port'])) {
            $srv = Http::withHeaders($headers)->timeout(20)->post($api.'/zones/'.$settings['zone'].'/dns_records', [
                'type' => 'SRV',
                'name' => '_minecraft._tcp.'.$fqdn,
                'ttl' => 1,
                'data' => [
                    'service' => '_minecraft',
                    'proto' => '_tcp',
                    'name' => $data['name'],
                    'priority' => 0,
                    'weight' => 5,
                    'port' => (int) $data['port'],
                    'target' => $fqdn,
                ],
            ]);
            if ($srv->ok() && $srv->json('success') === true) {
                $srvId = $srv->json('result.id');
            }
        }

        DB::table(self::TABLE)->insert([
            'user_id' => $request->user()->id,
            'server_id' => (int) $data['server_id'],
            'name' => $data['name'],
            'fqdn' => $fqdn,
            'record_id' => $recordId,
            'srv_record_id' => $srvId,
            'port' => $data['port'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['message' => 'Subdomain '.$fqdn.' siap dipakai.', 'fqdn' => $fqdn]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $row = $this->record($request, $id);
        if (!$row) {
            return response()->json(['message' => 'Subdomain ga ketemu.'], 404);
        }

        $settings = $this->settings();
        if (!empty($settings['token']) && !empty($settings['zone'])) {
            $api = rtrim($settings['api'] ?? 'https://api.cloudflare.com/client/v4', '/');
            $headers = ['Authorization' => 'Bearer '.$settings['token']];
            foreach (array_filter([$row->record_id, $row->srv_record_id]) as $rid) {
                try {
                    Http::withHeaders($headers)->timeout(15)->delete($api.'/zones/'.$settings['zone'].'/dns_records/'.$rid);
                } catch (\Throwable $e) {
                    // record udah ga ada di Cloudflare: lanjut hapus baris lokal
                }
            }
        }

        DB::table(self::TABLE)->where('id', $id)->where('user_id', $request->user()->id)->delete();

        return response()->json(['message' => 'Subdomain dihapus.']);
    }

    public function settingsSave(Request $request): JsonResponse
    {
        if (!$request->user()->root_admin) {
            return response()->json(['message' => 'Cuma admin yang bisa nyetel.'], 403);
        }

        $data = $request->validate([
            'domain' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9.-]+\.[a-z]{2,}$/'],
            'zone' => ['required', 'string', 'max:64'],
            'ip' => ['required', 'ip'],
            'token' => ['nullable', 'string', 'max:200'],
            'api' => ['nullable', 'string', 'max:200'],
        ]);

        $current = $this->settings();
        $settings = [
            'domain' => strtolower(trim($data['domain'])),
            'zone' => trim($data['zone']),
            'ip' => $data['ip'],
            'token' => $data['token'] ?: ($current['token'] ?? ''),
            'api' => $data['api'] ?: ($current['api'] ?? 'https://api.cloudflare.com/client/v4'),
        ];
        if (empty($settings['token'])) {
            return response()->json(['message' => 'Token Cloudflare wajib diisi.'], 422);
        }

        $this->saveSettings($settings);

        return response()->json(['message' => 'Setelan subdomain disimpan.']);
    }

    private function cfError($json): string
    {
        $errors = $json['errors'] ?? [];
        if (is_array($errors) && count($errors) > 0) {
            $first = $errors[0];
            return ($first['code'] ?? '').' '.($first['message'] ?? 'error');
        }
        return 'response ga valid';
    }
}
