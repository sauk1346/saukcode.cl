# =============================================================================
# Requerimiento 4: políticas que impiden desplegar recursos con acceso público o
# sin CMK. Hallazgo de partida: «La base de datos y el almacén de objetos aceptan
# tráfico desde internet [...] No hay puntos de enlace privados».
#
# Se usan definiciones propias (y no las integradas) para que la regla completa
# quede a la vista en el código y se pueda explicar línea por línea en la defensa.
# Efecto «deny»: Azure rechaza la creación o modificación antes de que el recurso
# exista. En AndesPay, primero se asignan en modo «audit» para medir el impacto
# sobre los recursos actuales y después se pasan a «deny» (E3.1 del informe).
#
# El laboratorio aplica las reglas a cuentas de almacenamiento como recurso
# representativo. En el diseño completo, la regla de acceso público cubre también Azure SQL
# y Service Bus (codigo/azure/02_politicas.tf); la de CMK, solo almacenamiento.
# =============================================================================

# Regla 1 · SE:06 (red): una cuenta de almacenamiento debe tener deshabilitado el
# acceso desde la red pública. Si la propiedad falta, Azure la trata como
# habilitada; por eso se compara con «notEquals Disabled», que también atrapa el
# valor ausente.
resource "azurerm_policy_definition" "denegar_acceso_publico" {
  name         = "andespay-denegar-almacenamiento-publico"
  display_name = "AndesPay · Denegar cuentas de almacenamiento con acceso público"
  description  = "Requerimiento 4 del Caso 1. Exige publicNetworkAccess = Disabled."
  policy_type  = "Custom"
  mode         = "Indexed"
  metadata     = jsonencode({ category = "AndesPay", version = "1.0.0" })

  policy_rule = jsonencode({
    if = {
      allOf = [
        { field = "type", equals = "Microsoft.Storage/storageAccounts" },
        { field = "Microsoft.Storage/storageAccounts/publicNetworkAccess", notEquals = "Disabled" }
      ]
    }
    then = { effect = "deny" }
  })
}

# Regla 2 · SE:07 (cifrado): el cifrado en reposo debe usar una clave del cliente
# guardada en Key Vault (keySource = Microsoft.Keyvault) y no la clave que
# administra Microsoft (Microsoft.Storage).
resource "azurerm_policy_definition" "exigir_cmk" {
  name         = "andespay-exigir-cmk-almacenamiento"
  display_name = "AndesPay · Exigir clave administrada por el cliente en almacenamiento"
  description  = "Requerimiento 4 del Caso 1. Exige encryption.keySource = Microsoft.Keyvault."
  policy_type  = "Custom"
  mode         = "Indexed"
  metadata     = jsonencode({ category = "AndesPay", version = "1.0.0" })

  policy_rule = jsonencode({
    if = {
      allOf = [
        { field = "type", equals = "Microsoft.Storage/storageAccounts" },
        { field = "Microsoft.Storage/storageAccounts/encryption.keySource", notEquals = "Microsoft.Keyvault" }
      ]
    }
    then = { effect = "deny" }
  })
}

# Asignación en el nivel más alto disponible (la suscripción). Todo grupo de
# recursos la hereda: así funcionan las «políticas heredadas» que pide el caso.
resource "azurerm_subscription_policy_assignment" "denegar_acceso_publico" {
  name                 = "andespay-sin-acceso-publico"
  display_name         = "AndesPay · Sin acceso público a datos"
  subscription_id      = "/subscriptions/${var.subscription_id}"
  policy_definition_id = azurerm_policy_definition.denegar_acceso_publico.id

  non_compliance_message {
    content = "AndesPay (SE:06): las cuentas de almacenamiento deben tener deshabilitado el acceso público."
  }
}

resource "azurerm_subscription_policy_assignment" "exigir_cmk" {
  name                 = "andespay-exigir-cmk"
  display_name         = "AndesPay · Cifrado con clave del cliente"
  subscription_id      = "/subscriptions/${var.subscription_id}"
  policy_definition_id = azurerm_policy_definition.exigir_cmk.id

  non_compliance_message {
    content = "AndesPay (SE:07): las cuentas de almacenamiento deben cifrarse con una clave administrada por el cliente."
  }
}
