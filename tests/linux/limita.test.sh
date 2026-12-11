#!/bin/sh
# sh tests/linux/limita.test.sh — prueba el comando limita (requiere timeout, ulimit y python3 en el sistema)
LIM="$(dirname "$0")/../../native/linux/limita.sh"; F=0
t() { if eval "$2"; then echo "  ok  $1"; else echo "FALLA $1"; F=1; fi; }
t "comando rápido termina con 0" "\"$LIM\" -t 2 true; [ \$? -eq 0 ]"
t "se corta por tiempo (SIGKILL = 137)" "\"$LIM\" -t 1 sleep 5; [ \$? -eq 137 ]"
t "reservar más memoria que el límite falla" "\"$LIM\" -m 100 python3 -c 'x=bytearray(300*1024*1024)' 2>/dev/null; [ \$? -ne 0 ]"
t "dentro del límite de memoria funciona" "\"$LIM\" -m 800 python3 -c 'x=bytearray(50*1024*1024)'; [ \$? -eq 0 ]"
t "opción inválida: código 2" "\"$LIM\" -m abc true 2>/dev/null; [ \$? -eq 2 ]"
t "sin comando: código 2" "\"$LIM\" 2>/dev/null; [ \$? -eq 2 ]"
t "opción desconocida: código 2" "\"$LIM\" -x true 2>/dev/null; [ \$? -eq 2 ]"
[ $F -eq 0 ] && echo "Todas las pruebas superadas" || { echo "HAY FALLAS"; exit 1; }
