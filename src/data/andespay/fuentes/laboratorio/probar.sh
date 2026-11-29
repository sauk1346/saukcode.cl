#!/usr/bin/env bash
# Pruebas del laboratorio Azure (Caso 1, AndesPay). Requiere haber ejecutado
# `terraform apply` y tener la sesión de az iniciada.
#
# Cada prueba deja un archivo de evidencia EV-LAB-AZ-0N.txt con: fecha, objetivo,
# comando, resultado esperado, resultado observado y conclusión. Solo se enmascara
# el identificador de la suscripción.
#
# Uso: ./probar.sh            (todas las pruebas)
#      ./probar.sh 1          (solo la prueba 1)
set -uo pipefail
cd "$(dirname "$0")"
TF="../../../0-comun/herramientas/bin/terraform"
EV="evidencia"; mkdir -p "$EV"
SUB=$(az account show --query id -o tsv)
USR=$(az account show --query user.name -o tsv)
RG=$($TF output -raw grupo_de_recursos)
ID_ID=$($TF output -raw identidad_id)
ID_PRINCIPAL=$($TF output -raw identidad_principal_id)
KV_URI=$($TF output -raw key_vault_uri)
CLAVE=$($TF output -raw clave_nombre)
UBIC="chilecentral"
SUF=$(date +%H%M%S)
SOLO="${1:-}"

# Solo se enmascara la suscripción; el correo del integrante se deja visible a propósito
# (evidencia de que el laboratorio se hizo desde la cuenta del estudiante).
enmascarar() { sed -e "s/$SUB/<suscripcion>/g"; }

# evidencia ID OBJETIVO ESPERADO COMANDO...
evidencia() {
  local id="$1" objetivo="$2" esperado="$3"; shift 3
  local salida codigo
  salida=$("$@" 2>&1); codigo=$?
  {
    echo "Evidencia:  $id"
    echo "Fecha:      $(date '+%d-%m-%Y %H:%M:%S %Z')"
    echo "Entorno:    Azure, suscripción Azure for Students, región $UBIC, $(az version --query '"azure-cli"' -o tsv | sed 's/^/Azure CLI /')"
    echo "Objetivo:   $objetivo"
    echo "Esperado:   $esperado"
    echo "Comando:    $*"
    echo "Código de salida: $codigo"
    echo "--- Salida observada ---"
    echo "$salida"
  } | enmascarar > "$EV/$id.txt"
  echo "$id → código $codigo (ver $EV/$id.txt)"
  return 0
}

# 1 · Cuenta pública y sin CMK: deben rechazarla las dos políticas.
if [ -z "$SOLO" ] || [ "$SOLO" = 1 ]; then
evidencia EV-LAB-AZ-01 \
  "Requerimiento 4: impedir un recurso de datos con acceso público y sin CMK" \
  "RequestDisallowedByPolicy, citando las dos asignaciones de AndesPay" \
  az storage account create -n "stpublica$SUF" -g "$RG" -l "$UBIC" --sku Standard_LRS --kind StorageV2 \
     --public-network-access Enabled
fi

# 2 · Cuenta privada pero sin CMK: debe rechazarla solo la regla de cifrado.
if [ -z "$SOLO" ] || [ "$SOLO" = 2 ]; then
evidencia EV-LAB-AZ-02 \
  "Requerimiento 4: impedir un recurso de datos sin cifrado con clave del cliente" \
  "RequestDisallowedByPolicy, citando solo la asignación andespay-exigir-cmk" \
  az storage account create -n "stsincmk$SUF" -g "$RG" -l "$UBIC" --sku Standard_LRS --kind StorageV2 \
     --public-network-access Disabled
fi

# 3 · Cuenta privada y con CMK usando la identidad administrada: debe crearse.
#     Después se elimina para no dejar recursos.
if [ -z "$SOLO" ] || [ "$SOLO" = 3 ]; then
evidencia EV-LAB-AZ-03 \
  "Requerimiento 4 (prueba positiva): un recurso que cumple ambas reglas sí se despliega" \
  "Creación exitosa; publicNetworkAccess = Disabled y keySource = Microsoft.Keyvault" \
  az storage account create -n "stcumple$SUF" -g "$RG" -l "$UBIC" --sku Standard_LRS --kind StorageV2 \
     --public-network-access Disabled --min-tls-version TLS1_2 --allow-blob-public-access false \
     --identity-type UserAssigned --user-identity-id "$ID_ID" \
     --encryption-key-source Microsoft.Keyvault --encryption-key-vault "$KV_URI" \
     --encryption-key-name "$CLAVE" --key-vault-user-identity-id "$ID_ID" \
     --query "{nombre:name, accesoPublico:publicNetworkAccess, tlsMinimo:minimumTlsVersion, origenClave:encryption.keySource, almacenClaves:encryption.keyVaultProperties.keyVaultUri, identidad:encryption.encryptionIdentity.encryptionUserAssignedIdentity}"
az storage account delete -n "stcumple$SUF" -g "$RG" --yes >/dev/null 2>&1 && echo "   (cuenta de prueba eliminada)"
fi

# 4 · Privilegio mínimo de la identidad administrada: un solo rol, un solo recurso.
if [ -z "$SOLO" ] || [ "$SOLO" = 4 ]; then
evidencia EV-LAB-AZ-04 \
  "Entregable del caso: identidad administrada del lado primario con privilegio mínimo" \
  "Una sola asignación: Key Vault Crypto Service Encryption User sobre el almacén de claves" \
  az role assignment list --assignee "$ID_PRINCIPAL" --all \
     --query "[].{rol:roleDefinitionName, alcance:scope}" -o table
fi

# 5 · Registro de actividad: los rechazos quedan registrados (insumo de auditoría).
if [ -z "$SOLO" ] || [ "$SOLO" = 5 ]; then
evidencia EV-LAB-AZ-05 \
  "Trazabilidad (SE:10): cada intento rechazado queda en el registro de actividad de Azure" \
  "Eventos Microsoft.Authorization/policies/deny/action de las pruebas 1 y 2, con quién y cuándo" \
  az monitor activity-log list -g "$RG" --offset 2h \
     --query "[?operationName.value=='Microsoft.Authorization/policies/deny/action'].{fecha:eventTimestamp, operacion:operationName.value, quien:caller, recurso:resourceId, estado:status.value}" -o table
fi
