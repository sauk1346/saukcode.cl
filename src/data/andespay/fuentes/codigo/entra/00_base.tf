# =============================================================================
# AndesPay · Identidad de las personas en Microsoft Entra ID (código) · Pieza E5
# Entra ID es el punto de decisión de política (PDP) para las personas: decide
# quién entra, con qué prueba de identidad y con qué privilegio temporal.
#
# Validado con `terraform validate`. NO desplegado: exige administrar un
# directorio con Entra ID P2 (PIM y acceso condicional por riesgo); la cuenta de
# estudiante no lo permite (D-13). Identificadores ficticios.
# =============================================================================
terraform {
  required_version = ">= 1.9"
  required_providers {
    azuread = {
      source  = "hashicorp/azuread"
      version = "~> 3.0"
    }
  }
}

provider "azuread" {
  tenant_id = "a1b2c3d4-0000-4000-8000-0000000a0d01"
}

variable "cuentas_emergencia" {
  description = <<-EOT
    Las DOS cuentas de emergencia (D-11): solo en la nube (@andespay.onmicrosoft.com),
    sin licencia ni buzón, con passkey FIDO2 distinta de la de los administradores.
    Se crean a mano porque la llave física se registra en persona; aquí se usan sus IDs.
  EOT
  type        = list(string)
  default     = ["e0000000-0000-4000-8000-0000000000e1", "e0000000-0000-4000-8000-0000000000e2"]
}

variable "identidad_conciliacion_principal_id" {
  description = "Service principal de la identidad administrada del trabajador de conciliación (azure/03_identidades.tf)."
  type        = string
  default     = "5c0f1a2b-0000-4000-8000-00000000c011"
}

locals {
  # Fortalezas de autenticación integradas de Entra ID (identificadores fijos de Microsoft).
  mfa_resistente_phishing = "/policies/authenticationStrengthPolicies/00000000-0000-0000-0000-000000000004"
}
