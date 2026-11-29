-- C-01 · Costo mensual estimado del plan de registros (requerimiento 6)
-- Supuestos explícitos (no son mediciones): eventos por día y tamaño por evento de cada fuente.
-- Base: 4,8 millones de transacciones al mes ≈ 160.000 al día; la auditoría de Azure SQL registra
-- 2 sentencias por transacción SOLO en las tablas de datos de tarjeta (decisión que contiene el costo).
-- Precios de lista verificados el 28-11-2026 (especificacion/fuentes/aws-azure.md), USD:
--   Log Analytics ingesta 2,30/GB (East US) y 4,60/GB (Brazil South); retención interactiva
--   adicional (días 32 a 90) 0,10 y 0,20 por GB-mes; retención a largo plazo 0,02 y 0,04 por GB-mes;
--   Blob Cool 0,0152 y 0,0177 por GB-mes; CloudTrail eventos de datos 0,10 por 100.000 eventos;
--   S3 Standard 0,0405 por GB-mes (sa-east-1). Chile Central no tiene precio publicado en la consulta.
-- Régimen estable: 90 días consultables + hasta 400 días a largo plazo + copia inmutable de 400 días.
CREATE OR REPLACE TEMP TABLE supuestos AS SELECT * FROM (VALUES
  ('Entra ID · inicios de sesión', 1500, 3.0),
  ('Entra ID · auditoría y PIM', 300, 3.0),
  ('Azure · registro de actividad', 2000, 2.0),
  ('Azure SQL · auditoría de datos de tarjeta', 320000, 1.0),
  ('AWS · CloudTrail (copia normalizada)', 5500, 1.5)
) t(fuente, eventos_dia, kb_evento);

SELECT fuente, eventos_dia, kb_evento, round(eventos_dia * 30 * kb_evento / 1e6, 2) AS gb_mes
FROM supuestos ORDER BY gb_mes DESC;

WITH volumen AS (SELECT sum(eventos_dia * 30 * kb_evento / 1e6) AS gb_mes FROM supuestos),
precios AS (SELECT * FROM (VALUES ('East US', 2.30, 0.10, 0.02, 0.0152), ('Brazil South', 4.60, 0.20, 0.04, 0.0177))
            t(region, ingesta, ret_interactiva, ret_largo_plazo, blob_cool)),
escenarios AS (SELECT * FROM (VALUES ('bajo (×0,5)', 0.5), ('base', 1.0), ('alto (×2)', 2.0)) t(escenario, factor))
SELECT p.region, e.escenario, round(v.gb_mes * e.factor, 1) AS gb_mes,
       round(v.gb_mes * e.factor * p.ingesta, 0) AS ingesta,
       round(v.gb_mes * e.factor * 59 / 30 * p.ret_interactiva, 0) AS retencion_90_dias,
       round(v.gb_mes * e.factor * 310 / 30 * p.ret_largo_plazo, 0) AS largo_plazo_400_dias,
       round(v.gb_mes * e.factor * 400 / 30 * p.blob_cool, 0) AS copia_inmutable,
       round(500 * 30 * e.factor / 100000 * 0.10 + 5500 * 30 * 1.5 / 1e6 * 400 / 30 * e.factor * 0.0405, 2) AS aws_cloudtrail_y_s3,
       round(v.gb_mes * e.factor * (p.ingesta + 59 / 30 * p.ret_interactiva + 310 / 30 * p.ret_largo_plazo + 400 / 30 * p.blob_cool)
             + 500 * 30 * e.factor / 100000 * 0.10 + 5500 * 30 * 1.5 / 1e6 * 400 / 30 * e.factor * 0.0405, 0) AS total_usd_mes
FROM volumen v CROSS JOIN precios p CROSS JOIN escenarios e
ORDER BY p.region, e.factor;

-- Decisión que contiene el costo: auditar TODAS las sentencias de la base (supuesto: 10 por
-- transacción, incluidas lecturas de catálogo y escrituras de la API) en vez de solo las tablas de tarjeta.
SELECT 'solo tablas de tarjeta (diseño)' AS alcance_auditoria_sql, round(320000 * 30 * 1.0 / 1e6, 1) AS gb_mes_sql,
       round(320000 * 30 * 1.0 / 1e6 * 2.30, 0) AS ingesta_east_us
UNION ALL
SELECT 'todas las sentencias', round(1600000 * 30 * 1.0 / 1e6, 1), round(1600000 * 30 * 1.0 / 1e6 * 2.30, 0);
