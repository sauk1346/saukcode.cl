-- P-03 · Autenticación: ¿quién entra a la administración de Azure sin factor resistente al phishing? (H3)
-- Controles: IA-2(1) (multifactor en cuentas con privilegios), IA-2(2), AC-17 (acceso remoto).
-- Fuente: SigninLogs de Entra ID. Criterio (E4.1): administración y proveedores solo con factor
-- resistente al phishing (FIDO2), desde cualquier red.
SELECT CASE WHEN i.tipo = 'proveedor' THEN 'proveedor externo' WHEN s.es_admin THEN 'propietario interno' ELSE 'otro TI' END AS grupo,
       s.red, s.metodo, count(*) AS inicios, count(DISTINCT s.id_identidad) AS identidades,
       CASE WHEN s.metodo = 'llave FIDO2' THEN 'cumple' ELSE 'NO CUMPLE' END AS resultado
FROM inicios_sesion s JOIN identidades i USING (id_identidad)
WHERE s.aplicacion = 'Portal de Azure' AND i.tipo IN ('persona', 'proveedor')
GROUP BY ALL ORDER BY grupo, red, metodo;

-- Excepción de proveedores: regla vigente (auditoría de Entra ID) e inicios con un solo factor.
SELECT e.regla, strftime(e.creada, '%d-%m-%Y') AS creada, date_sub('month', e.creada, DATE '2026-11-28') AS meses_vigente,
       e.vigencia, coalesce(e.aprobada_por, 'sin aprobación registrada') AS aprobada_por,
       (SELECT count(*) FROM inicios_sesion s JOIN identidades i USING (id_identidad)
         WHERE i.tipo = 'proveedor' AND s.metodo = 'contraseña') AS inicios_un_factor
FROM excepciones_acceso_condicional e;
