#!/usr/bin/env bash
# ============================================================================
#  NUSANTARA THEME — installer panel Pterodactyl/Reviactyl
#  Pakai:
#    sudo bash install.sh                    # panel /var/www/pterodactyl
#    sudo bash install.sh /path/panel        # panel lokasi lain
#    sudo bash install.sh --with-reviactyl   # paksa pasang Reviactyl kalau belum ada
#    sudo bash install.sh --uninstall        # lepas tema
# ============================================================================
set -euo pipefail

PANEL_DIR="${1:-/var/www/pterodactyl}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
THEME_SRC="$SRC/nusantara"
DEV_SRC="$SRC/dev-studio"
DEST="$PANEL_DIR/public/themes/nusantara"
BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
BASE_ROUTES="$PANEL_DIR/routes/base.php"
MARKER="themes/nusantara/nusantara.css"
REVI_MARKER="themes/custom/aurora.css"
V="15"
REVI_RELEASE="https://github.com/reviactyl/panel/releases/latest/download/panel.tar.gz"
CRON_FILE="/etc/cron.d/nusantara-theme"
FORCE_REVIACTYL=0

c_ok()   { printf '\033[32m  ok   %s\033[0m\n' "$1"; }
c_info() { printf '\033[36m  ..   %s\033[0m\n' "$1"; }
c_warn() { printf '\033[33m  !    %s\033[0m\n' "$1"; }
c_err()  { printf '\033[31m  x    %s\033[0m\n' "$1"; }

for arg in "$@"; do
  case "$arg" in
    --with-reviactyl) FORCE_REVIACTYL=1 ;;
    --uninstall) ;;
    /*) PANEL_DIR="$arg" ;;
  esac
done

find_aurora() {
  for c in "$SRC/aurora.css" "$SRC/../aurora.css" "$SRC/../../panel-theme/aurora.css"; do
    [[ -f "$c" ]] && { echo "$c"; return 0; }
  done
  return 1
}

is_reviactyl() {
  [[ -f "$PANEL_DIR/app/Filament/Pages/Designify.php" ]] \
    || grep -qi '"name": *"reviactyl' "$PANEL_DIR/composer.json" 2>/dev/null \
    || [[ -d "$PANEL_DIR/app/Services/Updates" && -f "$PANEL_DIR/app/Filament/Pages/SoftwareUpdates.php" ]]
}

# ---------------------------------------------------------------- reviactyl ---
install_reviactyl() {
  c_warn "Panel ini kelihatannya Pterodactyl biasa, belum Reviactyl."
  c_warn "Tema Nusantara butuh base Reviactyl (aurora + Designify)."
  echo
  echo "  Paket Reviactyl bakal dipasang di: $PANEL_DIR"
  echo "  File .env, database, dan public/themes tetap disimpan. Tetap lanjut?"
  echo

  local answer="${NZ_AUTO_REVIACTYL:-}"
  if [[ -z "$answer" ]]; then
    if [[ -t 0 ]]; then
      read -r -p "  Lanjut pasang Reviactyl? [Y/n] " answer
      answer="${answer:-y}"
    else
      answer="n"
    fi
  fi
  if [[ ! "$answer" =~ ^[Yy]$ ]]; then
    c_err "Dibatalin. Pasang Reviactyl dulu, atau jalanin: sudo bash install.sh --with-reviactyl"
    exit 2
  fi

  command -v curl >/dev/null || { c_err "curl belum ada, install dulu."; exit 1; }
  command -v tar  >/dev/null || { c_err "tar belum ada, install dulu."; exit 1; }

  local tmp backup
  tmp="$(mktemp -d)"
  backup="/root/nusantara-reviactyl-backup-$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$backup"

  c_info "backup .env + tema ke $backup"
  [[ -f "$PANEL_DIR/.env" ]] && cp -a "$PANEL_DIR/.env" "$backup/.env"
  [[ -d "$PANEL_DIR/public/themes" ]] && cp -a "$PANEL_DIR/public/themes" "$backup/themes"
  [[ -d "$PANEL_DIR/storage" ]] || mkdir -p "$PANEL_DIR/storage"

  c_info "unduh Reviactyl terbaru"
  if ! curl -fsSL -o "$tmp/panel.tar.gz" "$REVI_RELEASE"; then
    c_err "gagal unduh $REVI_RELEASE"
    rm -rf "$tmp"
    exit 1
  fi

  c_info "ekstrak paket"
  mkdir -p "$tmp/panel"
  tar -xzf "$tmp/panel.tar.gz" -C "$tmp/panel"

  c_info "pasang file panel (config, app, resources, routes, vendor kalau ada)"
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

  if command -v composer >/dev/null && [[ ! -d "$PANEL_DIR/vendor" ]]; then
    c_info "composer install"
    (cd "$PANEL_DIR" && composer install --no-dev --no-interaction --prefer-dist) || c_warn "composer install gagal, cek manual"
  fi

  if [[ -f "$PANEL_DIR/artisan" ]]; then
    c_info "migrasi database"
    (cd "$PANEL_DIR" && php artisan migrate --force --no-interaction) || c_warn "migrasi gagal, cek manual"
  fi

  rm -rf "$tmp"
  c_ok "Reviactyl kepasang. Backup lama ada di $backup"
}

# --------------------------------------------------------------- uninstall ---
if [[ "${1:-}" == "--uninstall" ]]; then
  PANEL_DIR="${2:-/var/www/pterodactyl}"
  BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
  if [[ -f "$BLADE.bak-nusantara" ]]; then
    cp -a "$BLADE.bak-nusantara" "$BLADE"; c_ok "wrapper dibalikin dari backup"
  elif [[ -f "$BLADE" ]]; then
    sed -i "\#$MARKER#d; \#$REVI_MARKER#d; \#themes/nusantara/gaul.js#d; \#themes/nusantara/workspace.js#d; \#themes/nusantara/update-panel.js#d; \#themes/nusantara/dev-editor#d" "$BLADE"
    c_ok "baris tema dibuang dari wrapper"
  fi
  rm -f "$CRON_FILE" 2>/dev/null || true
  rm -f "$PANEL_DIR/public/themes/custom/aurora.css"
  if [[ -d "$PANEL_DIR" ]]; then
    (cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true; php artisan route:clear >/dev/null 2>&1 || true)
  fi
  c_ok "selesai. Folder public/themes/nusantara bisa lu hapus manual."
  exit 0
fi

echo; echo "  NUSANTARA THEME v$V — installer"; echo "  ------------------------------"

[[ -d "$PANEL_DIR" ]] || { c_err "folder panel ga ketemu: $PANEL_DIR"; exit 1; }
[[ -d "$THEME_SRC" ]] || { c_err "folder 'nusantara' ga ada di sebelah install.sh"; exit 1; }
[[ -f "$BLADE" ]]     || { c_err "wrapper.blade.php ga ketemu"; exit 1; }
command -v php >/dev/null || { c_err "php ga ada di PATH"; exit 1; }

# --- 1. base Reviactyl -------------------------------------------------------
if is_reviactyl; then
  c_ok "base Reviactyl kedetek"
else
  install_reviactyl
fi

# --- 2. baseline aurora (kalau belum ada) ------------------------------------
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

# --- 3. aset tema ------------------------------------------------------------
c_info "salin aset tema ke $DEST"
mkdir -p "$DEST"
cp -a "$THEME_SRC/." "$DEST/"
echo "$V" > "$DEST/VERSION"
chown -R www-data:www-data "$DEST" 2>/dev/null || true
chmod -R 775 "$DEST" 2>/dev/null || true
c_ok "aset tema kepasang ($(find "$DEST" -type f | wc -l) berkas)"

# --- 4. Dev Studio + update tema --------------------------------------------
if [[ -f "$DEV_SRC/dev-studio.blade.php" ]]; then
  c_info "pasang Dev Studio + update tema"
  mkdir -p "$PANEL_DIR/resources/views/nusantara" \
           "$PANEL_DIR/app/Http/Controllers/Nusantara" \
           "$PANEL_DIR/app/Services/Nusantara" \
           "$PANEL_DIR/app/Console/Commands/Nusantara"

  cp -a "$DEV_SRC/dev-studio.blade.php" "$PANEL_DIR/resources/views/nusantara/"
  for f in DevStudioController.php ThemePrefsController.php ThemeUpdateController.php; do
    [[ -f "$DEV_SRC/$f" ]] && cp -a "$DEV_SRC/$f" "$PANEL_DIR/app/Http/Controllers/Nusantara/"
  done
  [[ -f "$DEV_SRC/ThemeUpdater.php" ]] && cp -a "$DEV_SRC/ThemeUpdater.php" "$PANEL_DIR/app/Services/Nusantara/"
  [[ -f "$DEV_SRC/AutoUpdateThemeCommand.php" ]] && cp -a "$DEV_SRC/AutoUpdateThemeCommand.php" "$PANEL_DIR/app/Console/Commands/Nusantara/"
  [[ -f "$DEV_SRC/nusantara-routes.php" ]] && cp -a "$DEV_SRC/nusantara-routes.php" "$PANEL_DIR/routes/nusantara.php"

  # updater butuh izin tulis buat nimpa file pas update tema
  chown -R www-data:www-data "$PANEL_DIR/app/Http/Controllers/Nusantara" \
                             "$PANEL_DIR/app/Services/Nusantara" \
                             "$PANEL_DIR/resources/views/nusantara" 2>/dev/null || true
  chmod -R 775 "$PANEL_DIR/app/Http/Controllers/Nusantara" \
               "$PANEL_DIR/app/Services/Nusantara" \
               "$PANEL_DIR/resources/views/nusantara" 2>/dev/null || true
  [[ -f "$PANEL_DIR/routes/nusantara.php" ]] && chown www-data:www-data "$PANEL_DIR/routes/nusantara.php" 2>/dev/null || true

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
  c_ok "Dev Studio + update tema kepasang"
fi

# --- 5b. admin Filament (Reviactyl) -----------------------------------------
patch_admin_provider() {
  local prov="$PANEL_DIR/app/Providers/Filament/AdminPanelProvider.php"
  [[ -f "$prov" ]] || return 0
  if grep -qF '/themes/nusantara/admin.css' "$prov"; then
    python3 "$SRC/tools/patch-admin-assets.py" "$prov" "$V"
  else
    cp -a "$prov" "$prov.bak-nusantara"
    python3 "$SRC/tools/patch-admin-hook.py" "$prov" "$V"
  fi
  chown www-data:www-data "$prov" 2>/dev/null || true
}
patch_admin_provider
c_ok "aset admin (Designify, bahasa, update tema) kepasang"

# --- 5. cron auto update -----------------------------------------------------
if [[ -d /etc/cron.d && -w /etc/cron.d ]]; then
  if cat > "$CRON_FILE" <<EOF
# Tema Nusantara — auto update (bisa dimatiin dari admin: Software Update)
*/30 * * * * www-data cd $PANEL_DIR && php artisan nusantara:auto-update >> /var/log/nusantara-update.log 2>&1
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

# --- 6. wrapper --------------------------------------------------------------
ASSETS_OLD='nusantara.css'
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

# updater jalan sebagai www-data, jadi wrapper harus bisa ditulis biar
# aset baru (dev-editor.js dll) bisa nempel sendiri pas auto update
chown www-data:www-data "$BLADE" 2>/dev/null || true

c_info "bersihkan cache"
(cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true; php artisan route:clear >/dev/null 2>&1 || true; php artisan config:clear >/dev/null 2>&1 || true)
c_ok "cache dibersihkan"

cat <<EOF

  Selesai. Tema Nusantara v$V terpasang.
    tema       : $DEST
    wrapper    : $BLADE
    auto update: $CRON_FILE (bisa dimatiin dari admin > Software Update)
    undo       : sudo bash install.sh --uninstall

  Buka panel lalu hard-refresh (Ctrl+Shift+R).
EOF
