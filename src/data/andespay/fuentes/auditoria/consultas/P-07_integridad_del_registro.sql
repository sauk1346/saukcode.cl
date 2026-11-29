-- P-07 · Integridad: ¿alguien borró o cambió registros de acceso a datos? (H6, pregunta 3 del banco)
-- Controles: AU-9 (protección de la información de auditoría), AU-9(3) (protección criptográfica).
-- Método: se recalcula la huella SHA-256 de cada hora y se compara con el resumen sellado en el
-- archivo inmutable. Si falta o cambia un evento, la huella no coincide. (En AWS, lo mismo hace
-- `aws cloudtrail validate-logs` con los archivos de resumen firmados.)
WITH recalculo AS (
  SELECT date_trunc('hour', ts) AS hora, count(*) AS eventos,
         sha256(string_agg(huella_evento(id_evento, ts, id_identidad, objeto, accion, filas), '' ORDER BY id_evento)) AS huella_hora
  FROM accesos_datos GROUP BY 1
)
SELECT count(*) AS horas_selladas,
       count(*) FILTER (WHERE r.huella_hora = s.huella_hora) AS horas_integras,
       count(*) FILTER (WHERE r.huella_hora IS DISTINCT FROM s.huella_hora) AS horas_alteradas
FROM resumen_horario s LEFT JOIN recalculo r USING (hora);

WITH recalculo AS (
  SELECT date_trunc('hour', ts) AS hora, count(*) AS eventos,
         sha256(string_agg(huella_evento(id_evento, ts, id_identidad, objeto, accion, filas), '' ORDER BY id_evento)) AS huella_hora
  FROM accesos_datos GROUP BY 1
)
SELECT strftime(s.hora, '%d-%m-%Y %H:00') AS hora_alterada, s.eventos AS eventos_sellados, coalesce(r.eventos, 0) AS eventos_actuales,
       s.eventos - coalesce(r.eventos, 0) AS eventos_faltantes, left(s.huella_hora, 16) || '…' AS huella_sellada,
       left(coalesce(r.huella_hora, '—'), 16) || '…' AS huella_actual
FROM resumen_horario s LEFT JOIN recalculo r USING (hora)
WHERE r.huella_hora IS DISTINCT FROM s.huella_hora;
