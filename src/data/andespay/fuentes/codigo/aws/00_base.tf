# =============================================================================
# AndesPay · Nube secundaria (AWS) en código · Pieza E5 y entregable del caso
# «Política de confianza del rol en la nube secundaria [...] en código».
#
# Dos cuentas (decisión D-10):
#   - conciliación: Lambda, bucket de intercambio con el banco, rol federado;
#   - auditoría: originales de CloudTrail con Object Lock; solo Seguridad la administra.
#
# Validado con `terraform validate` (ver ../validar.sh). No desplegado: no hay
# cuenta de AWS (D-13). Los identificadores son ficticios y están en
# federacion.auto.tfvars.json, que también lee la prueba ../pruebas/federacion.py.
# =============================================================================
terraform {
  required_version = ">= 1.9"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

variable "region" {
  description = "Región de AWS. Supuesto: São Paulo (sa-east-1), la más cercana a Chile; el caso no la informa."
  type        = string
  default     = "sa-east-1"
}

variable "tenant_id" {
  description = "Inquilino de Microsoft Entra ID de AndesPay (emisor de los tokens)."
  type        = string
}

variable "audiencia" {
  description = "Audiencia dedicada a AWS: URI de la aplicación registrada en Entra ID (entra/04_aplicacion_aws.tf)."
  type        = string
}

variable "sujeto_conciliacion" {
  description = "Claim «sub» del token: identificador de la identidad administrada del trabajador de conciliación (azure/03_identidades.tf)."
  type        = string
}

variable "cuenta_banco" {
  description = "Cuenta de AWS del cliente bancario que entrega los archivos de respaldo."
  type        = string
}

variable "rol_banco" {
  description = "Nombre del rol del banco autorizado a entregar archivos."
  type        = string
}

variable "rol_auditoria_arn" {
  description = "Rol que Terraform asume en la cuenta de auditoría (solo Seguridad puede asumirlo)."
  type        = string
}

variable "vpc_id" {
  description = "VPC de conciliación, conectada por VPN con la red virtual de Azure."
  type        = string
}

variable "subredes_privadas" {
  description = "Subredes privadas de la VPC (una por zona de disponibilidad)."
  type        = list(string)
}

variable "tablas_de_rutas" {
  description = "Tablas de rutas privadas de la VPC (para el punto de enlace gateway de Lambda)."
  type        = list(string)
}

# Cuenta de conciliación.
provider "aws" {
  region = var.region
  default_tags {
    tags = { proyecto = "andespay", ambiente = "produccion", gestionado_por = "terraform" }
  }
}

# Cuenta de auditoría: Terraform entra asumiendo un rol; nadie de Operaciones
# puede asumirlo (separación de funciones, H6).
provider "aws" {
  alias  = "auditoria"
  region = var.region
  assume_role {
    role_arn     = var.rol_auditoria_arn
    session_name = "terraform-seguridad"
  }
  default_tags {
    tags = { proyecto = "andespay", ambiente = "auditoria", gestionado_por = "terraform" }
  }
}

data "aws_caller_identity" "conciliacion" {}

locals {
  # Emisor de los tokens de identidades administradas (versión 1 de Entra ID).
  # Se verifica en fuentes/aws-azure.md antes de cerrar.
  emisor_host = "sts.windows.net/${var.tenant_id}/"
  emisor_url  = "https://${local.emisor_host}"
}
