-- E-01 · Eficacia del procedimiento: ¿cuántos de los casos sembrados detectan las pruebas? (E7)
-- Indicador: casos detectados / casos sembrados. Límite: lo sembró el mismo equipo que escribió las
-- pruebas, así que el resultado es un techo, no una medición independiente.
CREATE OR REPLACE TEMP TABLE deteccion AS
  SELECT 'S-01' AS caso, EXISTS (SELECT 1 FROM credenciales WHERE date_sub('day', coalesce(ultima_rotacion, creada), DATE '2026-11-28') > 90 AND len(string_split(ubicaciones, ';')) > 1) AS detectado
  UNION ALL SELECT 'S-02', EXISTS (SELECT 1 FROM eventos_s3 e WHERE principal = 'integracion-azure' AND NOT EXISTS (SELECT 1 FROM rangos_azure r WHERE starts_with(e.ip, r.prefijo)))
  UNION ALL SELECT 'S-03', (SELECT count(*) FROM asignaciones_rol WHERE rol = 'Owner' AND tipo_asignacion = 'permanente' AND aprobado_por IS NULL) >= 14
  UNION ALL SELECT 'S-04', EXISTS (SELECT 1 FROM inicios_sesion s JOIN identidades i USING (id_identidad) WHERE i.tipo = 'proveedor' AND s.metodo = 'contraseña')
  UNION ALL SELECT 'S-05', EXISTS (SELECT 1 FROM inicios_sesion WHERE es_admin AND red = 'corporativa' AND metodo = 'contraseña' AND aplicacion = 'Portal de Azure')
  UNION ALL SELECT 'S-06', EXISTS (SELECT 1 FROM despliegues WHERE ambiente = 'prod' AND ejecutor_individual IS NULL)
  UNION ALL SELECT 'S-07', EXISTS (SELECT 1 FROM inicios_sesion WHERE id_identidad = 2001 AND red = 'externa')
  UNION ALL SELECT 'S-08', EXISTS (SELECT 1 FROM accesos_datos WHERE ambiente = 'preproduccion' AND filas >= 10000)
  UNION ALL SELECT 'S-09', (SELECT count(DISTINCT dia) FROM ingesta_diaria WHERE fuente LIKE 'Azure SQL%') < (SELECT count(*) FROM dias)
  UNION ALL SELECT 'S-10', EXISTS (
      SELECT 1 FROM resumen_horario s LEFT JOIN (
        SELECT date_trunc('hour', ts) AS hora, sha256(string_agg(huella_evento(id_evento, ts, id_identidad, objeto, accion, filas), '' ORDER BY id_evento)) AS h
        FROM accesos_datos GROUP BY 1) r USING (hora) WHERE r.h IS DISTINCT FROM s.huella_hora)
  UNION ALL SELECT 'S-11', EXISTS (SELECT 1 FROM alertas WHERE creada >= TIMESTAMP '2026-08-29' AND responsable IS NULL)
  UNION ALL SELECT 'S-12', EXISTS (SELECT 1 FROM inicios_sesion s JOIN identidades i USING (id_identidad) JOIN alertas a
      ON a.regla = 'Uso de cuenta de emergencia' AND a.creada BETWEEN s.ts AND s.ts + INTERVAL 1 HOUR WHERE i.tipo = 'emergencia')
  UNION ALL SELECT 'S-13', EXISTS (SELECT 1 FROM accesos_datos WHERE ambiente = 'produccion' AND (hour(ts) < 7 OR hour(ts) >= 21) AND accion = 'SELECT' AND filas >= 10000)
  UNION ALL SELECT 'S-14', EXISTS (SELECT 1 FROM accesos_datos a JOIN identidades i USING (id_identidad) WHERE i.tipo = 'proveedor' AND a.ticket IS NULL)
  UNION ALL SELECT 'S-15', false;  -- ninguna prueba mira las lecturas de la propia API (limitación declarada en E7)

SELECT c.caso, c.prueba, c.descripcion, CASE WHEN d.detectado THEN 'detectado' ELSE 'NO detectado' END AS resultado
FROM casos_sembrados c JOIN deteccion d USING (caso) ORDER BY c.caso;

SELECT count(*) AS sembrados, count(*) FILTER (WHERE detectado) AS detectados,
       round(100.0 * count(*) FILTER (WHERE detectado) / count(*), 1) AS pct_eficacia
FROM deteccion;
