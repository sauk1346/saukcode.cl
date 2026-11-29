# =============================================================================
# 03 · Identidades de carga: sin contraseñas ni claves guardadas
# Remedia: H1 (clave entre nubes en la configuración y en tres pipelines) y H4
# (svc_deploy compartida, interactiva y sin trazabilidad). Requerimiento 1.
# Ítems: SE:05 (identidad), SE:09 (secretos), SE:02 (desarrollo seguro).
# NIST SP 800-53 Rev. 5: IA-2 (identificación única), IA-9 (servicios),
# AC-6 (mínimo privilegio), AU-10 (no repudio: cada despliegue tiene su identidad).
#
# Entregable del caso: «definición de la identidad administrada del lado primario,
# en código». La identidad del trabajador de conciliación se desplegó en el
# laboratorio con un solo rol sobre un solo recurso (EV-LAB-AZ-04).
# =============================================================================

resource "azurerm_resource_group" "conciliacion" {
  name     = "rg-andespay-conciliacion-prod"
  location = var.ubicacion
}

# Trabajador de conciliación: la ÚNICA identidad que puede pedir un token para la
# audiencia de AWS (entra/04_aplicacion_aws.tf exige asignación de rol). Su
# identificador es el «sub» que exige la política de confianza en AWS.
resource "azurerm_user_assigned_identity" "conciliacion" {
  name                = "id-andespay-conciliacion-prod"
  resource_group_name = azurerm_resource_group.conciliacion.name
  location            = var.ubicacion
}

# API de autorización en AKS: identidad de carga ligada a una cuenta de servicio de
# Kubernetes concreta. Otro pod del clúster no puede usarla.
resource "azurerm_user_assigned_identity" "api_autorizacion" {
  name                = "id-andespay-api-autorizacion-prod"
  resource_group_name = azurerm_resource_group.conciliacion.name
  location            = var.ubicacion
}

resource "azurerm_federated_identity_credential" "api_autorizacion" {
  name      = "aks-api-autorizacion"
  parent_id = azurerm_user_assigned_identity.api_autorizacion.id
  audience  = ["api://AzureADTokenExchange"]
  issuer    = var.emisor_oidc_aks
  subject   = "system:serviceaccount:pagos:api-autorizacion"
}

# Pipelines: una identidad por ambiente, en reemplazo de svc_deploy. La credencial
# federada solo acepta tokens del repositorio y del ambiente indicados; en
# producción, el ambiente exige aprobación de otra persona antes de desplegar.
locals {
  ambientes_pipeline = ["produccion", "preproduccion", "laboratorio"]
}

resource "azurerm_user_assigned_identity" "pipeline" {
  for_each            = toset(local.ambientes_pipeline)
  name                = "id-andespay-pipeline-${each.key}"
  resource_group_name = azurerm_resource_group.conciliacion.name
  location            = var.ubicacion
}

resource "azurerm_federated_identity_credential" "pipeline" {
  for_each  = toset(local.ambientes_pipeline)
  name      = "github-${each.key}"
  parent_id = azurerm_user_assigned_identity.pipeline[each.key].id
  audience  = ["api://AzureADTokenExchange"]
  issuer    = "https://token.actions.githubusercontent.com"
  subject   = "repo:${var.repositorio_ci}:environment:${each.key}"
}

# El pipeline de producción solo puede desplegar en el clúster (no es Propietario
# de nada). Supuesto: el clúster usa RBAC de Azure para Kubernetes.
variable "aks_produccion_id" {
  type    = string
  default = "/subscriptions/00000000-0000-4000-8000-0000000000a1/resourceGroups/rg-andespay-pagos-prod/providers/Microsoft.ContainerService/managedClusters/aks-andespay-prod"
}

resource "azurerm_role_assignment" "pipeline_produccion_despliega" {
  scope                = var.aks_produccion_id
  role_definition_name = "Azure Kubernetes Service RBAC Writer"
  principal_id         = azurerm_user_assigned_identity.pipeline["produccion"].principal_id
}

output "conciliacion_principal_id" {
  description = "Va en aws/federacion.auto.tfvars.json como sujeto_conciliacion."
  value       = azurerm_user_assigned_identity.conciliacion.principal_id
}
