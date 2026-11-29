#!/usr/bin/env bash
# Elimina todo lo que creó el laboratorio y comprueba que no quedó nada.
# El almacén de claves queda «eliminado temporalmente» 7 días por la protección
# contra purga (exigencia de Azure para usar CMK); en ese estado no tiene costo.
set -euo pipefail
cd "$(dirname "$0")"
TF="../../../0-comun/herramientas/bin/terraform"
SUB=$(az account show --query id -o tsv)
$TF destroy -auto-approve -input=false -no-color -var "subscription_id=$SUB" | tail -3
echo "Recursos que quedan en la suscripción:"
az resource list -o table
echo "Asignaciones de políticas de AndesPay que quedan:"
az policy assignment list --query "[?starts_with(name,'andespay')].name" -o tsv
