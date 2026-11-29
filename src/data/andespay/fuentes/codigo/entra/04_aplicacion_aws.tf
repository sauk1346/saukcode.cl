# =============================================================================
# 04 · Audiencia dedicada a AWS: solo una identidad puede obtener el token
# Remedia: H1. Requerimiento 1: «condiciones de la política de confianza que
# impiden que otra carga asuma el mismo rol». Ítem: SE:05.
# NIST SP 800-53 Rev. 5: AC-3 (aplicación del acceso), IA-9.
#
# Primera barrera, en Entra ID: la aplicación exige asignación de rol, así que solo
# la identidad administrada del trabajador de conciliación puede pedir un token
# para esta audiencia. Segunda barrera, en AWS: la política de confianza exige esa
# misma audiencia y el «sub» de esa identidad (aws/politica-confianza.json.tftpl).
# =============================================================================

resource "azuread_application" "aws_conciliacion" {
  display_name    = "AndesPay AWS conciliacion"
  identifier_uris = ["api://andespay-aws-conciliacion"]

  # Tokens versión 1: emisor https://sts.windows.net/{tenant}/ (el que registra
  # aws/01_federacion.tf) y sin el claim «azp», que STS usaría en lugar de «aud»
  # (fuentes/aws-azure.md, temas 2 y 3).
  api {
    requested_access_token_version = 1
  }

  app_role {
    allowed_member_types = ["Application"]
    description          = "Puede pedir tokens para asumir el rol de conciliación en AWS."
    display_name         = "Conciliacion.AsumirRol"
    id                   = "7d1c3f0a-0000-4000-8000-0000000a0501"
    value                = "Conciliacion.AsumirRol"
    enabled              = true
  }
}

resource "azuread_service_principal" "aws_conciliacion" {
  client_id                    = azuread_application.aws_conciliacion.client_id
  app_role_assignment_required = true # sin asignación, Entra ID no emite el token
}

resource "azuread_app_role_assignment" "conciliacion_puede_pedir_token" {
  app_role_id         = "7d1c3f0a-0000-4000-8000-0000000a0501"
  principal_object_id = var.identidad_conciliacion_principal_id
  resource_object_id  = azuread_service_principal.aws_conciliacion.object_id
}
