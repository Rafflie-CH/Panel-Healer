<?php

namespace App\Console\Commands\Nusantara;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;

class SetLocaleCommand extends Command
{
    protected $signature = 'nusantara:bahasa {locale=id}';

    protected $description = 'Set bahasa panel Nusantara buat semua akun + APP_LOCALE di .env';

    public function handle(): int
    {
        $locale = (string) $this->argument('locale');

        if (!preg_match('/^[a-z]{2}(_[A-Z]{2})?$/', $locale) || !File::isDirectory(lang_path($locale))) {
            $this->error('Bahasa ga tersedia: ' . $locale . ' (cek folder lang/).');

            return self::FAILURE;
        }

        if (Schema::hasTable('users') && Schema::hasColumn('users', 'language')) {
            $changed = DB::table('users')->where('language', '!=', $locale)->update(['language' => $locale]);
            $this->info('[bahasa] ' . $changed . ' akun dipindah ke ' . $locale . '.');
        }

        $env = base_path('.env');
        if (File::exists($env)) {
            $body = (string) File::get($env);
            $next = preg_match('/^APP_LOCALE=/m', $body)
                ? preg_replace('/^APP_LOCALE=.*$/m', 'APP_LOCALE=' . $locale, $body)
                : rtrim($body, "\n") . "\nAPP_LOCALE=" . $locale . "\n";

            if ($next !== $body) {
                File::put($env, $next);
                $this->info('[bahasa] APP_LOCALE=' . $locale . ' diset di .env.');
            }
        }

        $this->info('[bahasa] selesai. Muat ulang panel biar kebaca.');

        return self::SUCCESS;
    }
}
