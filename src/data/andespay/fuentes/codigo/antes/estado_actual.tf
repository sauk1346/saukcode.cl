# =============================================================================
# ESTADO ACTUAL de AndesPay escrito como código (NO es el diseño; NO se despliega)
#
# Reproduce los hechos del caso para que un escáner independiente (Checkov) los
# detecte, y comparar con el diseño (../aws, ../azure). Cada recurso cita el hecho
# del enunciado o el hallazgo que representa. Identificadores ficticios.
# =============================================================================
terraform {
  required_providers {
    aws     = { source = "hashicorp/aws", version = "~> 6.0" }
    azurerm = { source = "hashicorp/azurerm", version = "~> 4.0" }
  }
}

provider "aws" { region = "sa-east-1" }
provider "azurerm" {
  subscription_id                 = "00000000-0000-4000-8000-0000000000a1"
  resource_provider_registrations = "none"
  features {}
}

# H1 · Usuario IAM con clave de larga duración (creada en 2023) y permisos
# equivalentes a administrador sobre el bucket de conciliación.
resource "aws_iam_user" "integracion_azure" {
  name = "integracion-azure"
}

resource "aws_iam_access_key" "integracion_azure" {
  user = aws_iam_user.integracion_azure.name
}

resource "aws_iam_user_policy" "integracion_azure" {
  name = "admin-bucket"
  user = aws_iam_user.integracion_azure.name
  policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "s3:*", Resource = "*" }]
  })
}

# «El almacén de objetos acepta tráfico desde internet»: sin bloqueo de acceso
# público, sin cifrado con clave propia, sin versionado ni registro de accesos.
resource "aws_s3_bucket" "conciliacion" {
  bucket = "andespay-conciliacion"
}

# H6 · Sin registro de eventos de datos ni validación de integridad.
resource "aws_cloudtrail" "plataforma" {
  name           = "plataforma"
  s3_bucket_name = aws_s3_bucket.conciliacion.id
}

# «La base de datos [...] acepta tráfico desde internet con reglas de firewall por
# rango de IP» y «registros de acceso a datos no habilitados».
resource "azurerm_mssql_server" "transacciones" {
  name                          = "sql-andespay-prod"
  resource_group_name           = "rg-andespay-prod"
  location                      = "chilecentral"
  version                       = "12.0"
  administrator_login           = "sqladmin"
  administrator_login_password  = var.clave_sql
  public_network_access_enabled = true
  minimum_tls_version           = "1.2"
}

variable "clave_sql" {
  type      = string
  sensitive = true
  default   = "no-es-una-clave-real"
}

resource "azurerm_mssql_firewall_rule" "rango_oficina" {
  name             = "oficina"
  server_id        = azurerm_mssql_server.transacciones.id
  start_ip_address = "200.0.0.0"
  end_ip_address   = "200.0.255.255"
}

# Almacenamiento con acceso público y sin clave del cliente.
resource "azurerm_storage_account" "datos" {
  name                          = "standespaydatos"
  resource_group_name           = "rg-andespay-prod"
  location                      = "chilecentral"
  account_tier                  = "Standard"
  account_replication_type      = "LRS"
  public_network_access_enabled = true
}

# H6 · Un solo espacio de trabajo con 30 días de retención.
resource "azurerm_log_analytics_workspace" "plataforma" {
  name                = "law-andespay"
  resource_group_name = "rg-andespay-prod"
  location            = "chilecentral"
  sku                 = "PerGB2018"
  retention_in_days   = 30
}

# Secretos «en variables de entorno del pipeline»; el almacén existe pero casi vacío
# y sin protección contra purga.
resource "azurerm_key_vault" "secretos" {
  name                     = "kv-andespay-prod"
  resource_group_name      = "rg-andespay-prod"
  location                 = "chilecentral"
  tenant_id                = "a1b2c3d4-0000-4000-8000-0000000a0d01"
  sku_name                 = "standard"
  purge_protection_enabled = false
}

# H2 y H4 · Propietario permanente de la suscripción para la cuenta compartida svc_deploy.
resource "azurerm_role_assignment" "svc_deploy_propietario" {
  scope                = "/subscriptions/00000000-0000-4000-8000-0000000000a1"
  role_definition_name = "Owner"
  principal_id         = "0d000000-0000-4000-8000-0000000000d1"
}
