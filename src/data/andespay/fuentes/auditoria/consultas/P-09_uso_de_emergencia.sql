-- P-09 · Acceso de emergencia: ¿se detectó cada uso, en cuánto tiempo y quién lo revisó? (requerimiento 2, pregunta 4)
-- Controles: AC-2(12) (monitoreo de uso atípico de cuentas), AU-6 (revisión), IR-4.
-- Fuente: SigninLogs + alertas de la regla «Uso de cuenta de emergencia» (azure/04_registros_y_alertas.tf).
-- Criterio (D-11): alerta en menos de 15 minutos y revisión en menos de 24 horas.
SELECT i.codigo AS cuenta, strftime(s.ts, '%d-%m-%Y %H:%M:%S') AS inicio_de_sesion, s.ip, s.metodo,
       strftime(a.creada, '%H:%M:%S') AS alerta,
       round(date_diff('second', s.ts, a.creada) / 60.0, 1) AS minutos_hasta_alerta,
       round(date_diff('minute', a.creada, a.cerrada_en) / 60.0, 1) AS horas_hasta_revision,
       a.revisado_por, a.clasificacion,
       CASE WHEN date_diff('minute', s.ts, a.creada) <= 15 AND date_diff('hour', a.creada, a.cerrada_en) <= 24
            THEN 'cumple' ELSE 'NO CUMPLE' END AS resultado
FROM inicios_sesion s JOIN identidades i USING (id_identidad)
LEFT JOIN alertas a ON a.regla = 'Uso de cuenta de emergencia' AND a.creada BETWEEN s.ts AND s.ts + INTERVAL 1 HOUR
WHERE i.tipo = 'emergencia' ORDER BY s.ts;
