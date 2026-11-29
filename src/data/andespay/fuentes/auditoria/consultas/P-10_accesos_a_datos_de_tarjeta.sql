-- P-10 · Accesos a datos de tarjeta en producción: ¿quién, cuándo, a qué y con qué justificación? (requerimiento 7)
-- Controles: AU-3 (contenido de los registros), AU-6 (revisión, análisis y reporte), AC-6(9) (registro del uso de funciones privilegiadas).
-- Fuente: auditoría de Azure SQL (tablas transacciones y tokens_tarjeta). Excluye a la API, que se resume por día.
-- Señales: fuera de horario (antes de las 07:00 o después de las 21:00), sin ticket, lectura masiva (≥ 10.000 filas en una hora).
WITH acc AS (
  SELECT a.*, i.codigo, i.tipo,
         (hour(a.ts) < 7 OR hour(a.ts) >= 21) AND a.accion = 'SELECT' AS fuera_de_horario,
         a.ticket IS NULL AND a.accion = 'SELECT' AS sin_ticket,
         sum(a.filas) OVER (PARTITION BY a.id_identidad, date_trunc('hour', a.ts)) >= 10000 AS lectura_masiva
  FROM accesos_datos a JOIN identidades i USING (id_identidad)
  WHERE a.ambiente = 'produccion' AND a.objeto IN ('transacciones', 'tokens_tarjeta')
)
SELECT strftime(date_trunc('month', ts), '%Y-%m') AS mes, count(*) AS accesos, count(DISTINCT id_identidad) AS identidades,
       sum(filas) AS filas, count(*) FILTER (WHERE fuera_de_horario OR sin_ticket OR lectura_masiva) AS con_senal
FROM acc GROUP BY 1 ORDER BY 1;

WITH acc AS (
  SELECT a.*, i.codigo, i.tipo,
         (hour(a.ts) < 7 OR hour(a.ts) >= 21) AND a.accion = 'SELECT' AS fuera_de_horario,
         a.ticket IS NULL AND a.accion = 'SELECT' AS sin_ticket,
         sum(a.filas) OVER (PARTITION BY a.id_identidad, date_trunc('hour', a.ts)) >= 10000 AS lectura_masiva
  FROM accesos_datos a JOIN identidades i USING (id_identidad)
  WHERE a.ambiente = 'produccion' AND a.objeto IN ('transacciones', 'tokens_tarjeta')
)
SELECT strftime(min(ts), '%d-%m-%Y %H:%M') AS desde, codigo, tipo, objeto, count(*) AS consultas, sum(filas) AS filas,
       concat_ws(' + ', CASE WHEN bool_or(fuera_de_horario) THEN 'fuera de horario' END,
                 CASE WHEN bool_or(lectura_masiva) THEN 'lectura masiva' END,
                 CASE WHEN bool_or(sin_ticket) THEN 'sin ticket' END) AS senales
FROM acc WHERE fuera_de_horario OR lectura_masiva OR (sin_ticket AND tipo <> 'persona')
GROUP BY codigo, tipo, objeto, date_trunc('day', ts) ORDER BY min(ts);

-- Cuántos accesos de personas no tienen ticket (para el informe; no todos son incidentes).
SELECT count(*) FILTER (WHERE a.ticket IS NULL AND a.accion = 'SELECT') AS consultas_sin_ticket, count(*) AS consultas,
       round(100.0 * count(*) FILTER (WHERE a.ticket IS NULL AND a.accion = 'SELECT') / count(*), 1) AS pct_sin_ticket
FROM accesos_datos a JOIN identidades i USING (id_identidad)
WHERE a.ambiente = 'produccion' AND i.tipo = 'persona';
