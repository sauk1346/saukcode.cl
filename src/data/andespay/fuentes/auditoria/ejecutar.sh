#!/usr/bin/env bash
# Genera los datos sintéticos (si faltan) y ejecuta las pruebas de auditoría del Caso 1.
# Cada prueba deja su papel de trabajo en resultados/: consulta, resultado, fecha, versión del
# motor y huella SHA-256 de la consulta y del resultado, para que otro auditor pueda repetirla
# (NIST SP 800-53A Rev. 5, método «probar»).
# Uso: ./ejecutar.sh              ejecuta todo
#      ./ejecutar.sh P-07         ejecuta solo esa prueba y la muestra en pantalla
#      ./ejecutar.sh --regenerar  borra la base y la vuelve a crear
set -euo pipefail
cd "$(dirname "$0")"
DUCK="../herramientas/bin/duckdb"                          # carpeta del grupo (3-desarrollo/)
[ -x "$DUCK" ] || DUCK="../../0-comun/herramientas/bin/duckdb"  # eval02/
[ -x "$DUCK" ] || DUCK="duckdb"
BD="andespay.duckdb"
mkdir -p resultados

if [ "${1:-}" = "--regenerar" ]; then rm -f "$BD" "$BD.wal"; shift || true; fi
if [ ! -f "$BD" ]; then
  echo "== Generando datos sintéticos (12 meses)"
  "$DUCK" -no-agent "$BD" < 01_generar_datos.sql > resultados/00_generacion.txt
fi

VERSION=$("$DUCK" -no-agent --version)
for f in consultas/${1:-}*.sql; do
  id=$(basename "$f" .sql)
  salida="resultados/$id.txt"
  "$DUCK" -no-agent -readonly "$BD" -cmd ".maxwidth 220" -cmd ".maxrows 70" < "$f" > "$salida.cuerpo" 2>&1 \
    || { cat "$salida.cuerpo"; echo "ERROR en $id"; exit 1; }
  if grep -q '^Error\|Binder Error\|Parser Error\|Catalog Error' "$salida.cuerpo"; then cat "$salida.cuerpo"; echo "ERROR en $id"; exit 1; fi
  {
    echo "Papel de trabajo $id"
    echo "Ejecutado: $(date '+%d-%m-%Y %H:%M') · Motor: DuckDB $VERSION · Datos: SINTÉTICOS (01_generar_datos.sql)"
    echo "SHA-256 de la consulta:  $(sha256sum "$f" | cut -d' ' -f1)"
    echo "SHA-256 del resultado:   $(sha256sum "$salida.cuerpo" | cut -d' ' -f1)"
    echo
    cat "$salida.cuerpo"
  } > "$salida"
  rm "$salida.cuerpo"
  if [ -n "${1:-}" ]; then cat "$f"; echo; cat "$salida"; else echo "ok  $id"; fi
done
