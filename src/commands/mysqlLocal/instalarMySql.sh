#!/usr/bin/env bash
set -euo pipefail

sistema="$(uname -s)"

ejecutar_con_privilegios() {
  if [ "$(id -u)" -eq 0 ]; then "$@"; else sudo "$@"; fi
}

case "$sistema" in
  Linux)
    if ! command -v apt-get >/dev/null 2>&1; then
      echo "Este script soporta distribuciones con apt (Ubuntu, Debian, WSL2 con Ubuntu). Instalar MySQL 8 con el gestor de paquetes de su distribucion." >&2
      exit 1
    fi
    ejecutar_con_privilegios apt-get update
    DEBIAN_FRONTEND=noninteractive ejecutar_con_privilegios apt-get install -y mysql-server mysql-client
    ;;
  Darwin)
    if ! command -v brew >/dev/null 2>&1; then
      echo "Instalar Homebrew desde https://brew.sh y volver a ejecutar este script." >&2
      exit 1
    fi
    brew install mysql@8.0
    ;;
  *)
    echo "Sistema no soportado por este script: $sistema. En Windows instalar MySQL Community Server 8.0 con el instalador oficial (ver docs/instalacionLocal.md) o usar WSL2." >&2
    exit 1
    ;;
esac

mysql --version
