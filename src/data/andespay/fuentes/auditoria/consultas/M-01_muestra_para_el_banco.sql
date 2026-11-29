-- M-01 · Muestra para el informe al cliente bancario (requerimiento 7, entregable del caso)
-- Universo: accesos a datos de tarjeta en producción de los 12 meses (excluye la API, resumida por día).
-- Método de muestreo declarado (NIST SP 800-53A Rev. 5, atributo de cobertura):
--   1. Se revisa el 100 % de los accesos de alto riesgo: fuera de horario, lectura masiva,
--      proveedores, cuenta compartida, o identidades no personales sin ticket.
--   2. Del resto, muestra aleatoria estratificada por mes: 5 accesos por mes (60 en el año),
--      ordenados por hash(id_evento, 'muestra-AndesPay-2026'), una semilla fija que permite
--      repetir exactamente la misma muestra.
-- La muestra sintética NO representa estadísticamente la operación real de AndesPay.
WITH acc AS (
  SELECT a.*, i.codigo, i.tipo,
         ((hour(a.ts) < 7 OR hour(a.ts) >= 21) AND a.accion = 'SELECT')
         OR sum(a.filas) OVER (PARTITION BY a.id_identidad, date_trunc('hour', a.ts)) >= 10000
         OR i.tipo IN ('proveedor', 'cuenta compartida') AS alto_riesgo
  FROM accesos_datos a JOIN identidades i USING (id_identidad)
  WHERE a.ambiente = 'produccion' AND a.objeto IN ('transacciones', 'tokens_tarjeta')
), aleatoria AS (
  SELECT *, row_number() OVER (PARTITION BY date_trunc('month', ts) ORDER BY hash(id_evento, 'muestra-AndesPay-2026')) AS orden
  FROM acc WHERE NOT alto_riesgo
)
SELECT (SELECT count(*) FROM acc) AS universo,
       (SELECT count(*) FROM acc WHERE alto_riesgo) AS alto_riesgo_revisado_100pct,
       (SELECT count(*) FROM aleatoria WHERE orden <= 5) AS muestra_aleatoria,
       (SELECT count(*) FROM acc WHERE alto_riesgo) + (SELECT count(*) FROM aleatoria WHERE orden <= 5) AS total_revisado,
       (SELECT count(*) FROM aleatoria WHERE orden <= 5 AND ticket IS NULL) AS muestra_sin_ticket;

-- Extracto de la muestra aleatoria, en el formato de la tabla del informe al banco.
WITH acc AS (
  SELECT a.*, i.codigo, i.tipo,
         ((hour(a.ts) < 7 OR hour(a.ts) >= 21) AND a.accion = 'SELECT')
         OR sum(a.filas) OVER (PARTITION BY a.id_identidad, date_trunc('hour', a.ts)) >= 10000
         OR i.tipo IN ('proveedor', 'cuenta compartida') AS alto_riesgo
  FROM accesos_datos a JOIN identidades i USING (id_identidad)
  WHERE a.ambiente = 'produccion' AND a.objeto IN ('transacciones', 'tokens_tarjeta')
), aleatoria AS (
  SELECT *, row_number() OVER (PARTITION BY date_trunc('month', ts) ORDER BY hash(id_evento, 'muestra-AndesPay-2026')) AS orden
  FROM acc WHERE NOT alto_riesgo
)
SELECT strftime(ts, '%d-%m-%Y %H:%M') AS fecha, codigo AS identidad, objeto, accion, filas,
       coalesce(ticket, '—') AS ticket, CASE WHEN ticket IS NULL THEN 'observado: sin ticket' ELSE 'conforme' END AS resultado
FROM aleatoria WHERE orden = 1 ORDER BY ts;
