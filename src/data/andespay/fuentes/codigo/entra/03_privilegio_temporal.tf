# =============================================================================
# 03 · Privilegio temporal con PIM para grupos (requerimiento 2)
# Remedia: H2 (propietario permanente, sin aprobación, vigencia ni revisión).
# Ítem: SE:05. NIST SP 800-53 Rev. 5: AC-2(6) (gestión dinámica de privilegios),
# AC-6(5) (cuentas con privilegios), AC-6(7) (revisión de privilegios), AC-5.
#
# Reglas comunes (E4.2): activación de hasta 2 horas, con justificación, número de
# ticket, MFA y aprobación de otra persona del grupo «aprobadores-privilegio».
# Sin miembros activos permanentes. La elegibilidad vence y obliga a recertificar.
# =============================================================================

locals {
  privilegiados = {
    "prod-operacion-plataforma" = { vigencia_elegible = "P90D" } # recertificación trimestral
    "prod-administracion-datos" = { vigencia_elegible = "P90D" }
    "prod-soporte-proveedores"  = { vigencia_elegible = "P30D" } # proveedores: mensual
  }
}

resource "azuread_group_role_management_policy" "privilegiados" {
  for_each = local.privilegiados
  group_id = azuread_group.funcion[each.key].object_id
  role_id  = "member"

  activation_rules {
    maximum_duration                   = "PT2H"
    require_justification              = true # el motivo queda en la auditoría de PIM
    require_multifactor_authentication = true
    require_ticket_info                = true
    require_approval                   = true
    approval_stage {
      primary_approver {
        object_id = azuread_group.funcion["aprobadores-privilegio"].object_id
        type      = "groupMembers"
      }
    }
  }

  eligible_assignment_rules {
    expiration_required = true
    expire_after        = each.value.vigencia_elegible
  }

  # Una asignación activa (sin activar) solo por excepción, con motivo y por el
  # mínimo que admite PIM (15 días; los valores permitidos son 15, 30, 90, 180, 365).
  active_assignment_rules {
    expiration_required   = true
    expire_after          = "P15D"
    require_justification = true
  }

  notification_rules {
    eligible_activations {
      admin_notifications {
        notification_level    = "All"
        default_recipients    = true
        additional_recipients = ["seguridad@andespay.example"]
      }
    }
  }
}
