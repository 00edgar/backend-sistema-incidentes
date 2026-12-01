#!/usr/bin/env bash
set -euo pipefail

. "$(dirname "${BASH_SOURCE[0]}")/cargarEntornoMySql.sh"

: "${MYSQL_USUARIO:?Definir MYSQL_USUARIO en .env}"
: "${MYSQL_CLAVE:?Definir MYSQL_CLAVE en .env}"
: "${MYSQL_BASE_DATOS:?Definir MYSQL_BASE_DATOS en .env}"

validar_identificador() {
  if ! [[ "$2" =~ ^[A-Za-z0-9_]+$ ]]; then
    echo "$1 solo puede contener letras, numeros y guion bajo." >&2
    exit 1
  fi
}

validar_identificador MYSQL_USUARIO "$MYSQL_USUARIO"
validar_identificador MYSQL_BASE_DATOS "$MYSQL_BASE_DATOS"

if [[ "$MYSQL_CLAVE" == *"'"* || "$MYSQL_CLAVE" == *"\\"* ]]; then
  echo "MYSQL_CLAVE no puede contener comillas simples ni diagonales invertidas." >&2
  exit 1
fi

if [ -n "${COMANDO_ADMINISTRADOR_MYSQL:-}" ]; then
  ejecutar_como_administrador() { $COMANDO_ADMINISTRADOR_MYSQL "$@"; }
elif [ "$(id -u)" -eq 0 ]; then
  ejecutar_como_administrador() { env -u MYSQL_HOST mysql -uroot "$@"; }
else
  ejecutar_como_administrador() { sudo env -u MYSQL_HOST mysql "$@"; }
fi

patron_bases_de_prueba="${MYSQL_BASE_DATOS//_/\\_}\\_prueba\\_%"
patron_escapado="${patron_bases_de_prueba//\\/\\\\}"

sentencias="$(sed \
  -e "s/__BASE_DATOS__/$MYSQL_BASE_DATOS/g" \
  -e "s/__USUARIO__/$MYSQL_USUARIO/g" \
  -e "s/__CLAVE__/$MYSQL_CLAVE/g" \
  -e "s/__PATRON_BASES_DE_PRUEBA__/$patron_escapado/g" \
  "$(dirname "${BASH_SOURCE[0]}")/crearBaseDatosYUsuario.sql")"

ejecutar_como_administrador --execute="$sentencias"
echo "Base ${MYSQL_BASE_DATOS} y usuario ${MYSQL_USUARIO} listos."
