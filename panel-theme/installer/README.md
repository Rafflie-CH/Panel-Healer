# Nusantara Theme — Panel Reviactyl/Pterodactyl

Tema gelap/terang bergaya kaca (liquid glass) dengan palet navy–emas, UI Bahasa Indonesia,
command palette, panel tampilan, dan Dev Studio (editor + AI agent).

## Pasang cepat

```bash
sudo bash install.sh                 # panel di /var/www/pterodactyl
sudo bash install.sh /path/panel     # panel di lokasi lain
sudo bash install.sh --uninstall     # lepas tema
```

Syarat: panel Pterodactyl/Reviactyl fork dengan `resources/views/templates/wrapper.blade.php`,
PHP CLI, dan folder `public/`. Installer hanya menyalin aset, menyisipkan tag CSS/JS ke
wrapper (backup `.bak-nusantara`), lalu `php artisan view:clear`.

## Isi paket

| Berkas | Fungsi |
|---|---|
| `nusantara/nusantara.css|js` | layout, hero dasbor, sidebar, light/dark |
| `nusantara/glass.css` | lapisan liquid glass (blur, tepi specular) |
| `nusantara/toolkit.css|js` | command palette, panel tampilan, navigasi cepat, highlight tombol |
| `nusantara/admin.css|js` | skin admin Filament + pembersihan branding |
| `nusantara/dev-studio.css|js` | editor + AI panel |
| `nusantara/logo.svg`, `icon.svg` | logo & favicon |
| `dev-studio/` | Blade + controller Dev Studio (opsional) |

## Fitur utama
- Liquid glass 4 tingkat, mode terang/gelap/sistem, 4 warna aksen, kepadatan & ukuran teks.
- Tombol mengambang **Kembali / Dasbor / Akun / Tampilan** di semua halaman.
- Command palette `Ctrl+Shift+P`, panel tampilan `Ctrl+Shift+L`, daftar pintasan `Shift+/`.
- Menu klik-kanan berkas di Dev Studio, konsol server, provider AI diisi sendiri.

## Catatan
Dev Studio butuh route tambahan: `require base_path('routes/nusantara.php');` di `routes/base.php`,
dan token API per-halaman dibuat otomatis oleh controller.
