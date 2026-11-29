-- P-01 · Credenciales estáticas: ¿quedan claves de larga duración sin rotar? (H1)
-- Controles: NIST SP 800-53 Rev. 5 IA-5 (gestión de autenticadores) e IA-5(1).
-- Fuente: inventario de credenciales (Key Vault, IAM) y eventos de datos de CloudTrail.
-- Criterio: ninguna clave o contraseña estática debe superar 90 días sin rotación ni estar
-- replicada en más de un lugar (en el diseño objetivo no debe existir ninguna, E4.3); los
-- certificados guardados en Key Vault se renuevan como máximo cada 12 meses.
SELECT credencial, tipo, creada, coalesce(CAST(ultima_rotacion AS VARCHAR), 'sin registro') AS ultima_rotacion,
       date_sub('month', coalesce(ultima_rotacion, creada), DATE '2026-11-28') AS meses_sin_rotar,
       len(string_split(ubicaciones, ';')) AS lugares, alcance,
       CASE WHEN tipo LIKE 'certificado%' AND date_sub('month', coalesce(ultima_rotacion, creada), DATE '2026-11-28') < 12 THEN 'cumple'
            WHEN tipo NOT LIKE 'certificado%' AND date_sub('day', coalesce(ultima_rotacion, creada), DATE '2026-11-28') <= 90 THEN 'cumple'
            ELSE 'NO CUMPLE' END AS resultado
FROM credenciales ORDER BY meses_sin_rotar DESC;

-- Usos de la clave IAM desde direcciones que no son de Azure (posible filtración).
SELECT strftime(min(ts), '%d-%m-%Y %H:%M') AS desde, strftime(max(ts), '%d-%m-%Y %H:%M') AS hasta,
       ip, count(*) AS solicitudes, string_agg(DISTINCT accion, ', ') AS acciones, string_agg(DISTINCT prefijo, ', ') AS prefijos
FROM eventos_s3 e
WHERE principal = 'integracion-azure'
  AND NOT EXISTS (SELECT 1 FROM rangos_azure r WHERE starts_with(e.ip, r.prefijo))
GROUP BY ip;
