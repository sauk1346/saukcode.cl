# =============================================================================
# 02 · Políticas heredadas: sin acceso público y con clave del cliente
# Remedia: «La base de datos y el almacén de objetos aceptan tráfico desde
# internet [...]»; H5 (datos de tarjeta alcanzables). Requerimiento 4.
# Ítems: SE:06 (red), SE:07 (cifrado), SE:01 (línea base).
# NIST SP 800-53 Rev. 5: SC-7 (protección de límites), SC-28 (información en reposo),
# CM-7 (funcionalidad mínima).
#
# PROBADO EN AZURE (laboratorio, 28-11-2026): las dos reglas de almacenamiento se
# desplegaron en una suscripción de estudiante; Azure rechazó una cuenta pública y
# otra sin CMK, y aceptó una que cumplía ambas (EV-LAB-AZ-01 a 03). Las reglas de
# Azure SQL y Service Bus siguen el mismo patrón, pero NO se probaron.
#
# Despliegue en AndesPay: primero efecto «audit» para medir los recursos actuales
# que no cumplen; luego «deny» (E3.1). La única excepción es el borde público de
# pagos (Front Door), que no es un servicio de datos y no está en el alcance.
# =============================================================================

locals {
  # Servicio de datos → alias de su propiedad de acceso público.
  sin_acceso_publico = {
    almacenamiento = { tipo = "Microsoft.Storage/storageAccounts", campo = "Microsoft.Storage/storageAccounts/publicNetworkAccess" }
    sql            = { tipo = "Microsoft.Sql/servers", campo = "Microsoft.Sql/servers/publicNetworkAccess" }
    service_bus    = { tipo = "Microsoft.ServiceBus/namespaces", campo = "Microsoft.ServiceBus/namespaces/publicNetworkAccess" }
  }
}

resource "azurerm_policy_definition" "sin_acceso_publico" {
  for_each            = local.sin_acceso_publico
  name                = "andespay-sin-publico-${each.key}"
  display_name        = "AndesPay · Denegar acceso público (${each.key})"
  policy_type         = "Custom"
  mode                = "Indexed"
  management_group_id = azurerm_management_group.andespay.id
  parameters = jsonencode({
    efecto = { type = "String", allowedValues = ["Audit", "Deny", "Disabled"], defaultValue = "Audit" }
  })
  policy_rule = jsonencode({
    if = {
      allOf = [
        { field = "type", equals = each.value.tipo },
        # Si la propiedad falta, Azure la trata como habilitada: «notEquals» atrapa ambos casos.
        { field = each.value.campo, notEquals = "Disabled" }
      ]
    }
    then = { effect = "[parameters('efecto')]" }
  })
}

resource "azurerm_policy_definition" "cmk_almacenamiento" {
  name                = "andespay-cmk-almacenamiento"
  display_name        = "AndesPay · Exigir clave del cliente en almacenamiento"
  policy_type         = "Custom"
  mode                = "Indexed"
  management_group_id = azurerm_management_group.andespay.id
  parameters = jsonencode({
    efecto = { type = "String", allowedValues = ["Audit", "Deny", "Disabled"], defaultValue = "Audit" }
  })
  policy_rule = jsonencode({
    if = {
      allOf = [
        { field = "type", equals = "Microsoft.Storage/storageAccounts" },
        { field = "Microsoft.Storage/storageAccounts/encryption.keySource", notEquals = "Microsoft.Keyvault" }
      ]
    }
    then = { effect = "[parameters('efecto')]" }
  })
}

# Iniciativa: agrupa las reglas para asignarlas y revisarlas como una sola línea base.
resource "azurerm_policy_set_definition" "linea_base_datos" {
  name                = "andespay-linea-base-datos"
  display_name        = "AndesPay · Línea base de protección de datos"
  policy_type         = "Custom"
  management_group_id = azurerm_management_group.andespay.id
  parameters = jsonencode({
    efecto = { type = "String", allowedValues = ["Audit", "Deny", "Disabled"], defaultValue = "Audit" }
  })

  dynamic "policy_definition_reference" {
    for_each = azurerm_policy_definition.sin_acceso_publico
    content {
      policy_definition_id = policy_definition_reference.value.id
      reference_id         = "sin-publico-${policy_definition_reference.key}"
      parameter_values     = jsonencode({ efecto = { value = "[parameters('efecto')]" } })
    }
  }

  policy_definition_reference {
    policy_definition_id = azurerm_policy_definition.cmk_almacenamiento.id
    reference_id         = "cmk-almacenamiento"
    parameter_values     = jsonencode({ efecto = { value = "[parameters('efecto')]" } })
  }
}

# Asignación en la RAÍZ de AndesPay: la heredan los tres grupos y sus suscripciones.
resource "azurerm_management_group_policy_assignment" "linea_base_datos" {
  name                 = "andespay-linea-base"
  display_name         = "AndesPay · Línea base de protección de datos"
  management_group_id  = azurerm_management_group.andespay.id
  policy_definition_id = azurerm_policy_set_definition.linea_base_datos.id
  parameters           = jsonencode({ efecto = { value = "Deny" } }) # tras la etapa «Audit»

  non_compliance_message {
    content = "AndesPay: los servicios de datos no admiten acceso público y el almacenamiento exige clave del cliente (SE:06, SE:07)."
  }
}
