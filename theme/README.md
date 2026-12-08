# Nusantara Theme — Panel Reviactyl/Pterodactyl

Tema gelap/terang bergaya kaca (liquid glass) dengan palet navy–emas, UI Bahasa Indonesia,
command palette, panel tampilan, Dev Studio (editor + AI agent), dan toolbar editor kode
bawaan panel (Monaco/CodeMirror).

## Pasang

Panel sudah ada (Pterodactyl atau Reviactyl):

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/Rafflie-CH/Panel-Healer/main/install.sh)"
```

Dari clone lokal:

```bash
sudo bash install.sh                     # panel /var/www/pterodactyl
sudo bash install.sh --panel /path/panel # panel di lokasi lain
sudo bash install.sh --help              # bantuan lengkap
```

VPS masih kosong, belum ada panel:

```bash
sudo bash install.sh --fresh
```

Installer jalanin reviactyl-installer dulu (panel + dependency + database + nginx),
baru tema Nusantara dipasang di atasnya.

Lepas tema (data panel, database, dan `.env` aman):

```bash
sudo bash install.sh --uninstall
```

## Syarat

- root (`sudo`)
- PHP CLI 8.2+ (disarankan 8.3/8.5 untuk Reviactyl v26)
- `curl`, `tar`, `python3`
- composer — dipasang otomatis kalau belum ada
- panel dengan `artisan`, `composer.json`, dan `resources/views/templates/wrapper.blade.php`

## Alur installer

1. **Cek sistem** — folder panel, `artisan`, wrapper, PHP, `python3`.
2. **Base Reviactyl** — kalau panel masih Pterodactyl biasa, base Reviactyl dipasang dulu:
   backup `.env` + `public/themes` + `composer.json` ke `/root/nusantara-reviactyl-backup-<tanggal>`,
   unduh rilis terbaru, timpa file panel, `composer install`, `migrate --seed`,
   permission, restart `pteroq`. Pakai `--no-reviactyl` kalau base panel ga mau disentuh.
3. **Aset tema** — `aurora.css` baseline + seluruh aset ke `public/themes/nusantara/`.
4. **Dev Studio** — controller, view, service updater, route `/dev-studio`, require di `routes/base.php`.
5. **Hook admin + cron** — skin admin Filament, kartu update tema, cron auto update tiap 30 menit.
6. **Wrapper + cache** — tag CSS/JS disisipkan (backup `.bak-nusantara`), cache dibersihkan.

Tiap langkah dicetak (`[1/6] … [6/6]`), dan di akhir ada ringkasan cara pakai + lokasi file.

## Opsi

| Opsi | Fungsi |
|---|---|
| `--panel PATH` | panel di lokasi lain (default `/var/www/pterodactyl`) |
| `--fresh` | panel belum ada: pasang Reviactyl fresh dulu |
| `--with-reviactyl` | paksa refresh base Reviactyl walau sudah terdeteksi |
| `--no-reviactyl` | jangan sentuh base panel |
| `-y`, `--yes` | jawab ya untuk semua konfirmasi |
| `--uninstall` | lepas tema (tema, hook, cron) |
| `-h`, `--help` | bantuan |

Bisa juga lewat environment: `NZ_AUTO_REVIACTYL=1`, `NUSANTARA_REPO`, `NUSANTARA_BRANCH`.

## Isi paket

| Berkas | Fungsi |
|---|---|
| `nusantara/nusantara.css|js` | layout, hero dasbor, sidebar, light/dark |
| `nusantara/glass.css` | lapisan liquid glass (blur, tepi specular) |
| `nusantara/toolkit.css|js` | command palette, panel tampilan, navigasi cepat |
| `nusantara/admin.css|js` | skin admin Filament + pembersihan branding |
| `nusantara/dev-studio.css|js` | Dev Studio (editor + manajer berkas) |
| `nusantara/dev-editor.css|js` | toolbar editor kode bawaan panel (Monaco + CodeMirror) |
| `nusantara/logo.svg`, `icon.svg` | logo & favicon |
| `dev-studio/` | Blade + controller Dev Studio |
| `aurora.css` | baseline tampilan Reviactyl |

## Fitur utama

- Liquid glass 4 tingkat, mode terang/gelap/sistem, 4 warna aksen, kepadatan & ukuran teks.
- Tombol mengambang **Kembali / Dasbor / Akun / Tampilan** di semua halaman.
- Command palette `Ctrl+Shift+P`, panel tampilan `Ctrl+Shift+L`, daftar pintasan `Shift+/`.
- Dev Studio: manajer berkas, konsol server, AI agent, klik-kanan berkas.
- Editor kode bawaan panel dapat toolbar "Editor Nusantara": cari/ganti regex, lompat baris,
  palet perintah, outline, format, komentar, duplikat/hapus/urut baris, transformasi teks,
  wrap, minimap, undo/redo, diff, salin semua, unduh.

## Catatan

- Dev Studio butuh route tambahan: `require base_path('routes/nusantara.php');` di `routes/base.php`
  (installer sudah ngerjain otomatis).
- Update tema dari panel: Admin > Software Update > kartu "Tema Nusantara", atau
  `php artisan nusantara:auto-update`, atau cron tiap 30 menit.
- Update panel (semua software) dan semua node/agent: kartu "Panel & Node" di
  halaman Software Update — tombol `Update panel`, `Update semua node`, `Update semua`,
  plus saklar auto update-nya. Manual: `php artisan nusantara:auto-update --all`.
  Update panel/node pakai job bawaan Reviactyl, jadi `pteroq` harus aktif.
- Kalau update Reviactyl nimpa wrapper/provider, jalankan installer lagi (idempoten).
- Panel blank setelah install: `php artisan view:clear`, cek permission `storage/` dan `bootstrap/cache/`.
