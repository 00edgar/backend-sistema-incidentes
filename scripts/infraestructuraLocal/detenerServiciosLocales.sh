#!/usr/bin/env bash
set -euo pipefail

. "$(dirname "${BASH_SOURCE[0]}")/cargarEntornoLocal.sh"

esperar_fin_del_proceso() {
  local pid="$1" intentos=30
  while kill -0 "$pid" 2>/dev/null; do
    intentos=$((intentos - 1))
    if [ "$intentos" -le 0 ]; then
      kill -9 "$pid" 2>/dev/null || true
      return
    fi
    sleep 1
  done
}

for nombre in qdrant n8n; do
  archivo_pid="$CARPETA_PROCESOS/$nombre.pid"
  if [ -f "$archivo_pid" ]; then
    pid="$(cat "$archivo_pid")"
    if kill -0 "$pid" 2>/dev/null; then
      kill "$pid"
      esperar_fin_del_proceso "$pid"
      echo "$nombre detenido (pid $pid)."
    fi
    rm -f "$archivo_pid"
  fi
done
