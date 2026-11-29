# =============================================================================
# AndesPay · Nube principal (Azure) en código · Pieza E5
# Gobierno heredado, identidades de carga y monitoreo de la evidencia.
#
# Validado con `terraform validate`. Una parte (las políticas de 02 y la
# identidad administrada de 03) se desplegó y probó en una suscripción de
# estudiante: ../../laboratorio/azure/ (EV-LAB-AZ-01 a 05). Lo demás no se
# desplegó (D-13). Identificadores ficticios.
# =============================================================================
terraform {
  required_version = ">= 1.9"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  subscription_id                 = var.suscripciones.produccion
  resource_provider_registrations = "none"
  features {}
}

variable "tenant_id" {
  type    = string
  default = "a1b2c3d4-0000-4000-8000-0000000a0d01"
}

# Las tres suscripciones que ya existen (caso) y la de auditoría que se propone (E3.1).
variable "suscripciones" {
  type = map(string)
  default = {
    produccion    = "00000000-0000-4000-8000-0000000000a1"
    preproduccion = "00000000-0000-4000-8000-0000000000a2"
    laboratorio   = "00000000-0000-4000-8000-0000000000a3"
    auditoria     = "00000000-0000-4000-8000-0000000000a4"
  }
}

variable "ubicacion" {
  description = "Supuesto: Chile Central; el caso no informa regiones."
  type        = string
  default     = "chilecentral"
}

variable "emisor_oidc_aks" {
  description = "Emisor OIDC del clúster AKS de producción (identidad de carga de la API)."
  type        = string
  default     = "https://chilecentral.oic.prod-aks.azure.com/a1b2c3d4-0000-4000-8000-0000000a0d01/11111111-0000-4000-8000-000000000001/"
}

variable "repositorio_ci" {
  description = "Supuesto: el CI/CD admite OIDC (E4.3). Se modela con GitHub Actions."
  type        = string
  default     = "andespay/plataforma-pagos"
}

variable "correo_seguridad" {
  type    = string
  default = "seguridad@andespay.example"
}

variable "cuentas_emergencia" {
  description = "Identificadores de objeto de las dos cuentas de emergencia (entra/01_grupos.tf)."
  type        = list(string)
  default     = ["e0000000-0000-4000-8000-0000000000e1", "e0000000-0000-4000-8000-0000000000e2"]
}

resource "azurerm_resource_group" "seguridad" {
  provider = azurerm
  name     = "rg-andespay-seguridad"
  location = var.ubicacion
}
