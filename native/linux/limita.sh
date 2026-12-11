#!/bin/sh
# limita: ejecuta un comando con límite de memoria y de tiempo.
#   limita [-m MB] [-t SEG] comando args...
# Valores por defecto: 512 MB y 60 segundos. Pensado para la pestaña Linux (Alpine con PRoot).
MEM=512; SEC=60
while [ $# -gt 0 ]; do
  case "$1" in
    -m) MEM="$2"; shift 2 ;;
    -t) SEC="$2"; shift 2 ;;
    --) shift; break ;;
    -*) echo "limita: opción desconocida $1" >&2; exit 2 ;;
    *) break ;;
  esac
done
if [ $# -eq 0 ]; then echo "uso: limita [-m MB] [-t SEG] comando..." >&2; exit 2; fi
case "$MEM$SEC" in *[!0-9]*) echo "limita: -m y -t deben ser números" >&2; exit 2 ;; esac
ulimit -v $((MEM * 1024)) 2>/dev/null || echo "limita: aviso, no se pudo fijar el límite de memoria" >&2
exec timeout -s KILL "$SEC" "$@"
