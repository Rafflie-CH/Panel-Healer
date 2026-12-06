#!/usr/bin/env bash
# ============================================================================
#  NUSANTARA THEME — auto installer
#  Pasang sekali jalan:
#    sudo bash <(curl -fsSL https://raw.githubusercontent.com/Rafflie-CH/Panel-Healer/main/install.sh)
#  Atau dari clone lokal:
#    sudo bash install.sh [folder-panel]
#  Lepas tema:
#    sudo bash install.sh --uninstall
# ============================================================================
set -euo pipefail
REPO="${NUSANTARA_REPO:-Rafflie-CH/Panel-Healer}"
BRANCH="${NUSANTARA_BRANCH:-main}"
PANEL="${1:-/var/www/pterodactyl}"

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" 2>/dev/null && pwd || echo /nonexistent)"
if [[ -d "$HERE/theme/nusantara" ]]; then
  exec bash "$HERE/theme/install.sh" "$PANEL"
fi

[[ "$PANEL" == "--uninstall" ]] && exec bash <(curl -fsSL "https://raw.githubusercontent.com/$REPO/$BRANCH/theme/install.sh") --uninstall

command -v curl >/dev/null || { echo "curl belum ada: apt install -y curl"; exit 1; }
command -v tar  >/dev/null || { echo "tar belum ada: apt install -y tar"; exit 1; }

echo "  Mengunduh paket tema Nusantara ($REPO@$BRANCH)..."
TMP="$(mktemp -d)"
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH" | tar -xz -C "$TMP"
ROOT="$(find "$TMP" -maxdepth 1 -mindepth 1 -type d | head -1)"
[[ -d "$ROOT/theme/nusantara" ]] || { echo "  ✗ paket tema tidak ditemukan di unduhan"; rm -rf "$TMP"; exit 1; }
bash "$ROOT/theme/install.sh" "$PANEL"
rc=$?
rm -rf "$TMP"
exit $rc
