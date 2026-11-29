-- P-08 · Alertas: ¿tienen responsable y se cierran? (H7)
-- Controles: SI-4 (monitoreo del sistema), IR-4 (manejo de incidentes), IR-5 (seguimiento), AU-6 (revisión).
-- Fuente: alertas de Azure Monitor / Defender. Criterio (SE:12): 100 % con responsable; críticas revisadas en 24 h.
SELECT count(*) AS alertas_ultimos_3_meses,
       count(*) FILTER (WHERE responsable IS NOT NULL) AS con_responsable,
       count(*) FILTER (WHERE estado = 'Cerrada') AS cerradas,
       count(*) FILTER (WHERE estado = 'Nueva') AS nunca_revisadas,
       round(median(date_sub('day', creada, TIMESTAMP '2026-11-28 23:59:00')), 0) AS mediana_dias_abiertas
FROM alertas WHERE creada >= TIMESTAMP '2026-08-29' AND regla <> 'Uso de cuenta de emergencia';

SELECT regla, count(*) AS alertas, count(*) FILTER (WHERE severidad = 1) AS severidad_alta,
       count(*) FILTER (WHERE estado = 'Cerrada') AS cerradas
FROM alertas WHERE creada >= TIMESTAMP '2026-08-29' AND regla <> 'Uso de cuenta de emergencia'
GROUP BY regla ORDER BY alertas DESC;
