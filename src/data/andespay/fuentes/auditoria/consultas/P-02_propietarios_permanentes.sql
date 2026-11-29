-- P-02 · Privilegio permanente: ¿quién es propietario de producción sin aprobación, vigencia ni revisión? (H2)
-- Controles: AC-2 (gestión de cuentas), AC-6(5) (cuentas con privilegios), AC-6(7) (revisión de privilegios).
-- Fuente: asignaciones de roles de Azure (exportación de RBAC). Criterio del diseño: 0 asignaciones permanentes de Owner.
SELECT count(*) AS propietarios_permanentes,
       count(*) FILTER (WHERE aprobado_por IS NULL) AS sin_aprobacion,
       count(*) FILTER (WHERE fin IS NULL) AS sin_vigencia,
       count(*) FILTER (WHERE ultima_revision IS NULL) AS sin_revision,
       count(*) FILTER (WHERE i.tipo = 'proveedor') AS de_proveedores,
       count(*) FILTER (WHERE i.tipo = 'cuenta compartida') AS cuentas_compartidas
FROM asignaciones_rol a JOIN identidades i USING (id_identidad)
WHERE a.rol = 'Owner' AND a.ambiente = 'produccion' AND a.tipo_asignacion = 'permanente';

SELECT 'P-' || lpad(CAST(row_number() OVER (ORDER BY CASE i.tipo WHEN 'cuenta compartida' THEN 1 WHEN 'proveedor' THEN 2 ELSE 3 END, i.codigo) AS VARCHAR), 2, '0') AS id_matriz,
       i.codigo, i.tipo, a.inicio, date_sub('month', a.inicio, DATE '2026-11-28') AS meses_con_el_rol,
       coalesce(a.aprobado_por, '—') AS aprobado_por, coalesce(CAST(a.fin AS VARCHAR), 'sin fin') AS vigencia
FROM asignaciones_rol a JOIN identidades i USING (id_identidad)
WHERE a.rol = 'Owner' AND a.ambiente = 'produccion'
ORDER BY id_matriz;
