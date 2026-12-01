#!/usr/bin/env bash
set -euo pipefail

sistema="$(uname -s)"

ejecutar_con_privilegios() {
  if [ "$(id -u)" -eq 0 ]; then "$@"; else sudo "$@"; fi
}

if [ "$sistema" = "Darwin" ]; then
  brew services start mysql@8.0
elif command -v systemctl >/dev/null 2>&1 && [ -d /run/systemd/system ]; then
  ejecutar_con_privilegios systemctl enable --now mysql
else
  ejecutar_con_privilegios service mysql start
fi

for intento in $(seq 1 30); do
  if mysqladmin --protocol=tcp -h 127.0.0.1 ping >/dev/null 2>&1 || ejecutar_con_privilegios mysqladmin ping >/dev/null 2>&1; then
    echo "MySQL responde."
    exit 0
  fi
  sleep 1
done

echo "MySQL no respondio en 30 segundos. Revisar el registro de errores del servicio." >&2
exit 1
