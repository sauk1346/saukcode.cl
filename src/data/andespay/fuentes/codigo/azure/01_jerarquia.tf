# =============================================================================
# 01 · Jerarquía de gobierno: grupos de administración
# Remedia: «tres suscripciones de Azure [...] sin jerarquía de grupos de
# administración ni políticas heredadas». Requerimiento 4. Ítem: SE:01 (línea base).
# NIST SP 800-53 Rev. 5: CM-2 (configuración de línea base), AC-5 (separación de funciones).
#
#   AndesPay (raíz)  ← las políticas de 02 se asignan aquí y todo lo de abajo las hereda
#   ├── Producción     → suscripción de producción
#   ├── No producción  → preproducción y laboratorio
#   └── Auditoría      → suscripción nueva; solo Seguridad (H6)
# =============================================================================

resource "azurerm_management_group" "andespay" {
  name         = "mg-andespay"
  display_name = "AndesPay"
}

resource "azurerm_management_group" "produccion" {
  name                       = "mg-andespay-produccion"
  display_name               = "Producción"
  parent_management_group_id = azurerm_management_group.andespay.id
  subscription_ids           = [var.suscripciones.produccion]
}

resource "azurerm_management_group" "no_produccion" {
  name                       = "mg-andespay-no-produccion"
  display_name               = "No producción"
  parent_management_group_id = azurerm_management_group.andespay.id
  subscription_ids           = [var.suscripciones.preproduccion, var.suscripciones.laboratorio]
}

resource "azurerm_management_group" "auditoria" {
  name                       = "mg-andespay-auditoria"
  display_name               = "Auditoría"
  parent_management_group_id = azurerm_management_group.andespay.id
  subscription_ids           = [var.suscripciones.auditoria]
}
