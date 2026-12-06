#!/usr/bin/env bash
# ============================================================================
#  NUSANTARA THEME — installer untuk panel Pterodactyl/Reviactyl fork
#
#  Pakai:
#    sudo bash install.sh                 # panel default /var/www/pterodactyl
#    sudo bash install.sh /path/panel     # panel di lokasi lain
#    sudo bash install.sh --uninstall     # lepas tema, kembalikan backup
#
#  Yang dilakukan:
#    1. copy public/themes/nusantara/*  -> <panel>/public/themes/nusantara/
#    2. copy view dev-studio + controller + routes (opsional, kalau ada)
#    3. sisipkan <link> CSS/JS tema ke wrapper.blade.php (backup .bak-nusantara)
#    4. php artisan view:clear
#  Tidak menyentuh database, config, firewall, SSH, atau password.
# ============================================================================
set -euo pipefail

PANEL_DIR="${1:-/var/www/pterodactyl}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
THEME_SRC="$SRC/nusantara"
DEST="$PANEL_DIR/public/themes/nusantara"
BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
MARKER="themes/nusantara/nusantara.css"
V="10"

# Reviactyl (aurora) theme source — one level above this installer
REVI_SRC="$(cd "$SRC/.." && pwd)/aurora.css"
REVI_DEST_DIR="$PANEL_DIR/public/themes/custom"
REVI_DEST="$REVI_DEST_DIR/aurora.css"
REVI_MARKER="themes/custom/aurora.css"
REVI_TAG='    <link rel="stylesheet" href="/themes/custom/aurora.css?v=1">'

c_ok()   { printf '\033[32m  ✓ %s\033[0m\n' "$1"; }
c_info() { printf '\033[36m  → %s\033[0m\n' "$1"; }
c_err()  { printf '\033[31m  ✗ %s\033[0m\n' "$1"; }

if [[ "${1:-}" == "--uninstall" ]]; then
  PANEL_DIR="/var/www/pterodactyl"
  BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
  if [[ -f "$BLADE.bak-nusantara" ]]; then
    cp -a "$BLADE.bak-nusantara" "$BLADE"
    c_ok "wrapper.blade.php dikembalikan dari backup"
  else
    [[ -f "$BLADE" ]] && sed -i "\#$MARKER#d" "$BLADE" && c_ok "baris tema dihapus dari wrapper"
  fi
  # hapus tema baseline Reviactyl (aurora) bila ada
  if [[ -f "$REVI_DEST" ]]; then
    rm -f "$REVI_DEST"
    c_ok "hapus tema baseline Reviactyl (aurora)"
  fi
  if [[ -f "$BLADE" ]]; then
    sed -i "\#$REVI_MARKER#d" "$BLADE"
  fi
  (cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true)
  c_ok "selesai. Hapus folder public/themes/nusantara kalau tidak dipakai lagi."
  exit 0
fi

echo
echo "  NUSANTARA THEME — installer"
echo "  ---------------------------"

[[ -d "$PANEL_DIR" ]] || { c_err "folder panel tidak ditemukan: $PANEL_DIR"; exit 1; }
[[ -d "$THEME_SRC" ]] || { c_err "folder 'nusantara' tidak ada di sebelah install.sh"; exit 1; }
[[ -f "$BLADE" ]]     || { c_err "wrapper.blade.php tidak ditemukan"; exit 1; }

command -v php >/dev/null || { c_err "php tidak ditemukan di PATH"; exit 1; }

# --- Reviactyl (aurora) theme (baseline) -----------------------------------
if [[ -f "$REVI_SRC" ]]; then
  c_info "pasang tema dasar Reviactyl (aurora)"
  mkdir -p "$REVI_DEST_DIR"
  install -m 0644 "$REVI_SRC" "$REVI_DEST"
  if grep -qF "$REVI_MARKER" "$BLADE"; then
    sed -i "s|$REVI_MARKER?v=[0-9]*|$REVI_MARKER?v=1|" "$BLADE"
  else
    cp -a "$BLADE" "$BLADE.bak-nusantara"
    python3 - "$BLADE" "$REVI_TAG" <<'PY'
import sys, io
path, tag = sys.argv[1], sys.argv[2]
src = io.open(path, encoding="utf-8").read()
if "</head>" in src:
    src = src.replace("</head>", tag + "\n</head>", 1)
elif "<head>" in src:
    src = src.replace("<head>", "<head>\n" + tag, 1)
else:
    sys.exit("[aurora] tidak menemukan <head> di wrapper")
io.open(path, "w", encoding="utf-8").write(src)
print("[aurora] <link> injected into wrapper.blade.php")
PY
  fi
  c_ok "Reviactyl (aurora) terpasang"
else
  c_err "sumber aurora.css tidak ditemukan ($REVI_SRC)"
  exit 1
fi

c_info "menyalin aset tema ke $DEST"
mkdir -p "$DEST"
cp -a "$THEME_SRC/." "$DEST/"
chown -R www-data:www-data "$DEST" 2>/dev/null || true
c_ok "aset tema terpasang ($(find "$DEST" -type f | wc -l) berkas)"

# --- Dev Studio (opsional) ---------------------------------------------------
if [[ -f "$SRC/dev-studio/dev-studio.blade.php" ]]; then
  mkdir -p "$PANEL_DIR/resources/views/nusantara" \
           "$PANEL_DIR/app/Http/Controllers/Nusantara"
  cp -a "$SRC/dev-studio/dev-studio.blade.php" "$PANEL_DIR/resources/views/nusantara/"
  if [[ -f "$SRC/dev-studio/DevStudioController.php" ]]; then cp -a "$SRC/dev-studio/DevStudioController.php" "$PANEL_DIR/app/Http/Controllers/Nusantara/"; fi
  if [[ -f "$SRC/dev-studio/nusantara-routes.php" ]]; then cp -a "$SRC/dev-studio/nusantara-routes.php" "$PANEL_DIR/routes/nusantara.php"; fi
  BASE_ROUTES="$PANEL_DIR/routes/base.php"
  if [[ -f "$BASE_ROUTES" ]] && ! grep -qF "nusantara.php" "$BASE_ROUTES"; then
    cp -a "$BASE_ROUTES" "$BASE_ROUTES.bak-nusantara"
    python3 - "$BASE_ROUTES" <<'PY'
import io, sys
path = sys.argv[1]
src = io.open(path, encoding="utf-8").read()
req = "require __DIR__.'/nusantara.php';\n"
if "<?php" in src:
    src = src.replace("<?php", "<?php\n" + req, 1)
else:
    sys.exit("[nusantara] tidak menemukan <?php di routes/base.php")
io.open(path, "w", encoding="utf-8").write(src)
print("[nusantara] routes/nusantara.php di-require dari routes/base.php")
PY
  fi
  c_ok "Dev Studio dipasang (view, controller, routes, base.php)"
fi

# --- sisipkan aset ke wrapper ------------------------------------------------
if grep -qF "$MARKER" "$BLADE"; then
  c_info "wrapper sudah memuat tema, versi aset diperbarui"
  sed -i "s|nusantara.css?v=[0-9]*|nusantara.css?v=$V|; s|glass.css?v=[0-9]*|glass.css?v=$V|; s|toolkit.css?v=[0-9]*|toolkit.css?v=$V|; s|toolkit.js?v=[0-9]*|toolkit.js?v=$V|; s|nusantara.js?v=[0-9]*|nusantara.js?v=$V|" "$BLADE"
else
  cp -a "$BLADE" "$BLADE.bak-nusantara"
  python3 - "$BLADE" "$V" <<'PY'
import io, sys
path, v = sys.argv[1], sys.argv[2]
src = io.open(path, encoding="utf-8").read()
tag = (
    '    <link rel="stylesheet" href="/themes/nusantara/nusantara.css?v=%s">\n'
    '    <link rel="stylesheet" href="/themes/nusantara/glass.css?v=%s">\n'
    '    <link rel="stylesheet" href="/themes/nusantara/toolkit.css?v=%s">\n'
    '    <script defer src="/themes/nusantara/nusantara.js?v=%s"></script>\n'
    '    <script defer src="/themes/nusantara/toolkit.js?v=%s"></script>\n'
) % (v, v, v, v, v)
if "</head>" in src:
    src = src.replace("</head>", tag + "</head>", 1)
elif "<head>" in src:
    src = src.replace("<head>", "<head>\n" + tag, 1)
else:
    sys.exit("[nusantara] tidak menemukan <head> di wrapper.blade.php")
io.open(path, "w", encoding="utf-8").write(src)
print("[nusantara] aset disisipkan ke wrapper.blade.php")
PY
  c_ok "wrapper.blade.php dipatch (backup: wrapper.blade.php.bak-nusantara)"
fi

c_info "membersihkan cache view"
(cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true)
c_ok "cache dibersihkan"

cat <<EOF

  Selesai.
    tema   : $DEST
    wrapper: $BLADE
    undo   : sudo bash install.sh --uninstall

  Buka panel lalu hard-refresh (Ctrl+Shift+R).
  Tema default gelap; mode terang & warna aksen diatur dari tombol "Tampilan"
  (Ctrl+Shift+L) atau tombol kanan bawah.
EOF
