-- =====================================================================================
-- AndesPay · Datos SINTÉTICOS para el procedimiento de auditoría (E6 y E7). Decisión D-12.
-- Motor: DuckDB 2.0.1 (local, sin conexión).   Uso: ./ejecutar.sh   (crea andespay.duckdb)
--
-- Qué representa: los 12 meses que pide el cliente bancario (29-11-2025 a 28-11-2026)
-- como si el plan de registros del diseño ya existiera (auditoría de Azure SQL, eventos
-- de datos de CloudTrail, inicios de sesión de Entra ID, alertas). Los ACCESOS, en
-- cambio, reflejan la situación del caso: la clave IAM de 2023, los 14 propietarios
-- permanentes, la MFA parcial, svc_deploy compartida, la copia sin enmascarar en
-- preproducción y las 1.240 alertas sin cierre. Así las pruebas pueden mostrar qué
-- encontraría el procedimiento. Las dos cuentas de emergencia del diseño (D-11) se
-- incluyen para probar su detección (pregunta 4 del banco).
--
-- NO son registros reales de AndesPay: el caso no los entrega y no hay forma de
-- reconstruir un año de accesos que nunca se registró (parte 1 del informe al banco).
-- No hay números de tarjeta ni personas reales: las identidades son códigos (EMP-018,
-- PROV-B) y las tablas de datos de tarjeta solo se nombran.
--
-- Cifras del caso usadas: 240 colaboradores (36 en tecnología), 14 propietarios
-- permanentes (2 proveedores y svc_deploy), clave IAM con 34 meses sin rotación,
-- excepción de MFA de proveedores de 11 meses, copia de producción de hace 5 semanas,
-- 1.240 alertas en 3 meses, 4,8 millones de transacciones al mes, cierre a las 06:00.
--
-- Reproducible: no usa números al azar. Cada valor sale de hash(fila, 'sal').
-- La tabla casos_sembrados lista lo que se plantó a propósito; E-01 mide cuántos
-- detecta el procedimiento.
-- =====================================================================================

CREATE OR REPLACE MACRO u(i, sal) AS (hash(i, sal) % 1000000) / 1000000.0;
CREATE OR REPLACE MACRO n(i, sal, m) AS CAST(hash(i, sal) % m AS BIGINT);

-- ---------- Período auditado ----------
CREATE OR REPLACE TABLE dias AS
SELECT CAST(d AS DATE) AS dia, row_number() OVER (ORDER BY d) AS nd,
       dayofweek(d) BETWEEN 1 AND 5 AS habil
FROM range(TIMESTAMP '2025-11-29', TIMESTAMP '2026-11-29', INTERVAL 1 DAY) t(d);

-- ---------- Identidades ----------
CREATE OR REPLACE TABLE identidades AS
SELECT i AS id_identidad, 'EMP-' || lpad(CAST(i AS VARCHAR), 3, '0') AS codigo, 'persona' AS tipo,
       i <= 36 AS es_ti,
       CASE WHEN i <= 14 THEN 'desarrollo' WHEN i <= 22 THEN 'operacion' WHEN i <= 25 THEN 'base de datos'
            WHEN i <= 28 THEN 'seguridad' WHEN i <= 32 THEN 'calidad' WHEN i <= 34 THEN 'arquitectura'
            WHEN i <= 36 THEN 'soporte' ELSE 'negocio' END AS funcion
FROM range(1, 241) t(i)
UNION ALL SELECT * FROM (VALUES
  (1001, 'PROV-A', 'proveedor', false, 'soporte externo'),
  (1002, 'PROV-B', 'proveedor', false, 'soporte externo'),
  (2001, 'svc_deploy', 'cuenta compartida', false, 'despliegue'),
  (3001, 'EMERG-1', 'emergencia', false, 'acceso de emergencia'),
  (3002, 'EMERG-2', 'emergencia', false, 'acceso de emergencia'),
  (4001, 'integracion-azure', 'usuario IAM (AWS)', false, 'conciliación'),
  (5001, 'api-autorizacion', 'carga', false, 'autorización de pagos'),
  (5002, 'lambda-conciliacion', 'carga', false, 'conciliación nocturna')
) t(id_identidad, codigo, tipo, es_ti, funcion);

-- Los 14 propietarios permanentes de producción (H2): svc_deploy, los 2 proveedores y
-- 11 personas de TI. En el informe se tratan como P-01 a P-14 (D-07).
CREATE OR REPLACE TABLE propietarios_actuales AS
SELECT id_identidad FROM identidades WHERE id_identidad IN (2001, 1001, 1002) OR id_identidad BETWEEN 15 AND 25;

-- ---------- Asignaciones de roles (estado actual) ----------
CREATE OR REPLACE TABLE asignaciones_rol AS
SELECT id_identidad, 'Owner' AS rol, '/subscriptions/produccion' AS alcance, 'produccion' AS ambiente,
       'permanente' AS tipo_asignacion,
       DATE '2021-03-01' + CAST(n(id_identidad, 'alta', 1200) AS INTEGER) AS inicio,
       CAST(NULL AS DATE) AS fin, CAST(NULL AS VARCHAR) AS aprobado_por, CAST(NULL AS DATE) AS ultima_revision
FROM propietarios_actuales
UNION ALL
SELECT id_identidad, 'Contributor', '/subscriptions/preproduccion', 'preproduccion', 'permanente',
       DATE '2023-01-01' + CAST(n(id_identidad, 'alta2', 900) AS INTEGER), NULL, 'jefatura TI', DATE '2026-03-31'
FROM identidades WHERE funcion IN ('desarrollo', 'calidad')
UNION ALL
SELECT id_identidad, 'Reader', '/subscriptions/produccion', 'produccion', 'permanente',
       DATE '2023-01-01' + CAST(n(id_identidad, 'alta3', 900) AS INTEGER), NULL, 'jefatura TI', DATE '2026-03-31'
FROM identidades WHERE funcion IN ('seguridad', 'arquitectura');

-- ---------- Credenciales (H1) ----------
CREATE OR REPLACE TABLE credenciales AS
SELECT * FROM (VALUES
  ('integracion-azure', 'clave de acceso IAM (AWS)', DATE '2023-12-29', CAST(NULL AS DATE),
   'configuración de la aplicación en Azure; pipeline-prod; pipeline-preprod; pipeline-lab',
   's3:* sobre el bucket de conciliación'),
  ('svc_deploy', 'contraseña de cuenta compartida', DATE '2022-08-10', DATE '2024-06-03',
   'conocida por el equipo de Operaciones', 'Owner de la suscripción de producción'),
  ('certificado-api', 'certificado TLS en Key Vault', DATE '2025-12-15', DATE '2025-12-15',
   'Key Vault', 'borde público de la API'),
  ('certificado-banco', 'certificado de cliente en Key Vault', DATE '2026-02-20', DATE '2026-02-20',
   'Key Vault', 'canal con el banco')
) t(credencial, tipo, creada, ultima_rotacion, ubicaciones, alcance);

-- ---------- Inicios de sesión de Entra ID ----------
-- Regla actual (H3): MFA solo para administradores que entran desde fuera de la red
-- corporativa; proveedores exceptuados desde el 28-12-2025 (11 meses).
CREATE OR REPLACE TABLE inicios_sesion AS
WITH base AS (
  SELECT row_number() OVER () AS id, d.dia, i.id_identidad, i.funcion,
         i.id_identidad IN (SELECT id_identidad FROM propietarios_actuales) AS es_admin
  FROM dias d CROSS JOIN identidades i
  WHERE d.habil AND i.tipo = 'persona'
    AND u(i.id_identidad * 1000 + d.nd, 'asiste') < 0.92
)
SELECT id, dia + INTERVAL 8 HOUR + to_minutes(CAST(n(id, 'hora', 150) AS BIGINT)) AS ts, id_identidad,
       CASE WHEN u(id, 'red') < 0.78 THEN 'corporativa' ELSE 'externa' END AS red,
       CASE WHEN u(id, 'red') < 0.78 THEN '10.20.' || n(id, 'ip3', 40) || '.' || n(id, 'ip4', 250)
            ELSE '190.' || (100 + n(id, 'ip2', 60)) || '.' || n(id, 'ip3', 250) || '.' || n(id, 'ip4', 250) END AS ip,
       CASE WHEN es_admin OR funcion IN ('base de datos', 'operacion') THEN 'Portal de Azure' ELSE 'Microsoft 365' END AS aplicacion,
       es_admin
FROM base;

ALTER TABLE inicios_sesion ADD COLUMN metodo VARCHAR;
UPDATE inicios_sesion SET metodo = CASE WHEN es_admin AND red = 'externa' THEN 'sms' ELSE 'contraseña' END;

-- Proveedores: dos o tres días de soporte al mes; desde la excepción, solo contraseña.
INSERT INTO inicios_sesion
SELECT 900000 + row_number() OVER () AS id, d.dia + INTERVAL 10 HOUR + to_minutes(CAST(n(d.nd * p.id_identidad, 'hp', 300) AS BIGINT)),
       p.id_identidad, 'externa', '181.' || (40 + p.id_identidad % 7) || '.' || n(d.nd, 'pip', 250) || '.' || n(d.nd * 3, 'pip2', 250),
       'Portal de Azure', true,
       CASE WHEN d.dia < DATE '2025-12-28' THEN 'sms' ELSE 'contraseña' END
FROM dias d CROSS JOIN (SELECT id_identidad FROM identidades WHERE tipo = 'proveedor') p
WHERE d.habil AND u(d.nd * 7 + p.id_identidad, 'soporte') < 0.14;

-- svc_deploy usada de forma interactiva desde redes externas (H4, sembrado S-07).
INSERT INTO inicios_sesion
SELECT 950000 + k, TIMESTAMP '2026-01-12 21:05:00' + to_days(CAST(k * 25 AS BIGINT)) + to_minutes(CAST(n(k, 'svm', 120) AS BIGINT)),
       2001, 'externa', '186.' || (10 + n(k, 'sv2', 80)) || '.' || n(k, 'sv3', 250) || '.' || n(k, 'sv4', 250),
       'Portal de Azure', true, 'contraseña'
FROM range(1, 13) t(k);

-- Uso de la cuenta de emergencia (sembrado S-12): una vez en el año.
INSERT INTO inicios_sesion VALUES
  (990001, TIMESTAMP '2026-06-14 03:12:41', 3001, 'externa', '198.51.100.23', 'Portal de Azure', true, 'llave FIDO2');

-- Regla de excepción del acceso condicional para proveedores (registro de auditoría de Entra ID).
CREATE OR REPLACE TABLE excepciones_acceso_condicional AS SELECT * FROM (VALUES
  ('Excepción temporal de MFA para proveedores externos', DATE '2025-12-28', 'sin fecha de término', CAST(NULL AS VARCHAR))
) t(regla, creada, vigencia, aprobada_por);

-- ---------- Despliegues (H4) ----------
CREATE OR REPLACE TABLE despliegues AS
SELECT row_number() OVER () AS id_despliegue,
       d.dia + INTERVAL 19 HOUR + to_minutes(CAST(n(d.nd * 10 + a.k, 'dep', 200) AS BIGINT)) AS ts,
       a.ambiente, 'pipeline-' || a.ambiente AS pipeline, 'svc_deploy' AS identidad_usada,
       CAST(NULL AS VARCHAR) AS ejecutor_individual
FROM dias d CROSS JOIN (VALUES (1, 'prod'), (2, 'preprod'), (3, 'preprod'), (4, 'lab')) a(k, ambiente)
WHERE d.habil AND u(d.nd * 10 + a.k, 'hay') < 0.7;

-- ---------- Accesos a datos (auditoría de Azure SQL; excluye a la API, ver más abajo) ----------
CREATE OR REPLACE TABLE accesos_datos (
  id_evento BIGINT, ts TIMESTAMP, ambiente VARCHAR, objeto VARCHAR, id_identidad INTEGER,
  ip VARCHAR, accion VARCHAR, filas INTEGER, resultado VARCHAR, ticket VARCHAR);

-- Producción: administración de base de datos y operación (propietarios), en horario.
INSERT INTO accesos_datos
SELECT row_number() OVER (), d.dia + INTERVAL 9 HOUR + to_minutes(CAST(n(d.nd * 300 + i.id_identidad * 7 + q.k, 'qa', 540) AS BIGINT)),
       'produccion', CASE WHEN u(q.k + d.nd * 7 + i.id_identidad, 'obj') < 0.6 THEN 'transacciones' ELSE 'tokens_tarjeta' END,
       i.id_identidad, '10.20.' || n(i.id_identidad, 'i3', 40) || '.' || n(i.id_identidad, 'i4', 250),
       'SELECT', 1 + CAST(n(d.nd * 300 + i.id_identidad * 7 + q.k, 'filas', 400) AS INTEGER), 'éxito',
       CASE WHEN u(d.nd * 300 + i.id_identidad * 7 + q.k, 'tk') < 0.72 THEN 'CHG-' || (20000 + d.nd * 3 + q.k) END
FROM dias d CROSS JOIN identidades i CROSS JOIN range(1, 4) q(k)
WHERE d.habil AND i.id_identidad BETWEEN 15 AND 25
  AND u(d.nd * 300 + i.id_identidad * 7 + q.k, 'hayq') < (CASE WHEN i.funcion = 'base de datos' THEN 0.8 ELSE 0.18 END);

-- Proveedores en sus días de soporte, con ticket.
INSERT INTO accesos_datos
SELECT 2000000 + row_number() OVER (), s.ts + INTERVAL 20 MINUTE, 'produccion', 'transacciones', s.id_identidad, s.ip,
       'SELECT', 1 + CAST(n(s.id, 'pf', 120) AS INTEGER), 'éxito', 'INC-' || (5000 + s.id % 900)
FROM inicios_sesion s WHERE s.id_identidad IN (1001, 1002) AND u(s.id, 'pq') < 0.5;

-- svc_deploy: migraciones semanales.
INSERT INTO accesos_datos
SELECT 3000000 + row_number() OVER (), d.dia + INTERVAL 21 HOUR, 'produccion', 'transacciones', 2001, '10.20.1.15',
       'ALTER', 0, 'éxito', NULL
FROM dias d WHERE dayofweek(d.dia) = 3;

-- Preproducción: la copia de producción sin enmascarar existe desde el 24-10-2026 (5 semanas, H5).
INSERT INTO accesos_datos
SELECT 4000000 + row_number() OVER (), d.dia + INTERVAL 10 HOUR + to_minutes(CAST(n(d.nd * 50 + i.id_identidad, 'pre', 420) AS BIGINT)),
       'preproduccion', 'copia_prod_tarjetas', i.id_identidad, '10.30.' || n(i.id_identidad, 'p3', 20) || '.' || n(i.id_identidad, 'p4', 250),
       'SELECT', 1 + CAST(n(d.nd * 50 + i.id_identidad, 'pfil', 200) AS INTEGER), 'éxito', NULL
FROM dias d CROSS JOIN identidades i
WHERE d.dia >= DATE '2026-10-24' AND d.habil AND i.funcion IN ('desarrollo', 'calidad')
  AND u(d.nd * 50 + i.id_identidad, 'hpre') < 0.35;

-- Sembrados de accesos a datos.
INSERT INTO accesos_datos VALUES
  -- S-08: exportación masiva desde la copia sin enmascarar.
  (4900001, TIMESTAMP '2026-11-10 16:44:10', 'preproduccion', 'copia_prod_tarjetas', 7, '10.30.4.77', 'SELECT', 48000, 'éxito', NULL),
  -- S-14: proveedor consulta transacciones sin ticket.
  (2900001, TIMESTAMP '2026-07-22 15:10:33', 'produccion', 'transacciones', 1002, '181.41.77.20', 'SELECT', 2400, 'éxito', NULL);
-- S-13: lectura masiva de tokens fuera de horario por un propietario (12 consultas).
INSERT INTO accesos_datos
SELECT 5000000 + k, TIMESTAMP '2026-09-03 02:41:00' + to_seconds(CAST(k * 83 AS BIGINT)), 'produccion', 'tokens_tarjeta', 18,
       '10.20.9.201', 'SELECT', 15000, 'éxito', NULL
FROM range(1, 13) t(k);

-- La API de autorización lee millones de filas: se registra resumida por día.
-- (S-15, NO detectado a propósito: el 05-10-2026 la API lee un 38 % más sin causa de negocio.)
CREATE OR REPLACE TABLE resumen_api_diario AS
SELECT dia, 'api-autorizacion' AS identidad,
       CAST(160000 * (0.9 + 0.2 * u(nd, 'api')) * (CASE WHEN dia = DATE '2026-10-05' THEN 1.38 ELSE 1 END) AS BIGINT) AS lecturas
FROM dias;

-- ---------- Integridad: resúmenes horarios sellados en el archivo inmutable ----------
CREATE OR REPLACE MACRO huella_evento(id, t, ident, obj, acc, fil) AS
  sha256(concat_ws('|', id, strftime(t, '%Y-%m-%d %H:%M:%S'), ident, obj, acc, fil));

CREATE OR REPLACE TABLE resumen_horario AS
SELECT date_trunc('hour', ts) AS hora, count(*) AS eventos,
       sha256(string_agg(huella_evento(id_evento, ts, id_identidad, objeto, accion, filas), '' ORDER BY id_evento)) AS huella_hora
FROM accesos_datos GROUP BY 1;

-- S-10: DESPUÉS del sellado alguien borra 3 eventos de la lectura masiva de las 02:00.
DELETE FROM accesos_datos WHERE id_evento IN (5000010, 5000011, 5000012);

-- ---------- Eventos de datos de S3 (CloudTrail) ----------
CREATE OR REPLACE TABLE eventos_s3 AS
SELECT row_number() OVER () AS id, d.dia + INTERVAL 1 HOUR + to_minutes(CAST(n(d.nd, 'b', 40) AS BIGINT)) AS ts,
       'rol-banco' AS principal, 'PutObject' AS accion, 'banco/' AS prefijo, '52.67.' || n(d.nd, 'bi', 250) || '.10' AS ip
FROM dias d
UNION ALL
SELECT 100000 + row_number() OVER (), d.dia + INTERVAL 2 HOUR + to_minutes(CAST(n(d.nd * k, 'z', 90) AS BIGINT)),
       'integracion-azure', CASE WHEN k = 1 THEN 'GetObject' ELSE 'PutObject' END,
       CASE WHEN k = 1 THEN 'banco/' ELSE 'conciliacion/' END, '20.201.' || n(d.nd, 'az', 250) || '.' || n(d.nd * k, 'az2', 250)
FROM dias d CROSS JOIN range(1, 3) t(k);

-- S-02: la clave IAM se usa desde una dirección que no es de Azure.
INSERT INTO eventos_s3
SELECT 200000 + k, TIMESTAMP '2026-04-07 19:22:00' + to_seconds(CAST(k * 9 AS BIGINT)), 'integracion-azure',
       CASE WHEN k = 1 THEN 'ListBucket' ELSE 'GetObject' END, 'banco/', '203.0.113.45'
FROM range(1, 37) t(k);

-- Rangos de direcciones de Azure usados por el trabajador (simplificado para la prueba).
CREATE OR REPLACE TABLE rangos_azure AS SELECT * FROM (VALUES ('20.201.'), ('20.206.'), ('191.233.')) t(prefijo);

-- ---------- Cobertura: eventos ingeridos por fuente y día ----------
CREATE OR REPLACE TABLE ingesta_diaria AS
SELECT f.fuente, d.dia, CAST(f.base * (0.85 + 0.3 * u(d.nd * 13 + f.k, 'ing')) AS BIGINT) AS eventos
FROM dias d CROSS JOIN (VALUES
  (1, 'Entra ID · inicios de sesión', 1500), (2, 'Entra ID · auditoría y PIM', 300),
  (3, 'Azure · registro de actividad', 2000), (4, 'Azure SQL · auditoría de datos', 320000),
  (5, 'AWS · CloudTrail administración', 5000), (6, 'AWS · CloudTrail datos de S3', 500)
) f(k, fuente, base)
-- S-09: la auditoría de Azure SQL dejó de llegar dos días (falla del envío).
WHERE NOT (f.k = 4 AND d.dia IN (DATE '2026-03-14', DATE '2026-03-15'));

-- ---------- Alertas (H7) ----------
CREATE OR REPLACE TABLE alertas AS
SELECT 10000 + k AS id_alerta,
       TIMESTAMP '2026-08-30 00:00:00' + to_minutes(CAST(n(k, 'al', 131040) AS BIGINT)) AS creada,
       (ARRAY['Inicio de sesión desde ubicación inusual', 'Cambio de regla de firewall', 'Escaneo de puertos en el borde',
              'Lectura inusual en base de datos', 'Asignación de rol', 'Fallo de autenticación repetido'])[1 + n(k, 'reg', 6)] AS regla,
       1 + n(k, 'sev', 3) AS severidad, CAST(NULL AS VARCHAR) AS responsable,
       CASE WHEN u(k, 'est') < 0.8 THEN 'Nueva' ELSE 'En curso' END AS estado,
       CAST(NULL AS TIMESTAMP) AS cerrada_en, CAST(NULL AS VARCHAR) AS revisado_por, CAST(NULL AS VARCHAR) AS clasificacion
FROM range(1, 1241) t(k);

-- Alerta de la regla de emergencia (D-11) por el uso sembrado S-12.
INSERT INTO alertas VALUES
  (9001, TIMESTAMP '2026-06-14 03:16:02', 'Uso de cuenta de emergencia', 0, 'Seguridad (turno)', 'Cerrada',
   TIMESTAMP '2026-06-14 10:21:00', 'EMP-027', 'Emergencia real: acceso condicional bloqueó a los administradores');

-- ---------- Matriz de roles del DISEÑO e intentos de acceso (V-01) ----------
CREATE OR REPLACE TABLE matriz_roles AS SELECT * FROM (VALUES
  ('operacion-plataforma', 'produccion', 'AKS y Service Bus', 'escribir (elegible, 2 h)'),
  ('administracion-datos', 'produccion', 'Azure SQL', 'escribir (elegible, 2 h)'),
  ('soporte-proveedores', 'produccion', 'AKS', 'leer (elegible, 2 h)'),
  ('desarrollo', 'preproduccion', 'todos', 'escribir'),
  ('desarrollo', 'laboratorio', 'todos', 'escribir'),
  ('desarrollo', 'produccion', 'métricas', 'leer'),
  ('seguridad-auditoria', 'auditoria', 'registros', 'administrar'),
  ('seguridad-auditoria', 'produccion', 'registros', 'leer'),
  ('pipeline-produccion', 'produccion', 'AKS', 'desplegar'),
  ('trabajador-conciliacion', 'aws', 'bucket banco/', 'leer'),
  ('trabajador-conciliacion', 'aws', 'bucket conciliacion/', 'escribir')
) t(perfil, ambiente, recurso, permiso);

CREATE OR REPLACE TABLE intentos_acceso AS SELECT * FROM (VALUES
  (1, 'desarrollo', 'produccion', 'Azure SQL', 'leer', false),
  (2, 'desarrollo', 'preproduccion', 'todos', 'escribir', true),
  (3, 'desarrollo', 'produccion', 'métricas', 'leer', true),
  (4, 'soporte-proveedores', 'produccion', 'Azure SQL', 'leer', false),
  (5, 'soporte-proveedores', 'produccion', 'AKS', 'leer (elegible, 2 h)', true),
  (6, 'operacion-plataforma', 'produccion', 'Azure SQL', 'escribir', false),
  (7, 'operacion-plataforma', 'produccion', 'AKS y Service Bus', 'escribir (elegible, 2 h)', true),
  (8, 'administracion-datos', 'produccion', 'Azure SQL', 'escribir (elegible, 2 h)', true),
  (9, 'administracion-datos', 'auditoria', 'registros', 'administrar', false),
  (10, 'seguridad-auditoria', 'produccion', 'Azure SQL', 'escribir', false),
  (11, 'seguridad-auditoria', 'auditoria', 'registros', 'administrar', true),
  (12, 'pipeline-produccion', 'produccion', 'Azure SQL', 'escribir', false),
  (13, 'pipeline-produccion', 'produccion', 'AKS', 'desplegar', true),
  (14, 'pipeline-produccion', 'auditoria', 'registros', 'administrar', false),
  (15, 'trabajador-conciliacion', 'aws', 'bucket banco/', 'leer', true),
  (16, 'trabajador-conciliacion', 'aws', 'bucket banco/', 'borrar', false),
  (17, 'trabajador-conciliacion', 'aws', 'bucket conciliacion/', 'escribir', true),
  (18, 'trabajador-conciliacion', 'produccion', 'Azure SQL', 'leer', false)
) t(id_intento, perfil, ambiente, recurso, permiso, esperado_permitido);

-- ---------- Casos sembrados (para medir la eficacia, E-01) ----------
CREATE OR REPLACE TABLE casos_sembrados AS SELECT * FROM (VALUES
  ('S-01', 'P-01', 'Clave IAM con 34 meses sin rotación, replicada en 4 lugares'),
  ('S-02', 'P-01', 'Clave IAM usada desde una dirección que no es de Azure'),
  ('S-03', 'P-02', '14 propietarios permanentes sin aprobación, vigencia ni revisión'),
  ('S-04', 'P-03', 'Proveedores con un solo factor durante 11 meses'),
  ('S-05', 'P-03', 'Administradores sin MFA desde la red corporativa'),
  ('S-06', 'P-04', 'Despliegues de producción sin ejecutor individual'),
  ('S-07', 'P-04', 'svc_deploy usada de forma interactiva desde redes externas'),
  ('S-08', 'P-05', 'Exportación masiva desde la copia sin enmascarar'),
  ('S-09', 'P-06', 'Dos días sin auditoría de Azure SQL'),
  ('S-10', 'P-07', 'Tres eventos borrados después del sellado'),
  ('S-11', 'P-08', '1.240 alertas sin responsable ni cierre'),
  ('S-12', 'P-09', 'Uso de una cuenta de emergencia'),
  ('S-13', 'P-10', 'Lectura masiva de tokens fuera de horario'),
  ('S-14', 'P-10', 'Proveedor consulta transacciones sin ticket'),
  ('S-15', 'ninguna', 'Lectura anómala de la propia API de autorización (fuera del alcance del procedimiento)')
) t(caso, prueba, descripcion);

SELECT 'identidades' AS tabla, count(*) AS filas FROM identidades
UNION ALL SELECT 'inicios_sesion', count(*) FROM inicios_sesion
UNION ALL SELECT 'accesos_datos', count(*) FROM accesos_datos
UNION ALL SELECT 'despliegues', count(*) FROM despliegues
UNION ALL SELECT 'eventos_s3', count(*) FROM eventos_s3
UNION ALL SELECT 'alertas', count(*) FROM alertas
UNION ALL SELECT 'ingesta_diaria', count(*) FROM ingesta_diaria;
