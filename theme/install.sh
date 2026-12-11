#!/usr/bin/env bash
# ============================================================================
#  NUSANTARA THEME — installer panel Pterodactyl/Reviactyl
#
#  Cara pakai:
#    sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/Rafflie-CH/Panel-Healer/main/install.sh)"
#    sudo bash install.sh                     # panel /var/www/pterodactyl
#    sudo bash install.sh --panel /path/panel # panel di lokasi lain
#    sudo bash install.sh --no-reviactyl      # jangan sentuh base panel
#    sudo bash install.sh --fresh             # panel belum ada: pasang Reviactyl dulu
#    sudo bash install.sh --uninstall         # lepas tema aja (Reviactyl tetap)
#    sudo bash install.sh --uninstall --reviactyl   # lepas tema + balik ke Pterodactyl murni
#    sudo bash install.sh --with-extensions   # coba pasang ekstensi subdomain + proxy
#    sudo bash install.sh --help              # bantuan
# ============================================================================
set -euo pipefail

PANEL_DIR="/var/www/pterodactyl"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]:-}")" 2>/dev/null && pwd || echo /nonexistent)"
THEME_SRC="$SRC/nusantara"
DEV_SRC="$SRC/dev-studio"
BASE_ROUTES=""
BLADE=""
DEST=""
MARKER="themes/nusantara/nusantara.css"
REVI_MARKER="themes/custom/aurora.css"
V="24"
REVI_RELEASE="https://github.com/reviactyl/panel/releases/latest/download/panel.tar.gz"
REVI_INSTALLER="https://raw.githubusercontent.com/d-belli/reviactyl-installer/releases/latest/download/install.sh"
CRON_FILE="/etc/cron.d/nusantara-theme"
FORCE_REVIACTYL=0
SKIP_REVIACTYL=0
FRESH_PANEL=0
ASSUME_YES=0
UNINSTALL=0
UNINSTALL_BASE=0
WITH_EXT=0
EXT_FILES=()

c_ok()   { printf '\033[32m  ok    %s\033[0m\n' "$1"; }
c_info() { printf '\033[36m  ..    %s\033[0m\n' "$1"; }
c_warn() { printf '\033[33m  !     %s\033[0m\n' "$1"; }
c_err()  { printf '\033[31m  x     %s\033[0m\n' "$1"; }
c_head() { printf '\n\033[1;36m[%s] %s\033[0m\n' "$1" "$2"; }

usage() {
  cat <<EOF
  NUSANTARA THEME v$V

  Pasang (panel sudah ada):
    sudo bash install.sh                      panel di /var/www/pterodactyl
    sudo bash install.sh --panel /path/panel  panel di lokasi lain

  Panel belum ada sama sekali:
    sudo bash install.sh --fresh              pasang Reviactyl dulu, lalu tema

  Opsi:
    --with-reviactyl   paksa refresh base Reviactyl walau sudah terdeteksi
    --no-reviactyl     jangan sentuh base panel (gagal kalau bukan Reviactyl)
    -y, --yes          jawab "ya" untuk semua konfirmasi
    --uninstall        lepas tema aja (base Reviactyl tetap, data panel aman)
    --uninstall --reviactyl
                       lepas tema + cabut base Reviactyl, balik ke Pterodactyl murni
                       (buat riset tampilan panel; database & .env di-backup dulu)
    --with-extensions  coba pasang ekstensi subdomain manager + proxy manager
    --extension FILE   pasang satu berkas ekstensi (.rext / .pteroext / .zip)
    -h, --help         tampilkan bantuan ini

  Butuh: root, PHP CLI, python3, curl, tar, composer (dipasang otomatis kalau belum ada).
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --panel|--dir) PANEL_DIR="${2:?--panel butuh path}"; shift 2 ;;
    --with-reviactyl) FORCE_REVIACTYL=1; shift ;;
    --no-reviactyl) SKIP_REVIACTYL=1; shift ;;
    --fresh) FRESH_PANEL=1; shift ;;
    -y|--yes) ASSUME_YES=1; shift ;;
    --uninstall) UNINSTALL=1; shift ;;
    --reviactyl|--remove-reviactyl) UNINSTALL_BASE=1; shift ;;
    --with-extensions) WITH_EXT=1; shift ;;
    --extension) EXT_FILES+=("${2:?--extension butuh path berkas}"); shift 2 ;;
    -h|--help) usage; exit 0 ;;
    -*) c_err "opsi ga dikenal: $1"; usage; exit 1 ;;
    *) PANEL_DIR="$1"; shift ;;
  esac
done

if [[ "$UNINSTALL_BASE" -eq 1 && "$UNINSTALL" -eq 0 ]]; then
  c_err "--reviactyl cuma buat cabut base: jalankan 'install.sh --uninstall --reviactyl'"
  exit 1
fi

BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
BASE_ROUTES="$PANEL_DIR/routes/base.php"
DEST="$PANEL_DIR/public/themes/nusantara"

find_aurora() {
  for c in "$SRC/aurora.css" "$SRC/../aurora.css" "$SRC/../theme/aurora.css" "$SRC/../../panel-theme/aurora.css"; do
    [[ -f "$c" ]] && { echo "$c"; return 0; }
  done
  return 1
}

is_reviactyl() {
  [[ -f "$PANEL_DIR/app/Filament/Pages/Designify.php" ]] \
    || grep -qi '"name": *"reviactyl' "$PANEL_DIR/composer.json" 2>/dev/null \
    || [[ -d "$PANEL_DIR/app/Services/Updates" && -f "$PANEL_DIR/app/Filament/Pages/SoftwareUpdates.php" ]]
}

panel_ok() {
  [[ -d "$PANEL_DIR" && -f "$PANEL_DIR/artisan" && -f "$PANEL_DIR/composer.json" ]]
}

web_user() {
  if id www-data >/dev/null 2>&1; then echo www-data
  elif id nginx >/dev/null 2>&1; then echo nginx
  elif id apache >/dev/null 2>&1; then echo apache
  else echo root
  fi
}

confirm() {
  local q="$1" def="${2:-y}" ans
  [[ "$ASSUME_YES" -eq 1 ]] && return 0
  [[ ! -t 0 ]] && return 0
  read -r -p "  $q [Y/n] " ans
  ans="${ans:-$def}"
  [[ "$ans" =~ ^[Yy]$ ]]
}

ensure_composer() {
  command -v composer >/dev/null && return 0
  c_warn "composer belum ada, coba pasang otomatis"
  if command -v php >/dev/null; then
    curl -fsSL https://getcomposer.org/installer -o /tmp/composer-setup.php \
      && php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer --quiet \
      && rm -f /tmp/composer-setup.php \
      && command -v composer >/dev/null && { c_ok "composer kepasang"; return 0; }
  fi
  rm -f /tmp/composer-setup.php 2>/dev/null || true
  c_warn "composer gagal dipasang, dependency panel harus di-install manual"
  return 1
}

# ------------------------------------------------------- ekstensi panel ---
install_one_extension() {
  local file="$1"
  [[ -f "$file" ]] || { c_warn "ekstensi ga ketemu: $file"; return 1; }
  c_info "pasang ekstensi: $(basename "$file")"
  if (cd "$PANEL_DIR" && php artisan list 2>/dev/null | grep -q "extensions:install"); then
    if (cd "$PANEL_DIR" && php artisan extensions:install "$file" --enable); then
      c_ok "ekstensi kepasang: $(basename "$file")"
    else
      c_warn "ekstensi gagal dipasang: $(basename "$file") (cek versi panel)"
      return 1
    fi
  elif (cd "$PANEL_DIR" && php artisan list 2>/dev/null | grep -q "p:extension:install"); then
    if (cd "$PANEL_DIR" && php artisan p:extension:install "$file" --enable); then
      c_ok "ekstensi kepasang: $(basename "$file")"
    else
      c_warn "ekstensi gagal dipasang: $(basename "$file")"
      return 1
    fi
  else
    c_warn "panel ini ga punya installer ekstensi (butuh Reviactyl .rext atau Pterodactyl v2)"
    return 1
  fi
  chown -R "$(web_user):$(web_user)" "$PANEL_DIR/extensions" "$PANEL_DIR/public/assets/extensions" 2>/dev/null || true
}

install_extensions() {
  c_head "6/7" "Ekstensi panel (subdomain & proxy)"
  local dir="/root/nusantara-extensions"
  mkdir -p "$dir"

  local f
  if [[ ${#EXT_FILES[@]} -gt 0 ]]; then
    for f in "${EXT_FILES[@]}"; do install_one_extension "$f" || true; done
  fi

  if [[ "$WITH_EXT" -eq 0 ]]; then
    c_info "lewati ekstensi otomatis (pakai --with-extensions kalau mau)"
    return 0
  fi

  # Subdomain Manager — rilis resmi CCBlueX (MIT), format .pteroext (Pterodactyl v2).
  local sub_url="${NUSANTARA_SUBDOMAIN_EXT_URL:-}"
  if [[ -z "$sub_url" ]]; then
    sub_url="$(curl -fsSL https://api.github.com/repos/CCBlueX/Pterodactyl-Extension-Subdomains/releases/latest 2>/dev/null \
      | python3 -c 'import sys,json;d=json.load(sys.stdin);print(next((a["browser_download_url"] for a in d.get("assets",[]) if a["name"].endswith(".pteroext")),""))' 2>/dev/null || true)"
  fi
  if [[ -n "$sub_url" ]]; then
    local sub_file="$dir/$(basename "$sub_url")"
    c_info "unduh Subdomain Manager: $(basename "$sub_file")"
    if curl -fsSL -o "$sub_file" "$sub_url"; then
      install_one_extension "$sub_file" || {
        c_warn "Subdomain Manager disimpan di $sub_file"
        c_warn "Rilisan resminya .pteroext (Pterodactyl 2.0). Reviactyl v26 cuma nerima .rext,"
        c_warn "jadi harus di-porting dulu: https://github.com/reviactyl/ExtensionPortingKit"
      }
    else
      c_warn "gagal unduh Subdomain Manager"
    fi
  else
    c_warn "URL Subdomain Manager ga kebaca (isi NUSANTARA_SUBDOMAIN_EXT_URL buat pakai rilis sendiri)"
  fi

  # Proxy Manager — belum ada rilis .rext gratis yang kompatibel. Kalau punya berkasnya,
  # taruh di NUSANTARA_PROXY_EXT_URL atau pakai --extension /path/file.rext.
  local proxy_url="${NUSANTARA_PROXY_EXT_URL:-}"
  if [[ -n "$proxy_url" ]]; then
    local proxy_file="$dir/$(basename "$proxy_url")"
    c_info "unduh Proxy Manager: $(basename "$proxy_file")"
    curl -fsSL -o "$proxy_file" "$proxy_url" && install_one_extension "$proxy_file" || c_warn "gagal pasang Proxy Manager"
  else
    c_warn "Proxy Manager: belum ada ekstensi .rext gratis buat Reviactyl."
    c_warn "Kalau punya berkas .rext-nya: sudo bash install.sh --extension /path/proxy.rext"
  fi
}

# ------------------------------------------------ balik ke Pterodactyl murni ---
remove_reviactyl() {
  c_head "7/7" "Cabut base Reviactyl — balik ke Pterodactyl murni"
  echo "  Ini buat riset tampilan panel asli. Yang bakal dilakukan:"
  echo "    - backup .env + composer.json + public/themes"
  echo "    - unduh rilis Pterodactyl resmi, timpa file panel"
  echo "    - buang folder khas Reviactyl (Filament, Designify, ekstensi, tema)"
  echo "    - composer install, migrate, bersihkan cache"
  echo "  Database TIDAK dihapus; tabel tambahan Reviactyl cuma ditinggal."
  echo
  if ! confirm "Yakin cabut Reviactyl dan balik ke Pterodactyl murni?"; then
    c_err "Dibatalkan. Base panel ga disentuh."
    return 0
  fi
  command -v curl >/dev/null || { c_err "curl belum ada"; return 1; }
  command -v tar  >/dev/null || { c_err "tar belum ada"; return 1; }

  local backup tmp
  backup="/root/nusantara-pterodactyl-backup-$(date +%Y%m%d-%H%M%S)"
  tmp="$(mktemp -d)"
  mkdir -p "$backup"
  [[ -f "$PANEL_DIR/.env" ]] && cp -a "$PANEL_DIR/.env" "$backup/.env"
  [[ -f "$PANEL_DIR/composer.json" ]] && cp -a "$PANEL_DIR/composer.json" "$backup/composer.json"
  [[ -d "$PANEL_DIR/public/themes" ]] && cp -a "$PANEL_DIR/public/themes" "$backup/themes"
  c_ok "backup: $backup"

  c_info "unduh rilis Pterodactyl resmi"
  if ! curl -fsSL -o "$tmp/panel.tar.gz" "https://github.com/pterodactyl/panel/releases/latest/download/panel.tar.gz"; then
    c_err "gagal unduh rilis Pterodactyl"; rm -rf "$tmp"; return 1
  fi
  mkdir -p "$tmp/panel" && tar -xzf "$tmp/panel.tar.gz" -C "$tmp/panel"

  c_info "buang folder khas Reviactyl"
  rm -rf "$PANEL_DIR/app/Filament" \
         "$PANEL_DIR/app/Providers/Filament" \
         "$PANEL_DIR/resources/views/filament" \
         "$PANEL_DIR/resources/views/nusantara" \
         "$PANEL_DIR/app/Http/Controllers/Nusantara" \
         "$PANEL_DIR/app/Services/Nusantara" \
         "$PANEL_DIR/app/Console/Commands/Nusantara" \
         "$PANEL_DIR/routes/nusantara.php" \
         "$PANEL_DIR/extensions" \
         "$PANEL_DIR/public/assets/extensions" \
         "$PANEL_DIR/public/themes/nusantara" \
         "$PANEL_DIR/public/themes/custom/aurora.css"
  [[ -f "$PANEL_DIR/routes/base.php.bak-nusantara" ]] && mv -f "$PANEL_DIR/routes/base.php.bak-nusantara" "$PANEL_DIR/routes/base.php"
  [[ -f "$PANEL_DIR/app/Providers/Filament/AdminPanelProvider.php.bak-nusantara" ]] && rm -f "$PANEL_DIR/app/Providers/Filament/AdminPanelProvider.php.bak-nusantara"
  [[ -f "$BLADE.bak-nusantara" ]] && mv -f "$BLADE.bak-nusantara" "$BLADE"

  c_info "timpa file panel"
  local item name
  for item in "$tmp/panel"/*; do
    name="$(basename "$item")"
    case "$name" in
      .env|storage|node_modules) continue ;;
    esac
    cp -a "$item" "$PANEL_DIR/"
  done
  [[ -f "$backup/.env" ]] && cp -a "$backup/.env" "$PANEL_DIR/.env"
  mkdir -p "$PANEL_DIR/public/themes" "$PANEL_DIR/storage" "$PANEL_DIR/bootstrap/cache"
  [[ -d "$backup/themes" ]] && cp -a "$backup/themes/." "$PANEL_DIR/public/themes/" 2>/dev/null || true

  if ensure_composer; then
    (cd "$PANEL_DIR" && COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader) \
      || c_warn "composer install gagal, jalanin manual"
  fi
  (cd "$PANEL_DIR" && php artisan migrate --force --no-interaction) || c_warn "migrasi gagal, cek manual"
  (cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true; php artisan route:clear >/dev/null 2>&1 || true; php artisan config:clear >/dev/null 2>&1 || true)
  chown -R "$(web_user):$(web_user)" "$PANEL_DIR" 2>/dev/null || true
  systemctl restart pteroq >/dev/null 2>&1 || true
  rm -rf "$tmp"
  c_ok "panel sekarang Pterodactyl murni. Backup: $backup"
  c_warn "Kalau ada yang aneh, balikin file dari backup di atas."
}

# ---------------------------------------------------------------- uninstall ---
if [[ "$UNINSTALL" -eq 1 ]]; then
  echo; echo "  NUSANTARA THEME v$V — lepas tema"; echo "  ------------------------------"
  if [[ ! -d "$PANEL_DIR" ]]; then c_err "folder panel ga ketemu: $PANEL_DIR"; exit 1; fi
  if [[ -f "$BLADE.bak-nusantara" ]]; then
    cp -a "$BLADE.bak-nusantara" "$BLADE"; c_ok "wrapper dibalikin dari backup"
  elif [[ -f "$BLADE" ]]; then
    sed -i "\#$MARKER#d; \#$REVI_MARKER#d; \#themes/nusantara/gaul.js#d; \#themes/nusantara/workspace.js#d; \#themes/nusantara/update-panel.js#d; \#themes/nusantara/dev-editor#d; \#themes/nusantara/toolkit#d; \#themes/nusantara/glass.css#d" "$BLADE"
    c_ok "baris tema dibuang dari wrapper"
  fi
  # backup wrapper bisa saja dibuat saat tema sudah nempel: buang sisa barisnya
  if [[ -f "$BLADE" ]]; then
    sed -i "\#themes/nusantara/#d; \#themes/custom/aurora.css#d" "$BLADE"
  fi
  rm -f "$CRON_FILE" 2>/dev/null || true
  [[ -f "$PANEL_DIR/public/themes/custom/aurora.css" ]] && rm -f "$PANEL_DIR/public/themes/custom/aurora.css"

  c_info "buang aset + addon Nusantara"
  rm -rf "$DEST"
  rm -rf "$PANEL_DIR/app/Http/Controllers/Nusantara" \
         "$PANEL_DIR/app/Services/Nusantara" \
         "$PANEL_DIR/app/Console/Commands/Nusantara" \
         "$PANEL_DIR/resources/views/nusantara"
  rm -f "$PANEL_DIR/routes/nusantara.php"
  # baris require bisa `routes/nusantara.php` atau `nusantara.php`
  if [[ -f "$BASE_ROUTES" ]]; then
    sed -i "\#nusantara\.php#d" "$BASE_ROUTES"
  fi

  # brand admin (logo, font, warna, hook aset) dibalikin ke bawaan panel
  PROV="$PANEL_DIR/app/Providers/Filament/AdminPanelProvider.php"
  if [[ -f "$PROV.bak-nusantara" ]]; then
    cp -a "$PROV.bak-nusantara" "$PROV"
    c_ok "brand admin dibalikin dari backup"
  elif [[ -f "$PROV" ]] && grep -qF "/themes/nusantara/admin.css" "$PROV"; then
    python3 - "$PROV" <<'PY'
import io, sys
p = sys.argv[1]
lines = io.open(p, encoding="utf-8").read().split("\n")
out, i = [], 0
while i < len(lines):
    if "PanelsRenderHook::HEAD_END" in lines[i] and i > 0 and lines[i-1].strip() == "->renderHook(":
        out.pop(); i += 1
        while i < len(lines) and lines[i].rstrip() != "            )":
            i += 1
        i += 1
        continue
    out.append(lines[i]); i += 1
s = "\n".join(out)
s = s.replace("->brandLogo(fn () => config('app.logo', '/themes/nusantara/logo.svg'))", "->brandLogo(config('app.logo', '/reviactyl/logo.png'))")
s = s.replace("->favicon(fn () => config('app.icon') ?? '/themes/nusantara/icon.svg')", "->favicon(fn () => config('app.icon') ?? '/favicons/favicon.ico')")
s = s.replace("->font('Plus Jakarta Sans')", "->font('Poppins')")
s = s.replace("'primary' => Color::hex('#E3B04B'),", "'primary' => Color::Blue,")
io.open(p, "w", encoding="utf-8").write(s)
print("[admin] brand + hook dibalikin ke bawaan")
PY
  fi
  c_ok "aset tema, Dev Studio, dan addon Nusantara dibuang"

  # logo/ikon panel yang masih nunjuk ke aset tema -> balikin ke bawaan
  if command -v php >/dev/null && [[ -f "$PANEL_DIR/artisan" ]]; then
    if (cd "$PANEL_DIR" && php artisan tinker --execute='$map = ["settings::app:logo" => "/reviactyl/logo.png", "settings::app:icon" => "/reviactyl/icon.png"]; foreach ($map as $k => $v) { \Illuminate\Support\Facades\DB::table("settings")->where("key", $k)->where("value", "like", "%/themes/nusantara/%")->update(["value" => $v]); }' >/dev/null 2>&1); then
      c_ok "logo/ikon panel dibalikin ke bawaan"
    else
      c_warn "logo panel masih nunjuk ke tema: ganti manual di admin (Designify)"
    fi
  fi

  (cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true; php artisan route:clear >/dev/null 2>&1 || true; php artisan config:clear >/dev/null 2>&1 || true)
  c_ok "selesai. Data panel, database, dan .env ga disentuh."

  if [[ "$UNINSTALL_BASE" -eq 1 ]]; then
    remove_reviactyl
  else
    echo "  Base Reviactyl tetap kepasang. Mau balik ke Pterodactyl murni?"
    echo "    sudo bash install.sh --uninstall --reviactyl"
  fi
  exit 0
fi

# ------------------------------------------------------------------ Reviactyl ---
install_reviactyl() {
  c_head "2/6" "Base panel belum Reviactyl — dipasang otomatis dulu"
  echo "  Panel ini Pterodactyl biasa. Tema Nusantara butuh base Reviactyl (Filament + Designify)."
  echo "  Yang bakal dilakukan: backup .env + public/themes, unduh rilis Reviactyl terbaru,"
  echo "  timpa file panel, composer install, migrate --seed, rapikan permission."
  echo

  if [[ "$SKIP_REVIACTYL" -eq 1 ]]; then
    c_err "Dipilih --no-reviactyl, tapi base panel belum Reviactyl. Dibatalkan."
    exit 2
  fi
  if ! confirm "Lanjut pasang base Reviactyl sekarang?"; then
    c_err "Dibatalkan. Jalankan lagi tanpa --no-reviactyl kalau mau tema dipasang."
    exit 2
  fi

  command -v curl >/dev/null || { c_err "curl belum ada: apt install -y curl"; exit 1; }
  command -v tar  >/dev/null || { c_err "tar belum ada: apt install -y tar"; exit 1; }
  command -v php  >/dev/null || { c_err "php belum ada, installer panel ga bisa lanjut"; exit 1; }

  local tmp backup phpv
  tmp="$(mktemp -d)"
  backup="/root/nusantara-reviactyl-backup-$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$backup"

  phpv="$(php -r 'echo PHP_VERSION;' 2>/dev/null || echo 0)"
  c_info "PHP terdeteksi: $phpv"
  if php -r 'exit(version_compare(PHP_VERSION, "8.2.0", ">=") ? 0 : 1);' 2>/dev/null; then
    :
  else
    c_err "Reviactyl butuh PHP 8.2+ (disarankan 8.3/8.5). Upgrade PHP dulu."
    rm -rf "$tmp"; exit 1
  fi
  php -r 'exit(version_compare(PHP_VERSION, "8.3.0", ">=") ? 0 : 1);' 2>/dev/null \
    || c_warn "PHP < 8.3: Reviactyl v26 minta 8.3+. Kalau panel error, upgrade PHP."

  c_info "backup .env + public/themes ke $backup"
  [[ -f "$PANEL_DIR/.env" ]] && cp -a "$PANEL_DIR/.env" "$backup/.env"
  [[ -d "$PANEL_DIR/public/themes" ]] && cp -a "$PANEL_DIR/public/themes" "$backup/themes"
  [[ -f "$PANEL_DIR/composer.json" ]] && cp -a "$PANEL_DIR/composer.json" "$backup/composer.json"
  mkdir -p "$PANEL_DIR/storage" "$PANEL_DIR/bootstrap/cache"

  c_info "unduh rilis Reviactyl terbaru"
  if ! curl -fsSL -o "$tmp/panel.tar.gz" "$REVI_RELEASE"; then
    c_err "gagal unduh $REVI_RELEASE"
    rm -rf "$tmp"; exit 1
  fi

  c_info "ekstrak paket"
  mkdir -p "$tmp/panel"
  tar -xzf "$tmp/panel.tar.gz" -C "$tmp/panel"

  c_info "salin file panel (config, app, resources, routes, public, vendor)"
  for item in "$tmp/panel"/*; do
    local name; name="$(basename "$item")"
    case "$name" in
      .env|storage|node_modules) continue ;;
    esac
    cp -a "$item" "$PANEL_DIR/"
  done
  [[ -f "$backup/.env" ]] && cp -a "$backup/.env" "$PANEL_DIR/.env"
  mkdir -p "$PANEL_DIR/public/themes"
  [[ -d "$backup/themes" ]] && cp -a "$backup/themes/." "$PANEL_DIR/public/themes/" 2>/dev/null || true
  chmod -R 755 "$PANEL_DIR/storage" "$PANEL_DIR/bootstrap/cache" 2>/dev/null || true

  if ensure_composer; then
    c_info "composer install (butuh beberapa menit)"
    (cd "$PANEL_DIR" && COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader) \
      || c_warn "composer install gagal, cek manual: cd $PANEL_DIR && composer install --no-dev"
  fi

  c_info "migrasi database"
  (cd "$PANEL_DIR" && php artisan migrate --force --no-interaction) || c_warn "migrasi gagal, cek manual"

  c_info "rapikan permission ($(web_user):$(web_user))"
  chown -R "$(web_user):$(web_user)" "$PANEL_DIR" 2>/dev/null || true
  chmod -R 755 "$PANEL_DIR/storage" "$PANEL_DIR/bootstrap/cache" 2>/dev/null || true

  systemctl restart pteroq >/dev/null 2>&1 || true
  systemctl restart pteroq.service >/dev/null 2>&1 || true

  rm -rf "$tmp"
  if is_reviactyl; then
    c_ok "Reviactyl kepasang. Backup lama: $backup"
  else
    c_err "Reviactyl belum terdeteksi setelah instalasi. Cek manual, lalu jalankan installer lagi."
    exit 1
  fi
}

# ------------------------------------------------ panel belum ada (fresh) ---
install_fresh_panel() {
  c_head "1/6" "Panel belum ada — pasang Reviactyl fresh dulu"
  echo "  Folder $PANEL_DIR belum ada atau belum lengkap."
  echo "  Installer bakal jalanin reviactyl-installer (panel + dependency + database + nginx)."
  echo "  Proses ini butuh domain yang sudah diarahkan ke VPS dan koneksi internet."
  echo
  if ! confirm "Pasang Reviactyl fresh sekarang?"; then
    c_err "Dibatalkan. Pasang Reviactyl dulu, lalu jalankan installer ini lagi."
    exit 1
  fi
  if ! bash -c "bash <(curl -fsSL $REVI_INSTALLER)"; then
    c_err "Instalasi Reviactyl gagal/dibatalkan. Beresin dulu, lalu jalankan installer ini lagi."
    exit 1
  fi
  if ! panel_ok; then
    c_err "Panel masih ga terdeteksi di $PANEL_DIR setelah instalasi."
    exit 1
  fi
  c_ok "Reviactyl fresh siap, lanjut pasang tema"
}

# ------------------------------------------------------------------- start ---
[[ "$(id -u)" -eq 0 ]] || { c_err "installer harus dijalanin sebagai root (sudo)"; exit 1; }

echo
echo "  ============================================"
echo "    NUSANTARA THEME v$V — installer panel"
echo "    Pterodactyl / Reviactyl"
echo "  ============================================"
echo "  Panel     : $PANEL_DIR"
echo "  Langkah   : 1) cek sistem  2) base Reviactyl  3) aset tema"
echo "              4) Dev Studio  5) hook admin + cron  6) wrapper & cache"
echo "  Batal     : Ctrl+C"
echo

# --- 1. sistem ---------------------------------------------------------------
c_head "1/6" "Cek sistem"
if ! panel_ok; then
  if [[ "$FRESH_PANEL" -eq 1 ]]; then
    install_fresh_panel
  else
    c_err "Panel belum ada di $PANEL_DIR."
    echo "        Kalau VPS-nya masih kosong, jalanin:"
    echo "          sudo bash install.sh --fresh"
    echo "        Atau pasang panel dulu, lalu ulangi installer ini."
    exit 1
  fi
fi

[[ -d "$THEME_SRC" ]] || { c_err "folder 'nusantara' ga ada di sebelah install.sh"; exit 1; }
[[ -f "$BLADE" ]]     || { c_err "wrapper.blade.php ga ketemu di $PANEL_DIR"; exit 1; }
command -v php >/dev/null || { c_err "php ga ada di PATH"; exit 1; }
command -v python3 >/dev/null || { c_err "python3 belum ada: apt install -y python3"; exit 1; }
c_ok "panel + PHP + python3 siap"

# --- 2. base Reviactyl -------------------------------------------------------
if is_reviactyl && [[ "$FORCE_REVIACTYL" -eq 0 ]]; then
  c_head "2/6" "Base Reviactyl"
  c_ok "Reviactyl kedetek, base panel ga disentuh"
else
  install_reviactyl
fi

# --- 3. aset tema ------------------------------------------------------------
c_head "3/6" "Pasang aset tema"
AURORA="$(find_aurora || true)"
mkdir -p "$PANEL_DIR/public/themes/custom"
if [[ -n "${AURORA:-}" && ! -f "$PANEL_DIR/public/themes/custom/aurora.css" ]]; then
  c_info "pasang baseline Reviactyl (aurora.css)"
  install -m 0644 "$AURORA" "$PANEL_DIR/public/themes/custom/aurora.css"
fi
if ! grep -qF "$REVI_MARKER" "$BLADE" && [[ -f "$PANEL_DIR/public/themes/custom/aurora.css" ]]; then
  [[ -f "$BLADE.bak-nusantara" ]] || cp -a "$BLADE" "$BLADE.bak-nusantara"
  python3 - "$BLADE" <<'PY'
import io, sys
p = sys.argv[1]; s = io.open(p, encoding="utf-8").read()
tag = '    <link rel="stylesheet" href="/themes/custom/aurora.css?v=1">\n'
if tag not in s:
    s = s.replace("</head>", tag + "</head>", 1)
io.open(p, "w", encoding="utf-8").write(s)
print("[aurora] <link> ditambahkan")
PY
fi
c_ok "baseline aurora siap"

c_info "salin aset tema ke $DEST"
mkdir -p "$DEST"
cp -a "$THEME_SRC/." "$DEST/"
echo "$V" > "$DEST/VERSION"
chown -R "$(web_user):$(web_user)" "$DEST" 2>/dev/null || true
chmod -R 775 "$DEST" 2>/dev/null || true
c_ok "aset tema kepasang ($(find "$DEST" -type f | wc -l) berkas)"

# --- 4. Dev Studio -----------------------------------------------------------
c_head "4/6" "Dev Studio + update tema"
if [[ -f "$DEV_SRC/dev-studio.blade.php" ]]; then
  mkdir -p "$PANEL_DIR/resources/views/nusantara" \
           "$PANEL_DIR/app/Http/Controllers/Nusantara" \
           "$PANEL_DIR/app/Services/Nusantara" \
           "$PANEL_DIR/app/Console/Commands/Nusantara"

  cp -a "$DEV_SRC/dev-studio.blade.php" "$PANEL_DIR/resources/views/nusantara/"
  [[ -f "$DEV_SRC/subdomain.blade.php" ]] && cp -a "$DEV_SRC/subdomain.blade.php" "$PANEL_DIR/resources/views/nusantara/"
  for f in DevStudioController.php SubdomainController.php ThemePrefsController.php ThemeUpdateController.php; do
    [[ -f "$DEV_SRC/$f" ]] && cp -a "$DEV_SRC/$f" "$PANEL_DIR/app/Http/Controllers/Nusantara/"
  done
  [[ -f "$DEV_SRC/ThemeUpdater.php" ]] && cp -a "$DEV_SRC/ThemeUpdater.php" "$PANEL_DIR/app/Services/Nusantara/"
  [[ -f "$DEV_SRC/SystemUpdater.php" ]] && cp -a "$DEV_SRC/SystemUpdater.php" "$PANEL_DIR/app/Services/Nusantara/"
  [[ -f "$DEV_SRC/SetLocaleCommand.php" ]] && cp -a "$DEV_SRC/SetLocaleCommand.php" "$PANEL_DIR/app/Console/Commands/Nusantara/"
  [[ -f "$DEV_SRC/AutoUpdateThemeCommand.php" ]] && cp -a "$DEV_SRC/AutoUpdateThemeCommand.php" "$PANEL_DIR/app/Console/Commands/Nusantara/"
  [[ -f "$DEV_SRC/nusantara-routes.php" ]] && cp -a "$DEV_SRC/nusantara-routes.php" "$PANEL_DIR/routes/nusantara.php"

  # updater jalan sebagai web user, jadi file ini harus bisa ditulis
  chown -R "$(web_user):$(web_user)" "$PANEL_DIR/app/Http/Controllers/Nusantara" \
                                     "$PANEL_DIR/app/Services/Nusantara" \
                                     "$PANEL_DIR/resources/views/nusantara" 2>/dev/null || true
  chmod -R 775 "$PANEL_DIR/app/Http/Controllers/Nusantara" \
               "$PANEL_DIR/app/Services/Nusantara" \
               "$PANEL_DIR/resources/views/nusantara" 2>/dev/null || true
  [[ -f "$PANEL_DIR/routes/nusantara.php" ]] && chown "$(web_user):$(web_user)" "$PANEL_DIR/routes/nusantara.php" 2>/dev/null || true

  if [[ -f "$BASE_ROUTES" ]] && ! grep -qF "nusantara.php" "$BASE_ROUTES"; then
    cp -a "$BASE_ROUTES" "$BASE_ROUTES.bak-nusantara"
    python3 - "$BASE_ROUTES" <<'PY'
import io, sys
p = sys.argv[1]; s = io.open(p, encoding="utf-8").read()
if "<?php" in s:
    s = s.replace("<?php", "<?php\nrequire __DIR__.'/nusantara.php';", 1)
io.open(p, "w", encoding="utf-8").write(s)
print("[nusantara] routes/nusantara.php di-require dari routes/base.php")
PY
  fi
  c_ok "Dev Studio + update tema + subdomain manager kepasang (/dev-studio, /subdomain)"
else
  c_warn "folder dev-studio ga ada, Dev Studio dilewati"
fi

# --- 5. admin Filament + cron ------------------------------------------------
c_head "5/6" "Hook admin + auto update"
patch_admin_provider() {
  local prov="$PANEL_DIR/app/Providers/Filament/AdminPanelProvider.php"
  [[ -f "$prov" ]] || return 0
  if grep -qF '/themes/nusantara/admin.css' "$prov"; then
    python3 "$SRC/tools/patch-admin-assets.py" "$prov" "$V"
  else
    cp -a "$prov" "$prov.bak-nusantara"
    python3 "$SRC/tools/patch-admin-hook.py" "$prov" "$V"
  fi
  chown "$(web_user):$(web_user)" "$prov" 2>/dev/null || true
}
if [[ -f "$SRC/tools/patch-admin-hook.py" ]]; then
  patch_admin_provider
  if grep -qF '/themes/nusantara/admin.css' "$PANEL_DIR/app/Providers/Filament/AdminPanelProvider.php" 2>/dev/null; then
    c_ok "aset admin (Designify, bahasa, update tema) kepasang"
  else
    c_warn "hook admin belum nempel, cek app/Providers/Filament/AdminPanelProvider.php"
  fi
else
  c_warn "tools/patch-admin-*.py ga ada, hook admin dilewati"
fi

# --- 5b. bahasa panel --------------------------------------------------------
if [[ -d "$PANEL_DIR/lang/id" ]]; then
  if (cd "$PANEL_DIR" && HOME=/tmp XDG_CONFIG_HOME=/tmp/psysh php artisan nusantara:bahasa id >/dev/null 2>&1); then
    c_ok "bahasa panel diset ke Indonesia (semua akun + .env)"
  else
    c_warn "set bahasa otomatis gagal, jalanin manual: php artisan nusantara:bahasa id"
  fi
else
  c_warn "lang/id ga ada di panel, bahasa panel dibiarin apa adanya"
fi

if [[ -d /etc/cron.d && -w /etc/cron.d ]]; then
  if cat > "$CRON_FILE" <<EOF
# Tema Nusantara — auto update (bisa dimatiin dari admin: Software Update)
*/30 * * * * $(web_user) cd $PANEL_DIR && php artisan nusantara:auto-update >> /var/log/nusantara-update.log 2>&1
EOF
  then
    chmod 0644 "$CRON_FILE" 2>/dev/null || true
    c_ok "cron auto update kepasang ($CRON_FILE)"
  else
    c_warn "cron ga bisa ditulis, auto update manual lewat: php artisan nusantara:auto-update"
  fi
else
  c_warn "folder /etc/cron.d ga bisa ditulis, auto update lewat cron dilewati"
fi

# --- 6. wrapper + cache ------------------------------------------------------
c_head "6/6" "Tempel aset ke wrapper + bersihkan cache"
if grep -qF "$MARKER" "$BLADE"; then
  sed -i "s|nusantara.css?v=[0-9]*|nusantara.css?v=$V|g; s|glass.css?v=[0-9]*|glass.css?v=$V|g; s|toolkit.css?v=[0-9]*|toolkit.css?v=$V|g; s|toolkit.js?v=[0-9]*|toolkit.js?v=$V|g; s|nusantara.js?v=[0-9]*|nusantara.js?v=$V|g; s|dev-editor.css?v=[0-9]*|dev-editor.css?v=$V|g; s|dev-editor.js?v=[0-9]*|dev-editor.js?v=$V|g" "$BLADE"
  python3 - "$BLADE" "$V" <<'PY'
import io, sys, re
p, v = sys.argv[1], sys.argv[2]
s = io.open(p, encoding="utf-8").read()
need = [
    ('nusantara/gaul.js', '    <script defer src="/themes/nusantara/gaul.js?v=%s"></script>\n' % v),
    ('nusantara/workspace.js', '    <script defer src="/themes/nusantara/workspace.js?v=%s"></script>\n' % v),
    ('nusantara/update-panel.js', '    <script defer src="/themes/nusantara/update-panel.js?v=%s"></script>\n' % v),
    ('nusantara/dev-editor.css', '    <link rel="stylesheet" href="/themes/nusantara/dev-editor.css?v=%s">\n' % v),
    ('nusantara/dev-editor.js', '    <script defer src="/themes/nusantara/dev-editor.js?v=%s"></script>\n' % v),
]
for key, tag in need:
    if key not in s:
        s = s.replace("</head>", tag + "</head>", 1)
    else:
        s = re.sub(re.escape('/themes/' + key) + r'\?v=\d+', '/themes/' + key + '?v=' + v, s)
io.open(p, "w", encoding="utf-8").write(s)
print("[nusantara] script tambahan dipatch")
PY
  c_ok "wrapper udh ada temanya, versi aset dinaikin (v$V)"
else
  [[ -f "$BLADE.bak-nusantara" ]] || cp -a "$BLADE" "$BLADE.bak-nusantara"
  python3 - "$BLADE" "$V" <<'PY'
import io, sys
p, v = sys.argv[1], sys.argv[2]
s = io.open(p, encoding="utf-8").read()
tag = (
    '    <link rel="stylesheet" href="/themes/nusantara/nusantara.css?v=%s">\n'
    '    <link rel="stylesheet" href="/themes/nusantara/glass.css?v=%s">\n'
    '    <link rel="stylesheet" href="/themes/nusantara/toolkit.css?v=%s">\n'
    '    <script defer src="/themes/nusantara/nusantara.js?v=%s"></script>\n'
    '    <script defer src="/themes/nusantara/toolkit.js?v=%s"></script>\n'
    '    <script defer src="/themes/nusantara/gaul.js?v=%s"></script>\n'
    '    <script defer src="/themes/nusantara/workspace.js?v=%s"></script>\n'
    '    <script defer src="/themes/nusantara/update-panel.js?v=%s"></script>\n'
    '    <link rel="stylesheet" href="/themes/nusantara/dev-editor.css?v=%s">\n'
    '    <script defer src="/themes/nusantara/dev-editor.js?v=%s"></script>\n'
) % (v, v, v, v, v, v, v, v, v, v)
if "</head>" in s:
    s = s.replace("</head>", tag + "</head>", 1)
else:
    sys.exit("[nusantara] </head> ga ketemu di wrapper")
io.open(p, "w", encoding="utf-8").write(s)
print("[nusantara] aset disisipkan ke wrapper")
PY
  c_ok "wrapper dipatch (backup: wrapper.blade.php.bak-nusantara)"
fi

# updater jalan sebagai web user, jadi wrapper harus bisa ditulis biar
# aset baru (dev-editor.js dll) bisa nempel sendiri pas auto update
chown "$(web_user):$(web_user)" "$BLADE" 2>/dev/null || true

c_info "bersihkan cache"
(cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true; php artisan route:clear >/dev/null 2>&1 || true; php artisan config:clear >/dev/null 2>&1 || true)
c_ok "cache dibersihkan"

# --- 7. ekstensi opsional ----------------------------------------------------
install_extensions

echo
echo "  ============================================"
echo "    SELESAI — Nusantara v$V kepasang"
echo "  ============================================"
cat <<EOF
  Cara pakai:
    1. Buka panel di browser, login, lalu hard-refresh (Ctrl+Shift+R).
    2. Tema langsung aktif: dasbor, sidebar, command palette (Ctrl+Shift+P),
       panel tampilan (Ctrl+Shift+L), daftar pintasan (Shift+/).
    3. Dev Studio ada di /dev-studio (butuh role admin).
    4. Editor kode panel (Monaco/CodeMirror) dapat toolbar "Editor Nusantara"
       dari file mana pun di file manager.
    5. Update tema: Admin > Software Update > kartu "Tema Nusantara",
       tombol "Update tema" (manual) atau saklar "Auto update tema".
    6. Update panel + semua node: kartu "Panel & Node" di halaman yang sama,
       tombol "Update panel", "Update semua node", "Update semua", atau
       saklar auto update-nya (jalan tiap 30 menit lewat cron).

  Lokasi hasil:
    tema        : $DEST
    wrapper     : $BLADE (backup .bak-nusantara)
    auto update : $CRON_FILE
    log update  : /var/log/nusantara-update.log

  Perintah lain:
    sudo bash install.sh          pasang ulang / update aset (aman, idempoten)
    sudo bash install.sh --uninstall   lepas tema, data panel aman
    php artisan nusantara:auto-update  update sesuai saklar di admin
    php artisan nusantara:auto-update --all   tema + panel + semua node
    php artisan nusantara:auto-update --theme|--panel|--agents  pilih sendiri

  Kalau panel blank setelah pasang: cek permission storage/bootstrap/cache,
  lalu jalankan ulang installer ini. Update Reviactyl bisa nimpa wrapper —
  tinggal jalankan installer lagi atau pakai tombol update tema.
EOF
