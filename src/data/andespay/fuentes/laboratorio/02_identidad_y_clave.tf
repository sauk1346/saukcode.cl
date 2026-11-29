# =============================================================================
# Identidad administrada del trabajador de conciliación y clave del cliente.
#
# Entregable del caso: «definición de la identidad administrada del lado
# primario, en código». En AndesPay esta identidad es la que pide un token a
# Entra ID para obtener credenciales temporales en AWS (requerimiento 1, H1).
# Aquí se demuestra además el privilegio mínimo: la identidad recibe un único rol
# de datos sobre un único almacén de claves, y nada más.
# =============================================================================

# Identidad administrada asignada por el usuario: existe por sí misma, no tiene
# contraseña ni secreto que guardar en pipelines (H1, H4) y se adjunta solo a la
# carga autorizada.
resource "azurerm_user_assigned_identity" "conciliacion" {
  name                = "id-andespay-conciliacion-lab"
  resource_group_name = azurerm_resource_group.laboratorio.name
  location            = azurerm_resource_group.laboratorio.location
  tags                = local.etiquetas
}

# Almacén de claves con autorización por roles (RBAC) y protección contra purga,
# que Azure exige para usar una clave como CMK de almacenamiento.
resource "azurerm_key_vault" "claves" {
  name                       = "kv-andespay-${random_string.sufijo.result}"
  resource_group_name        = azurerm_resource_group.laboratorio.name
  location                   = azurerm_resource_group.laboratorio.location
  tenant_id                  = data.azurerm_client_config.actual.tenant_id
  sku_name                   = "standard"
  rbac_authorization_enabled = true
  purge_protection_enabled   = true
  soft_delete_retention_days = 7
  tags                       = local.etiquetas
}

# Para crear la clave, quien ejecuta Terraform necesita un rol de datos sobre el
# almacén (ser Propietario de la suscripción no da acceso a las claves). Es la
# separación entre plano de gestión y plano de datos.
resource "azurerm_role_assignment" "operador_crea_clave" {
  scope                = azurerm_key_vault.claves.id
  role_definition_name = "Key Vault Crypto Officer"
  principal_id         = data.azurerm_client_config.actual.object_id
}

# Las asignaciones de roles tardan en propagarse; sin esta espera la creación de
# la clave puede fallar con «Forbidden».
resource "time_sleep" "propagacion_rbac" {
  depends_on      = [azurerm_role_assignment.operador_crea_clave]
  create_duration = "90s"
}

resource "azurerm_key_vault_key" "cmk_almacenamiento" {
  name         = "cmk-almacenamiento"
  key_vault_id = azurerm_key_vault.claves.id
  key_type     = "RSA"
  key_size     = 2048
  key_opts     = ["wrapKey", "unwrapKey"]
  depends_on   = [time_sleep.propagacion_rbac]
}

# Privilegio mínimo: la identidad solo puede envolver y desenvolver la clave
# (rol «Key Vault Crypto Service Encryption User»), y solo en este almacén.
# No puede leer secretos, crear claves ni administrar el almacén.
resource "azurerm_role_assignment" "conciliacion_usa_clave" {
  scope                = azurerm_key_vault.claves.id
  role_definition_name = "Key Vault Crypto Service Encryption User"
  principal_id         = azurerm_user_assigned_identity.conciliacion.principal_id
}

output "grupo_de_recursos" { value = azurerm_resource_group.laboratorio.name }
output "identidad_id" { value = azurerm_user_assigned_identity.conciliacion.id }
output "identidad_principal_id" { value = azurerm_user_assigned_identity.conciliacion.principal_id }
output "key_vault_uri" { value = azurerm_key_vault.claves.vault_uri }
output "clave_nombre" { value = azurerm_key_vault_key.cmk_almacenamiento.name }
