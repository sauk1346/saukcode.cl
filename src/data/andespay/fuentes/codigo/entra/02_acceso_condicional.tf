# =============================================================================
# 02 · Acceso condicional por riesgo (requerimiento 3)
# Remedia: H3 (MFA solo para administradores fuera de la red corporativa y
# excepción de proveedores de 11 meses). Ítems: SE:05, SE:08.
# NIST SP 800-207: decisión por sesión con señales de identidad, dispositivo y riesgo.
# NIST SP 800-63B-4: AAL2 como mínimo, con factor resistente al phishing
#   obligatorio para administración, proveedores y datos de pago (E4.1).
# NIST SP 800-53 Rev. 5: IA-2(1), IA-2(2) (multifactor), AC-17 (acceso remoto).
#
# Señales: tipo de cliente, riesgo del inicio de sesión, riesgo del usuario,
# rol administrativo y estado del dispositivo. La ubicación NO exime de MFA.
# Las reglas de riesgo exigen Entra ID P2 (E4.4).
# =============================================================================

# AND-01 · Sin protocolos heredados: no admiten segundo factor.
resource "azuread_conditional_access_policy" "sin_autenticacion_heredada" {
  display_name = "AND-01 Bloquear autenticación heredada"
  state        = "enabled"
  conditions {
    client_app_types = ["exchangeActiveSync", "other"]
    applications { included_applications = ["All"] }
    users {
      included_users  = ["All"]
      excluded_groups = [azuread_group.emergencia.object_id]
    }
  }
  grant_controls {
    operator          = "OR"
    built_in_controls = ["block"]
  }
}

# AND-02 · Riesgo alto de inicio de sesión o de usuario: se bloquea.
resource "azuread_conditional_access_policy" "riesgo_alto" {
  display_name = "AND-02 Bloquear riesgo alto"
  state        = "enabled"
  conditions {
    client_app_types    = ["all"]
    sign_in_risk_levels = ["high"]
    applications { included_applications = ["All"] }
    users {
      included_users  = ["All"]
      excluded_groups = [azuread_group.emergencia.object_id]
    }
  }
  grant_controls {
    operator          = "OR"
    built_in_controls = ["block"]
  }
}

resource "azuread_conditional_access_policy" "usuario_riesgo_alto" {
  display_name = "AND-02b Bloquear usuario con riesgo alto"
  state        = "enabled"
  conditions {
    client_app_types = ["all"]
    user_risk_levels = ["high"]
    applications { included_applications = ["All"] }
    users {
      included_users  = ["All"]
      excluded_groups = [azuread_group.emergencia.object_id]
    }
  }
  grant_controls {
    operator          = "OR"
    built_in_controls = ["block"]
  }
}

# AND-03 · Riesgo medio de inicio de sesión: se exige factor resistente al phishing.
resource "azuread_conditional_access_policy" "riesgo_medio" {
  display_name = "AND-03 Riesgo medio exige factor resistente al phishing"
  state        = "enabled"
  conditions {
    client_app_types    = ["all"]
    sign_in_risk_levels = ["medium"]
    applications { included_applications = ["All"] }
    users {
      included_users  = ["All"]
      excluded_groups = [azuread_group.emergencia.object_id]
    }
  }
  grant_controls {
    operator                          = "AND"
    authentication_strength_policy_id = local.mfa_resistente_phishing
  }
}

# AND-04 · Grupos con privilegio en producción: factor resistente al phishing Y
# equipo administrado y conforme, desde cualquier lugar (antes: solo fuera de la red).
resource "azuread_conditional_access_policy" "privilegiados" {
  display_name = "AND-04 Privilegiados: FIDO2 y equipo conforme"
  state        = "enabled"
  conditions {
    client_app_types = ["all"]
    applications { included_applications = ["All"] }
    users {
      included_groups = [
        azuread_group.funcion["prod-operacion-plataforma"].object_id,
        azuread_group.funcion["prod-administracion-datos"].object_id,
      ]
      excluded_groups = [azuread_group.emergencia.object_id]
    }
  }
  grant_controls {
    operator                          = "AND"
    authentication_strength_policy_id = local.mfa_resistente_phishing
    built_in_controls                 = ["compliantDevice"]
  }
  session_controls {
    sign_in_frequency        = 4
    sign_in_frequency_period = "hours"
  }
}

# AND-05 · Proveedores externos (B2B): se termina la excepción de 11 meses. Se
# autentican con factor resistente al phishing en ESTE directorio; no se confía
# automáticamente en la MFA declarada por su empresa (E4.4).
resource "azuread_conditional_access_policy" "proveedores" {
  display_name = "AND-05 Proveedores: factor resistente al phishing propio"
  state        = "enabled"
  conditions {
    client_app_types = ["all"]
    applications { included_applications = ["All"] }
    users {
      included_guests_or_external_users {
        guest_or_external_user_types = ["b2bCollaborationGuest"]
        external_tenants { membership_kind = "all" }
      }
    }
  }
  grant_controls {
    operator                          = "AND"
    authentication_strength_policy_id = local.mfa_resistente_phishing
  }
  session_controls {
    sign_in_frequency        = 4
    sign_in_frequency_period = "hours"
  }
}

# AND-06 · Las cuentas de emergencia no quedan sin control: siempre FIDO2 y sesión
# de una hora. Se excluyen de las reglas que BLOQUEAN, no de esta.
resource "azuread_conditional_access_policy" "emergencia" {
  display_name = "AND-06 Cuentas de emergencia: solo FIDO2"
  state        = "enabled"
  conditions {
    client_app_types = ["all"]
    applications { included_applications = ["All"] }
    users { included_groups = [azuread_group.emergencia.object_id] }
  }
  grant_controls {
    operator                          = "AND"
    authentication_strength_policy_id = local.mfa_resistente_phishing
  }
  session_controls {
    sign_in_frequency        = 1
    sign_in_frequency_period = "hours"
  }
}
