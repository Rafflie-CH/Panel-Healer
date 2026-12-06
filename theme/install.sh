#!/usr/bin/env bash
# ============================================================================
#  NUSANTARA THEME — installer panel Pterodactyl/Reviactyl
#  Pakai:
#    sudo bash install.sh              # panel /var/www/pterodactyl
#    sudo bash install.sh /path/panel  # panel lokasi lain
#    sudo bash install.sh --uninstall  # lepas tema
# ============================================================================
set -euo pipefail

PANEL_DIR="${1:-/var/www/pterodactyl}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
THEME_SRC="$SRC/nusantara"
DEST="$PANEL_DIR/public/themes/nusantara"
BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
BASE_ROUTES="$PANEL_DIR/routes/base.php"
MARKER="themes/nusantara/nusantara.css"
V="12"
REVI_MARKER="themes/custom/aurora.css"

c_ok()   { printf '\033[32m  ✓ %s\033[0m\n' "$1"; }
c_info() { printf '\033[36m  → %s\033[0m\n' "$1"; }
c_err()  { printf '\033[31m  ✗ %s\033[0m\n' "$1"; }

find_aurora() {
  for c in "$SRC/aurora.css" "$SRC/../aurora.css" "$SRC/../../panel-theme/aurora.css"; do
    [[ -f "$c" ]] && { echo "$c"; return 0; }
  done
  return 1
}

if [[ "${1:-}" == "--uninstall" ]]; then
  PANEL_DIR="/var/www/pterodactyl"
  BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
  if [[ -f "$BLADE.bak-nusantara" ]]; then
    cp -a "$BLADE.bak-nusantara" "$BLADE"; c_ok "wrapper dikembalikan dari backup"
  elif [[ -f "$BLADE" ]]; then
    sed -i "\#$MARKER#d; \#$REVI_MARKER#d" "$BLADE"; c_ok "baris tema dihapus dari wrapper"
  fi
  rm -f "$PANEL_DIR/public/themes/custom/aurora.css"
  (cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true)
  c_ok "selesai. Hapus public/themes/nusantara manual kalau perlu."
  exit 0
fi

echo; echo "  NUSANTARA THEME — installer"; echo "  ---------------------------"

[[ -d "$PANEL_DIR" ]] || { c_err "folder panel tidak ditemukan: $PANEL_DIR"; exit 1; }
[[ -d "$THEME_SRC" ]] || { c_err "folder 'nusantara' tidak ada di sebelah install.sh"; exit 1; }
[[ -f "$BLADE" ]]     || { c_err "wrapper.blade.php tidak ditemukan"; exit 1; }
command -v php >/dev/null || { c_err "php tidak ditemukan di PATH"; exit 1; }

# --- baseline Reviactyl (aurora.css): kalau panel belum punya tema apa pun ---
AURORA="$(find_aurora || true)"
mkdir -p "$PANEL_DIR/public/themes/custom"
if [[ -n "${AURORA:-}" ]]; then
  c_info "pasang baseline Reviactyl (aurora.css)"
  install -m 0644 "$AURORA" "$PANEL_DIR/public/themes/custom/aurora.css"
  if grep -qF "$REVI_MARKER" "$BLADE"; then
    sed -i "s|$REVI_MARKER?v=[0-9]*|$REVI_MARKER?v=1|" "$BLADE"
  else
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
  c_ok "baseline Reviactyl siap"
else
  c_info "aurora.css tidak ada di paket — lewati baseline (panel mungkin sudah punya tema)"
fi

# --- aset tema ---
c_info "menyalin aset tema ke $DEST"
mkdir -p "$DEST"
cp -a "$THEME_SRC/." "$DEST/"
chown -R www-data:www-data "$DEST" 2>/dev/null || true
c_ok "aset tema terpasang ($(find "$DEST" -type f | wc -l) berkas)"

# --- Dev Studio + preferensi tema ---
if [[ -f "$SRC/dev-studio/dev-studio.blade.php" ]]; then
  c_info "pasang Dev Studio"
  mkdir -p "$PANEL_DIR/resources/views/nusantara" "$PANEL_DIR/app/Http/Controllers/Nusantara"
  cp -a "$SRC/dev-studio/dev-studio.blade.php" "$PANEL_DIR/resources/views/nusantara/"
  if [[ -f "$SRC/dev-studio/DevStudioController.php" ]]; then cp -a "$SRC/dev-studio/DevStudioController.php" "$PANEL_DIR/app/Http/Controllers/Nusantara/"; fi
  if [[ -f "$SRC/dev-studio/ThemePrefsController.php" ]]; then cp -a "$SRC/dev-studio/ThemePrefsController.php" "$PANEL_DIR/app/Http/Controllers/Nusantara/"; fi
  if [[ -f "$SRC/dev-studio/nusantara-routes.php" ]]; then cp -a "$SRC/dev-studio/nusantara-routes.php" "$PANEL_DIR/routes/nusantara.php"; fi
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
  c_ok "Dev Studio + preferensi tema terpasang"
fi

# --- sisipkan aset ke wrapper ---
if grep -qF "$MARKER" "$BLADE"; then
  sed -i "s|nusantara.css?v=[0-9]*|nusantara.css?v=$V|; s|glass.css?v=[0-9]*|glass.css?v=$V|; s|toolkit.css?v=[0-9]*|toolkit.css?v=$V|; s|toolkit.js?v=[0-9]*|toolkit.js?v=$V|; s|nusantara.js?v=[0-9]*|nusantara.js?v=$V|" "$BLADE"
  c_ok "wrapper sudah memuat tema, versi aset diperbarui (v$V)"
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
) % (v, v, v, v, v)
if "</head>" in s:
    s = s.replace("</head>", tag + "</head>", 1)
else:
    sys.exit("[nusantara] tidak menemukan </head> di wrapper")
io.open(p, "w", encoding="utf-8").write(s)
print("[nusantara] aset disisipkan ke wrapper")
PY
  c_ok "wrapper dipatch (backup: wrapper.blade.php.bak-nusantara)"
fi

c_info "bersihkan cache"
(cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true; php artisan route:clear >/dev/null 2>&1 || true)
c_ok "cache dibersihkan"

cat <<EOF

  Selesai. Tema Nusantara v$V terpasang.
    tema    : $DEST
    wrapper : $BLADE
    undo    : sudo bash install.sh --uninstall

  Buka panel lalu hard-refresh (Ctrl+Shift+R).
EOF
