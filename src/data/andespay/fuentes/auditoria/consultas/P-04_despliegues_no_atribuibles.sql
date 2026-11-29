-- P-04 · Trazabilidad de despliegues: ¿qué cambios no se pueden atribuir a una persona? (H4)
-- Controles: IA-2 (identificación única), AU-10 (no repudio), AC-2 (cuentas compartidas).
-- Fuente: historial de los pipelines y SigninLogs. Criterio (E4.3): cada despliegue con una
-- identidad federada por ambiente y un aprobador nominal; ningún uso interactivo de cuentas de servicio.
SELECT ambiente, count(*) AS despliegues, count(*) FILTER (WHERE ejecutor_individual IS NULL) AS sin_ejecutor_individual,
       round(100.0 * count(*) FILTER (WHERE ejecutor_individual IS NULL) / count(*), 1) AS pct_no_atribuible
FROM despliegues GROUP BY ambiente ORDER BY ambiente;

-- Inicios de sesión interactivos de la cuenta compartida.
SELECT strftime(ts, '%d-%m-%Y %H:%M') AS inicio, ip, red, aplicacion, metodo
FROM inicios_sesion WHERE id_identidad = 2001 ORDER BY ts;
