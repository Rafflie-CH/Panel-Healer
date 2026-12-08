#!/usr/bin/env bash
# ============================================================================
#  NUSANTARA THEME — auto installer
#
#  Pasang sekali jalan:
#    sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/Rafflie-CH/Panel-Healer/main/install.sh)"
#
#  Opsi lain:
#    sudo bash install.sh --help        bantuan lengkap
#    sudo bash install.sh --fresh       VPS masih kosong: pasang Reviactyl dulu
#    sudo bash install.sh --uninstall   lepas tema
# ============================================================================
set -euo pipefail
REPO="${NUSANTARA_REPO:-Rafflie-CH/Panel-Healer}"
BRANCH="${NUSANTARA_BRANCH:-main}"

PANEL=""
FLAGS=()
# `bash -c "<script>" --flag` bikin flag nempel di $0, jadi diangkat ke argumen
[[ "${0:-}" == --* ]] && set -- "$0" "$@"
ARGS=("$@")
i=0
while [[ "$i" -lt "${#ARGS[@]}" ]]; do
  arg="${ARGS[$i]}"
  case "$arg" in
    -h|--help)
      cat <<EOF
  NUSANTARA THEME — installer panel Pterodactyl/Reviactyl

  Pasang (panel sudah ada):
    sudo bash install.sh

  Panel di lokasi lain:
    sudo bash install.sh --panel /path/panel

  VPS masih kosong (belum ada panel sama sekali):
    sudo bash install.sh --fresh

  Lepas tema (Reviactyl tetap):
    sudo bash install.sh --uninstall

  Lepas tema + balik ke Pterodactyl murni (riset tampilan):
    sudo bash install.sh --uninstall --reviactyl

  Ekstensi subdomain / proxy:
    sudo bash install.sh --with-extensions
    sudo bash install.sh --extension /path/ekstensi.rext

  Opsi lain: --with-reviactyl, --no-reviactyl, -y
  Installer otomatis cek base panel; kalau belum Reviactyl, base-nya dipasang dulu.
EOF
      exit 0 ;;
    --panel|--dir) PANEL="${ARGS[$((i+1))]:-}"; FLAGS+=("--panel" "$PANEL"); i=$((i+2)); continue ;;
    --extension) FLAGS+=("--extension" "${ARGS[$((i+1))]:-}"); i=$((i+2)); continue ;;
    -*) FLAGS+=("$arg") ;;
    *) PANEL="$arg" ;;
  esac
  i=$((i+1))
done

HERE="$(cd "$(dirname "${BASH_SOURCE[0]:-}")" 2>/dev/null && pwd || echo /nonexistent)"
if [[ -d "$HERE/theme/nusantara" ]]; then
  exec bash "$HERE/theme/install.sh" "${FLAGS[@]+"${FLAGS[@]}"}" ${PANEL:+"$PANEL"}
fi

command -v curl >/dev/null || { echo "  x curl belum ada: apt install -y curl"; exit 1; }
command -v tar  >/dev/null || { echo "  x tar belum ada: apt install -y tar"; exit 1; }

echo
echo "  NUSANTARA THEME — installer"
echo "  ---------------------------"
echo "  Mengunduh paket tema ($REPO@$BRANCH)..."
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH" | tar -xz -C "$TMP"
ROOT="$(find "$TMP" -maxdepth 1 -mindepth 1 -type d | head -1)"
if [[ ! -d "$ROOT/theme/nusantara" ]]; then
  echo "  x paket tema ga ketemu di unduhan, coba lagi nanti"
  exit 1
fi

# help cepat sebelum install (ditampilkan juga oleh theme/install.sh)
bash "$ROOT/theme/install.sh" "${FLAGS[@]+"${FLAGS[@]}"}" ${PANEL:+"$PANEL"}
