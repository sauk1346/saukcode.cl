-- P-05 · Datos de tarjeta fuera de producción: ¿quién consultó la copia sin enmascarar? (H5)
-- Controles: AC-3 (aplicación del acceso), AC-4 (flujo de información), SC-28, PT-2 (autoridad para tratar datos).
-- Fuente: auditoría de Azure SQL de preproducción. Criterio (SE:03): 0 consultas a datos reales fuera de producción.
SELECT strftime(min(ts), '%d-%m-%Y') AS primera_consulta, count(*) AS consultas, count(DISTINCT id_identidad) AS identidades,
       sum(filas) AS filas_leidas, max(filas) AS mayor_consulta
FROM accesos_datos WHERE ambiente = 'preproduccion' AND objeto = 'copia_prod_tarjetas';

SELECT strftime(a.ts, '%d-%m-%Y %H:%M') AS momento, i.codigo, i.funcion, a.filas, a.ip
FROM accesos_datos a JOIN identidades i USING (id_identidad)
WHERE a.ambiente = 'preproduccion' AND a.filas >= 10000 ORDER BY a.ts;
