-- P-06 · Cobertura: ¿hay días sin registros en alguna fuente dentro de los 12 meses? (H6)
-- Controles: AU-2 (eventos registrables), AU-12 (generación), AU-5 (respuesta a fallas del registro).
-- Fuente: estadística de ingesta del espacio de trabajo (tabla Usage). Criterio: 365 de 365 días por fuente.
WITH esperado AS (SELECT count(*) AS dias FROM dias)
SELECT f.fuente, count(i.dia) AS dias_con_datos, e.dias AS dias_esperados, e.dias - count(i.dia) AS dias_faltantes,
       CASE WHEN count(i.dia) = e.dias THEN 'cumple' ELSE 'NO CUMPLE' END AS resultado
FROM (SELECT DISTINCT fuente FROM ingesta_diaria) f CROSS JOIN esperado e
LEFT JOIN ingesta_diaria i USING (fuente)
GROUP BY f.fuente, e.dias ORDER BY f.fuente;

SELECT f.fuente, strftime(d.dia, '%d-%m-%Y') AS dia_sin_datos
FROM (SELECT DISTINCT fuente FROM ingesta_diaria) f CROSS JOIN dias d
WHERE NOT EXISTS (SELECT 1 FROM ingesta_diaria i WHERE i.fuente = f.fuente AND i.dia = d.dia)
ORDER BY 1, d.dia;
