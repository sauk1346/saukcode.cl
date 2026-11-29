#!/usr/bin/env bash
# Valida las políticas en código del Caso 1 y guarda la prueba de validación
# (lista de admisibilidad, punto 9). Cuatro capas, sin cuentas en la nube:
#   1. terraform fmt y validate de los módulos aws, azure, entra (y antes);
#   2. Checkov: el estado actual («antes») debe fallar y el diseño debe pasar;
#   3. prueba de la federación con tokens firmados (pruebas/federacion.py);
#   4. (la auditoría se ejecuta aparte: ../auditoria/ejecutar.sh).
# La primera vez necesita internet para bajar los proveedores y las herramientas;
# después funciona sin conexión.
set -uo pipefail
cd "$(dirname "$0")"
TF="$(pwd)/../herramientas/bin/terraform"                       # carpeta del grupo (3-desarrollo/)
[ -x "$TF" ] || TF="$(pwd)/../../0-comun/herramientas/bin/terraform"  # eval02/
[ -x "$TF" ] || TF="terraform"
CHECKOV="uv run -q --with checkov checkov"

{
  echo "Prueba de validación de las políticas en código · Caso 1, AndesPay"
  echo "Fecha: $(date '+%d-%m-%Y %H:%M')"
  "$TF" version | head -1
  echo
  echo "=== Capa 1 · Validación de esquema contra los proveedores oficiales"
  for modulo in aws azure entra antes; do
    echo
    echo "== Módulo $modulo ($(ls $modulo/*.tf | wc -l) archivos, $(cat $modulo/*.tf | wc -l) líneas)"
    ( cd "$modulo"
      [ -d .terraform ] || "$TF" init -input=false -no-color > /dev/null
      "$TF" version | grep provider
      echo "\$ terraform fmt -check"
      "$TF" fmt -check && echo "Formato correcto."
      echo "\$ terraform validate"
      "$TF" validate -no-color )
  done

  echo
  echo "=== Capa 2 · Análisis estático de seguridad (Checkov $($CHECKOV --version 2>/dev/null))"
  echo "Esperado: el estado actual falla controles; el diseño no falla ninguno."
  echo "Las excepciones del diseño están justificadas en el código (#checkov:skip)."
  printf "\n%-8s %10s %9s %9s\n" "Módulo" "Aprobados" "Fallidos" "Omitidos"
  for modulo in antes aws azure; do
    $CHECKOV -d "$modulo" --framework terraform --quiet --compact -o json 2>/dev/null \
      | jq -r --arg m "$modulo" 'if type=="array" then .[0] else . end | .summary
          | "\($m)\t\(.passed)\t\(.failed)\t\(.skipped)"' \
      | awk -F'\t' '{printf "%-8s %10s %9s %9s\n", $1, $2, $3, $4}'
  done
  echo "(entra: Checkov no tiene controles para el proveedor azuread; se cubre con la capa 1.)"
  echo
  echo "Controles que falla el estado actual y que corresponden a hallazgos del caso:"
  $CHECKOV -d antes --framework terraform --quiet --compact -o json 2>/dev/null \
    | jq -r 'if type=="array" then .[0] else . end | .results.failed_checks[]
        | "  \(.check_id)  \(.resource)  \(.check_name)"' \
    | grep -E 'aws_iam_user|aws_iam_access_key|aws_s3_bucket\.|mssql_server|storage_account|log_analytics|key_vault\.|cloudtrail' | sort -u
  echo
  echo "Excepciones justificadas del diseño:"
  grep -rhoE '#checkov:skip=[A-Z0-9_]+:.*' aws azure | sed 's/#checkov:skip=/  /' | sort -u

  echo
  echo "=== Capa 3 · Prueba de la federación Azure → AWS"
  ( cd pruebas && uv run -q --with pyjwt --with cryptography python -I federacion.py )
} 2>&1 | tee validacion.txt
