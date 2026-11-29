#!/usr/bin/env bash
set -euo pipefail

. "$(dirname "${BASH_SOURCE[0]}")/cargarEntornoN8n.sh"

ARCHIVO_CREDENCIALES="$(mktemp "$CARPETA_DATOS/credencialesN8n.XXXXXX")"
trap 'rm -f "$ARCHIVO_CREDENCIALES"' EXIT
chmod 600 "$ARCHIVO_CREDENCIALES"

node "$CARPETA_SCRIPTS/armarCredencialPostgresN8n.js" > "$ARCHIVO_CREDENCIALES"
"$EJECUTABLE_N8N" import:credentials --input="$ARCHIVO_CREDENCIALES"
echo "Credencial de PostgreSQL importada en n8n a partir de DATABASE_URL."
