-- V-01 · Pruebas de acceso contra la matriz de roles del diseño (E5, privilegio mínimo demostrado)
-- Controles: AC-3 (aplicación del acceso), AC-6 (mínimo privilegio), AC-5 (separación de funciones).
-- Método: 18 intentos con resultado esperado; se evalúan con las reglas de la matriz (lo que no está
-- permitido explícitamente, se deniega). Prueba la lógica de la matriz, no controles desplegados.
SELECT t.id_intento AS intento, t.perfil, t.ambiente, t.recurso, t.permiso,
       CASE WHEN t.esperado_permitido THEN 'permite' ELSE 'deniega' END AS esperado,
       CASE WHEN m.perfil IS NOT NULL THEN 'permite' ELSE 'deniega' END AS obtenido,
       CASE WHEN (m.perfil IS NOT NULL) = t.esperado_permitido THEN 'conforme' ELSE 'NO CONFORME' END AS resultado
FROM intentos_acceso t
LEFT JOIN matriz_roles m ON m.perfil = t.perfil AND m.ambiente = t.ambiente AND m.recurso = t.recurso AND m.permiso = t.permiso
ORDER BY t.id_intento;

SELECT count(*) AS intentos, count(*) FILTER (WHERE NOT esperado_permitido) AS denegados_esperados,
       count(*) FILTER (WHERE (m.perfil IS NOT NULL) = t.esperado_permitido) AS conformes
FROM intentos_acceso t
LEFT JOIN matriz_roles m ON m.perfil = t.perfil AND m.ambiente = t.ambiente AND m.recurso = t.recurso AND m.permiso = t.permiso;
