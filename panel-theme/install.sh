#!/usr/bin/env bash
# ============================================================================
# VYNT PANEL — Aurora theme installer (Reviactyl / Designify)
#
# Usage :
#   sudo bash install.sh                 # panel at /var/www/pterodactyl
#   sudo bash install.sh /path/to/panel  # custom panel dir
#   sudo bash install.sh --uninstall
#
# What it does :
#   1. copies aurora.css -> <panel>/public/themes/custom/aurora.css
#   2. injects one <link> into resources/views/templates/wrapper.blade.php
#      (backup written next to it as .bak-aurora)
#   3. clears the compiled blade cache
# Nothing else is touched. Rollback = --uninstall or restore the .bak file.
# ============================================================================
set -euo pipefail

PANEL_DIR="${1:-/var/www/pterodactyl}"
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CSS_SRC="$SRC_DIR/aurora.css"
DEST_DIR="$PANEL_DIR/public/themes/custom"
DEST_CSS="$DEST_DIR/aurora.css"
BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
MARKER="themes/custom/aurora.css"
LINK_TAG='    <link rel="stylesheet" href="/themes/custom/aurora.css?v=2">'

if [[ "${1:-}" == "--uninstall" ]]; then
  PANEL_DIR="/var/www/pterodactyl"
  BLADE="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
  DEST_CSS="$PANEL_DIR/public/themes/custom/aurora.css"
  [[ -f "$BLADE" ]] && sed -i "\#$MARKER#d" "$BLADE"
  rm -f "$DEST_CSS"
  (cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true)
  echo "[aurora] removed. Reload the panel (Ctrl+F5)."
  exit 0
fi

[[ -d "$PANEL_DIR" ]]          || { echo "[aurora] panel dir not found: $PANEL_DIR"; exit 1; }
[[ -f "$CSS_SRC" ]]            || { echo "[aurora] aurora.css missing next to this script"; exit 1; }
[[ -f "$BLADE" ]]              || { echo "[aurora] wrapper.blade.php not found: $BLADE"; exit 1; }

mkdir -p "$DEST_DIR"
install -m 0644 "$CSS_SRC" "$DEST_CSS"

if grep -qF "$MARKER" "$BLADE"; then
  echo "[aurora] link already present, CSS updated only."
else
  cp -a "$BLADE" "$BLADE.bak-aurora"
  python3 - "$BLADE" "$LINK_TAG" <<'PY'
import sys, io
path, tag = sys.argv[1], sys.argv[2]
src = io.open(path, encoding="utf-8").read()
if "</head>" in src:
    src = src.replace("</head>", tag + "\n</head>", 1)
elif "<head>" in src:
    src = src.replace("<head>", "<head>\n" + tag, 1)
else:
    sys.exit("[aurora] no <head> in wrapper.blade.php")
io.open(path, "w", encoding="utf-8").write(src)
print("[aurora] <link> injected into wrapper.blade.php")
PY
fi

(cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1 || true)

echo
echo "[aurora] done."
echo "  CSS  : $DEST_CSS"
echo "  BLADE: $BLADE  (backup: $BLADE.bak-aurora)"
echo "  Open the panel and hard-refresh: Ctrl+Shift+R"
echo "  Undo : sudo bash install.sh --uninstall"
