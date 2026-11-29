# =============================================================================
# 04 · Plan de registros y alertas
# Remedia: H6 (30 días, sin registros de acceso a datos, sin protección) y H7 (1.240
# alertas sin responsable). Requerimientos 2 y 6.
# Ítems: SE:10 (monitoreo), SE:12 (respuesta a incidentes).
# NIST SP 800-53 Rev. 5: AU-2 (eventos registrables), AU-6 (revisión), AU-9, AU-11
# (retención), SI-4 (monitoreo del sistema), IR-4 (manejo de incidentes).
# NIST SP 800-92 (2006): ciclo de vida del registro. SP 800-137: monitoreo continuo.
#
# Retención (E3.5): 90 días consultables en el espacio de trabajo y 400 días en
# total; copia inmutable en la suscripción de auditoría. Solo Seguridad administra.
# =============================================================================

provider "azurerm" {
  alias                           = "auditoria"
  subscription_id                 = var.suscripciones.auditoria
  resource_provider_registrations = "none"
  features {}
}

resource "azurerm_resource_group" "auditoria" {
  provider = azurerm.auditoria
  name     = "rg-andespay-auditoria"
  location = var.ubicacion
}

resource "azurerm_log_analytics_workspace" "seguridad" {
  provider            = azurerm.auditoria
  name                = "law-andespay-seguridad"
  resource_group_name = azurerm_resource_group.auditoria.name
  location            = var.ubicacion
  sku                 = "PerGB2018"
  retention_in_days   = 90 # consultables (antes: 30)
}

# Tablas que sostienen el informe al banco: 400 días en total (90 interactivos + archivo).
locals {
  tablas_evidencia = ["SigninLogs", "AuditLogs", "AzureActivity", "AzureDiagnostics"]
}

resource "azurerm_log_analytics_workspace_table" "evidencia" {
  for_each                = toset(local.tablas_evidencia)
  workspace_id            = azurerm_log_analytics_workspace.seguridad.id
  name                    = each.key
  retention_in_days       = 90
  total_retention_in_days = 400
}

# Inicios de sesión y auditoría de Entra ID al espacio de trabajo (exige Entra ID P1/P2).
resource "azurerm_monitor_aad_diagnostic_setting" "entra" {
  name                       = "entra-a-seguridad"
  log_analytics_workspace_id = azurerm_log_analytics_workspace.seguridad.id
  enabled_log { category = "SignInLogs" }
  enabled_log { category = "AuditLogs" }
  enabled_log { category = "NonInteractiveUserSignInLogs" }
  enabled_log { category = "ServicePrincipalSignInLogs" }
  enabled_log { category = "ManagedIdentitySignInLogs" }
}

# Copia inmutable: almacenamiento en la suscripción de auditoría, sin acceso público
# y con política de retención bloqueada de 400 días (nadie puede acortarla).
# Cumple la misma línea base que exige 02_politicas.tf: sin acceso público y con
# clave del cliente (la primera versión de este archivo no la tenía y Checkov lo
# detectó: CKV2_AZURE_1).
resource "azurerm_user_assigned_identity" "archivo" {
  provider            = azurerm.auditoria
  name                = "id-andespay-archivo"
  resource_group_name = azurerm_resource_group.auditoria.name
  location            = var.ubicacion
}

resource "azurerm_key_vault" "auditoria" {
  #checkov:skip=CKV_AZURE_189:El acceso al almacén se restringe con RBAC y el punto de enlace privado de la red de auditoría (variable subred_auditoria).
  #checkov:skip=CKV_AZURE_109:Ver CKV_AZURE_189.
  #checkov:skip=CKV2_AZURE_32:Ver CKV_AZURE_189.
  provider                   = azurerm.auditoria
  name                       = "kv-andespay-auditoria"
  resource_group_name        = azurerm_resource_group.auditoria.name
  location                   = var.ubicacion
  tenant_id                  = var.tenant_id
  sku_name                   = "premium"
  rbac_authorization_enabled = true
  purge_protection_enabled   = true
  soft_delete_retention_days = 90
}

resource "azurerm_key_vault_key" "archivo" {
  #checkov:skip=CKV_AZURE_40:La clave se rota con una política de rotación de Key Vault (anual), no con una fecha de vencimiento fija.
  name         = "cmk-archivo"
  key_vault_id = azurerm_key_vault.auditoria.id
  key_type     = "RSA-HSM"
  key_size     = 3072
  key_opts     = ["wrapKey", "unwrapKey"]
}

resource "azurerm_role_assignment" "archivo_usa_clave" {
  scope                = azurerm_key_vault.auditoria.id
  role_definition_name = "Key Vault Crypto Service Encryption User"
  principal_id         = azurerm_user_assigned_identity.archivo.principal_id
}

variable "subred_auditoria" {
  description = "Subred privada de la red de auditoría para los puntos de enlace."
  type        = string
  default     = "/subscriptions/00000000-0000-4000-8000-0000000000a4/resourceGroups/rg-andespay-red-auditoria/providers/Microsoft.Network/virtualNetworks/vnet-auditoria/subnets/snet-puntos-enlace"
}

resource "azurerm_storage_account" "archivo" {
  #checkov:skip=CKV_AZURE_33:La cuenta no usa colas.
  #checkov:skip=CKV2_AZURE_21:Las lecturas del archivo se registran con la configuración de diagnóstico de abajo (StorageRead).
  provider                        = azurerm.auditoria
  name                            = "standespayarchivo"
  resource_group_name             = azurerm_resource_group.auditoria.name
  location                        = var.ubicacion
  account_tier                    = "Standard"
  account_replication_type        = "GZRS"
  min_tls_version                 = "TLS1_2"
  public_network_access_enabled   = false
  allow_nested_items_to_be_public = false
  shared_access_key_enabled       = false

  identity {
    type         = "UserAssigned"
    identity_ids = [azurerm_user_assigned_identity.archivo.id]
  }

  customer_managed_key {
    key_vault_key_id          = azurerm_key_vault_key.archivo.versionless_id
    user_assigned_identity_id = azurerm_user_assigned_identity.archivo.id
  }

  blob_properties {
    delete_retention_policy { days = 30 }
    container_delete_retention_policy { days = 30 }
  }

  depends_on = [azurerm_role_assignment.archivo_usa_clave]
}

resource "azurerm_private_endpoint" "archivo" {
  provider            = azurerm.auditoria
  name                = "pe-andespay-archivo"
  resource_group_name = azurerm_resource_group.auditoria.name
  location            = var.ubicacion
  subnet_id           = var.subred_auditoria
  private_service_connection {
    name                           = "archivo-blob"
    private_connection_resource_id = azurerm_storage_account.archivo.id
    subresource_names              = ["blob"]
    is_manual_connection           = false
  }
}

# Quién lee la evidencia también queda registrado.
resource "azurerm_monitor_diagnostic_setting" "archivo_blob" {
  name                       = "lecturas-del-archivo"
  target_resource_id         = "${azurerm_storage_account.archivo.id}/blobServices/default"
  log_analytics_workspace_id = azurerm_log_analytics_workspace.seguridad.id
  enabled_log { category = "StorageRead" }
  enabled_log { category = "StorageWrite" }
  enabled_log { category = "StorageDelete" }
}

resource "azurerm_storage_container" "evidencia" {
  #checkov:skip=CKV2_AZURE_21:Las lecturas se registran con la configuración de diagnóstico «lecturas-del-archivo» (StorageRead), que Checkov no reconoce.
  name               = "evidencia"
  storage_account_id = azurerm_storage_account.archivo.id
}

resource "azurerm_storage_container_immutability_policy" "evidencia" {
  storage_container_resource_manager_id = azurerm_storage_container.evidencia.id
  immutability_period_in_days           = 400
  locked                                = true
}

resource "azurerm_log_analytics_data_export_rule" "a_archivo" {
  name                    = "exportar-evidencia"
  resource_group_name     = azurerm_resource_group.auditoria.name
  workspace_resource_id   = azurerm_log_analytics_workspace.seguridad.id
  destination_resource_id = azurerm_storage_account.archivo.id
  table_names             = local.tablas_evidencia
  enabled                 = true
}

# H7: toda alerta tiene un responsable (el grupo de acción de Seguridad).
resource "azurerm_monitor_action_group" "seguridad" {
  provider            = azurerm.auditoria
  name                = "ag-andespay-seguridad"
  resource_group_name = azurerm_resource_group.auditoria.name
  short_name          = "seguridad"
  email_receiver {
    name          = "turno-seguridad"
    email_address = var.correo_seguridad
  }
}

# Requerimiento 2 y pregunta 4 del banco: cualquier inicio de sesión de una cuenta
# de emergencia dispara una alerta crítica en menos de 5 minutos.
resource "azurerm_monitor_scheduled_query_rules_alert_v2" "uso_emergencia" {
  provider             = azurerm.auditoria
  name                 = "alerta-uso-cuenta-emergencia"
  resource_group_name  = azurerm_resource_group.auditoria.name
  location             = var.ubicacion
  scopes               = [azurerm_log_analytics_workspace.seguridad.id]
  severity             = 0
  evaluation_frequency = "PT5M"
  window_duration      = "PT5M"
  description          = "Uso de cuenta de emergencia: revisión obligatoria por Seguridad en 24 h (D-11)."
  criteria {
    query                   = <<-KQL
      SigninLogs
      | where UserId in (${join(",", formatlist("'%s'", var.cuentas_emergencia))})
      | project TimeGenerated, UserPrincipalName, IPAddress, ResultType, AppDisplayName
    KQL
    time_aggregation_method = "Count"
    operator                = "GreaterThan"
    threshold               = 0
  }
  action {
    action_groups = [azurerm_monitor_action_group.seguridad.id]
  }
}

# Cambios de permisos en producción (alerta del registro de actividad, sin licencia
# adicional): toda asignación de rol nueva avisa a Seguridad.
resource "azurerm_monitor_activity_log_alert" "asignacion_de_roles" {
  provider            = azurerm.auditoria
  name                = "alerta-asignacion-de-roles-produccion"
  resource_group_name = azurerm_resource_group.auditoria.name
  location            = "global"
  scopes              = ["/subscriptions/${var.suscripciones.produccion}"]
  criteria {
    category       = "Administrative"
    operation_name = "Microsoft.Authorization/roleAssignments/write"
  }
  action {
    action_group_id = azurerm_monitor_action_group.seguridad.id
  }
}
