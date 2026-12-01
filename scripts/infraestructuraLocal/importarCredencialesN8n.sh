#!/usr/bin/env bash
set -euo pipefail

. "$(dirname "${BASH_SOURCE[0]}")/cargarEntornoN8n.sh"

ARCHIVO_CREDENCIALES="$(mktemp "$CARPETA_DATOS/credencialesN8n.XXXXXX")"
trap 'rm -f "$ARCHIVO_CREDENCIALES"' EXIT
chmod 600 "$ARCHIVO_CREDENCIALES"

node "$CARPETA_SCRIPTS/armarCredencialMySqlN8n.js" > "$ARCHIVO_CREDENCIALES"
"$EJECUTABLE_N8N" import:credentials --input="$ARCHIVO_CREDENCIALES"
echo "Credencial de MySQL importada en n8n a partir de MYSQL_*."
