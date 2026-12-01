#!/usr/bin/env bash
set -euo pipefail

RAIZ_REPOSITORIO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"

if [ -f "$RAIZ_REPOSITORIO/.env" ]; then
  set -a
  . "$RAIZ_REPOSITORIO/.env"
  set +a
fi

MYSQL_HOST="${MYSQL_HOST:-127.0.0.1}"
MYSQL_PUERTO="${MYSQL_PUERTO:-3306}"
export MYSQL_HOST MYSQL_PUERTO RAIZ_REPOSITORIO
