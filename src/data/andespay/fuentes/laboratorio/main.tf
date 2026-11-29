# =============================================================================
# Laboratorio Azure · Caso 1, AndesPay (TI3V62, Evaluación 2)
#
# Qué es: el subconjunto del diseño que se puede desplegar en la suscripción
# «Azure for Students» del integrante (directorio de INACAP, rol Propietario de
# la suscripción, sin permisos sobre el directorio). Ver decisiones.md, D-13.
#
# Qué demuestra en una nube real:
#   1. Requerimiento 4 del caso: políticas que impiden desplegar recursos con
#      acceso público o sin cifrado con clave administrada por el cliente (CMK).
#      Ítems SE:01 (línea base) y SE:07 (cifrado) del pilar Seguridad.
#   2. Entregable «definición de la identidad administrada del lado primario»:
#      identidad administrada del trabajador de conciliación, con un único rol
#      mínimo sobre un único recurso (privilegio mínimo, SE:05).
#
# Qué NO demuestra (exige administrar el directorio, que es de INACAP):
#   grupos de administración, PIM, acceso condicional y cuentas de emergencia.
#   En el diseño de AndesPay las políticas se asignan al grupo de administración
#   raíz; aquí se asignan a la suscripción, que es el nivel más alto disponible.
#   El mecanismo de herencia es el mismo: todo grupo de recursos de la
#   suscripción hereda la regla.
#
# Costo esperado: cercano a cero (políticas e identidad gratis; Key Vault
# estándar cobra por operación; sin cuentas de almacenamiento permanentes).
# Limpieza: ./limpiar.sh (terraform destroy).
# =============================================================================

terraform {
  required_version = ">= 1.9"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
    time = {
      source  = "hashicorp/time"
      version = "~> 0.12"
    }
  }
}

variable "subscription_id" {
  description = "Suscripción donde se despliega el laboratorio (se pasa desde laboratorio.sh)."
  type        = string
}

variable "ubicacion" {
  description = "Región. La suscripción solo admite cinco regiones; se usa Chile Central."
  type        = string
  default     = "chilecentral"
}

provider "azurerm" {
  subscription_id = var.subscription_id
  # Los proveedores de recursos se registran antes con az (laboratorio.sh), para
  # no pedir permisos sobre proveedores que el laboratorio no usa.
  resource_provider_registrations = "none"
  features {
    key_vault {
      # Con protección contra purga el almacén no se puede purgar: al destruirlo
      # queda eliminado temporalmente 7 días, sin costo.
      purge_soft_delete_on_destroy = false
    }
  }
}

# Identidad con la que se ejecuta Terraform (el integrante que inició sesión).
data "azurerm_client_config" "actual" {}

locals {
  etiquetas = {
    proyecto   = "andespay-eval02"
    ambiente   = "laboratorio"
    proposito  = "evidencia-requerimiento-4-y-identidad-administrada"
    eliminable = "si"
  }
}

resource "random_string" "sufijo" {
  length  = 5
  upper   = false
  special = false
}

resource "azurerm_resource_group" "laboratorio" {
  name     = "rg-andespay-laboratorio"
  location = var.ubicacion
  tags     = local.etiquetas
}
