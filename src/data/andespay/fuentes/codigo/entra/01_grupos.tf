# =============================================================================
# 01 · Grupos por función: el acceso se da al grupo, nunca a la persona
# Remedia: H2 (14 propietarios permanentes). Ítem: SE:05.
# NIST SP 800-53 Rev. 5: AC-2 (gestión de cuentas), AC-5 (separación de funciones),
# AC-6 (mínimo privilegio).
#
# Los grupos con privilegio se activan por PIM (03); nadie es miembro permanente.
# La matriz completa por identidad y ambiente está en la pieza E5 del informe.
# =============================================================================

locals {
  grupos = {
    # Privilegiados: solo membresía elegible por PIM (03).
    "prod-operacion-plataforma" = "Operación de AKS, Service Bus y red en producción. Elegible, 2 h."
    "prod-administracion-datos" = "Administración de Azure SQL y almacén de tokens en producción. Elegible, 2 h."
    "prod-soporte-proveedores"  = "Soporte de proveedores externos (B2B) en producción. Elegible, 2 h, vigencia contractual."
    # Sin privilegio de escritura en producción.
    "seguridad-auditoria"    = "Revisión de registros y alertas; administra la suscripción de auditoría. Sin escritura en producción."
    "aprobadores-privilegio" = "Aprueban activaciones de PIM. No pueden aprobar sus propias solicitudes."
    "desarrollo"             = "Escritura en preproducción y laboratorio; lectura de métricas en producción, sin datos."
    "custodios-emergencia"   = "Custodian las llaves de las cuentas de emergencia. No son administradores habituales."
  }
}

resource "azuread_group" "funcion" {
  for_each         = local.grupos
  display_name     = "andespay-${each.key}"
  description      = each.value
  security_enabled = true
  # Necesario para usar el grupo en PIM y asignarle roles privilegiados.
  assignable_to_role = startswith(each.key, "prod-")
}

# Cuentas de emergencia: grupo propio para excluirlas solo de las políticas que
# bloquean (Microsoft recomienda un grupo dedicado) y para la alerta de uso.
resource "azuread_group" "emergencia" {
  display_name     = "andespay-cuentas-emergencia"
  description      = "Dos cuentas solo en la nube. Todo inicio de sesión dispara una alerta crítica (azure/04)."
  security_enabled = true
  members          = var.cuentas_emergencia
}
