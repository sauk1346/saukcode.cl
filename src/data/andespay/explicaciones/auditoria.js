export default {
  id: "auditoria",
  titulo: "Auditoría",
  resumen:
    "Es el procedimiento que responde la pregunta del banco: quién accedió a los datos de tarjeta y con qué privilegio en los últimos 12 meses. Como AndesPay nunca guardó esos registros, el módulo crea un año de datos sintéticos con 15 situaciones plantadas a propósito y ejecuta 14 consultas SQL que deben encontrarlas. Cada consulta deja un papel de trabajo que otro auditor puede repetir.",
  comoEs: "esconder objetos antes de un simulacro, para comprobar que la revisión los halla.",
  comoEsOrigen: "glosario",
  archivos: [
    {
      ruta: "auditoria/01_generar_datos.sql",
      lenguaje: "sql",
      titulo: "01 · Generar los datos sintéticos",
      enUnaFrase:
        "Crea una base de datos con 12 meses de registros inventados y planta en ella 15 casos que las pruebas deben encontrar.",
      comoEs: "los billetes de un juego de mesa: sirven para practicar, no son plata.",
      comoEsOrigen: "glosario",
      remedia: ["H1", "H2", "H3", "H4", "H5", "H7"],
      bloques: [
        {
          desde: 1,
          hasta: 27,
          titulo: "Qué son estos datos y qué no son",
          texto:
            "La cabecera lo dice sin rodeos: son [[Datos sintéticos]], no registros reales de AndesPay. El caso no entrega registros y no hay forma de reconstruir un año de accesos que nunca se anotó. Por eso se inventa el año que pide el banco (29-11-2025 a 28-11-2026) **como si** el plan de registros ya existiera. Los accesos, en cambio, copian los problemas del caso: la clave de 2023, los 14 propietarios, la MFA parcial, la cuenta `svc_deploy`, la copia sin enmascarar y las 1.240 alertas. No hay números de tarjeta ni personas reales: solo códigos como `EMP-018` o `PROV-B`.",
          detalle:
            "Decisión D-12. Motor DuckDB 2.0.1, local y sin conexión. Las cifras del caso que usa están en las líneas 19 a 22: 240 colaboradores (36 en tecnología), 14 propietarios permanentes, clave IAM con 34 meses sin rotación, excepción de MFA de 11 meses, copia de producción de hace 5 semanas, 1.240 alertas en 3 meses, 4,8 millones de transacciones al mes y cierre a las 06:00. No usa números al azar: cada valor sale de `hash(fila, 'sal')`, así que siempre se generan los mismos datos.",
        },
        {
          desde: 28,
          hasta: 37,
          titulo: "Dos funciones auxiliares y el calendario",
          texto:
            "Primero define dos funciones pequeñas que fabrican valores que parecen al azar, pero que salen siempre iguales. Luego crea la tabla `dias` con los 365 días del período auditado y marca cuáles son hábiles (lunes a viernes). Casi todas las tablas siguientes se construyen recorriendo ese calendario.",
          detalle:
            "`u(i, sal)` devuelve un número entre 0 y 1; `n(i, sal, m)` devuelve un entero entre 0 y m−1. Ambas usan `hash()`, por eso el resultado es repetible. El rango va del 29-11-2025 al 28-11-2026 (el límite superior, 29-11-2026, no se incluye).",
        },
        {
          desde: 38,
          hasta: 56,
          titulo: "Quiénes existen: las identidades",
          texto:
            "Crea a las 240 personas de AndesPay como `EMP-001` a `EMP-240`. Las primeras 36 son de tecnología y cada una tiene una función (desarrollo, operación, base de datos, seguridad, calidad, arquitectura, soporte); el resto es de negocio. Después agrega 8 identidades que no son empleados: dos proveedores, la cuenta compartida `svc_deploy`, dos cuentas de emergencia, el usuario de AWS `integracion-azure` y dos programas (la API de autorización y la conciliación).",
          detalle:
            "Total: 248 filas, como confirma el conteo final. Las dos cuentas de emergencia (`EMERG-1` y `EMERG-2`) no existen hoy en AndesPay: son del diseño (D-11) y se incluyen para poder probar su detección en P-09.",
        },
        {
          desde: 57,
          hasta: 61,
          titulo: "Los 14 propietarios permanentes",
          texto:
            "Separa en una tabla a las 14 identidades que hoy tienen el rol más alto sobre producción: `svc_deploy`, los dos proveedores y 11 personas de tecnología (`EMP-015` a `EMP-025`). Es el hallazgo H2 del caso, puesto en datos.",
          detalle:
            "En el informe estos 14 accesos se tratan uno por uno como P-01 a P-14 (decisión D-07, Anexo F). La prueba P-02 reconstruye esa misma numeración.",
        },
        {
          desde: 62,
          hasta: 77,
          titulo: "Qué permisos tiene cada uno hoy",
          texto:
            "Arma la tabla de asignaciones de roles. A los 14 propietarios les da el rol `Owner` sobre producción, permanente, sin fecha de término, sin aprobador y sin revisión: los tres vacíos que después cuenta P-02. Para comparar, agrega asignaciones bien hechas: desarrollo y calidad pueden escribir en preproducción, y seguridad y arquitectura solo pueden leer producción, con aprobación de la jefatura y una revisión registrada.",
          detalle:
            "Los campos `fin`, `aprobado_por` y `ultima_revision` quedan en `NULL` (vacíos) para los propietarios. La fecha de inicio de cada asignación es sintética: sale de `hash`, no del caso.",
        },
        {
          desde: 78,
          hasta: 91,
          titulo: "Inventario de credenciales (H1)",
          texto:
            "Lista cuatro credenciales. Dos son el problema: la [[Clave IAM]] `integracion-azure`, creada el 29-12-2023, nunca rotada y copiada en cuatro lugares (la configuración de la aplicación y tres pipelines), y la contraseña de `svc_deploy`, que conoce todo Operaciones. Las otras dos son certificados guardados en Key Vault y renovados dentro del plazo: sirven de contraste para que la prueba P-01 también tenga casos que cumplen.",
          detalle:
            "La columna `ubicaciones` separa los lugares con punto y coma; P-01 los cuenta con `string_split`. El alcance de la clave es `s3:*` sobre el bucket de conciliación: puede hacer cualquier cosa con esos archivos.",
        },
        {
          desde: 92,
          hasta: 113,
          titulo: "Inicios de sesión de las personas (H3)",
          texto:
            "Genera los inicios de sesión de cada persona en cada día hábil, con hora, red (corporativa o externa), dirección IP y aplicación. Al final aplica la regla actual de AndesPay: solo se pide un segundo factor (un SMS) a los administradores que entran desde fuera de la red corporativa. Todos los demás entran solo con contraseña, incluidos los administradores cuando están en la oficina.",
          detalle:
            "Supuestos de la simulación: 92 % de asistencia, entrada entre las 08:00 y las 10:29, 78 % desde la red corporativa. La columna `metodo` se rellena con `CASE WHEN es_admin AND red = 'externa' THEN 'sms' ELSE 'contraseña'`. Esto siembra el caso S-05.",
        },
        {
          desde: 114,
          hasta: 138,
          titulo: "Proveedores, svc_deploy y la cuenta de emergencia",
          texto:
            "Agrega tres grupos de inicios de sesión especiales. Los proveedores entran dos o tres días al mes; hasta el 27-12-2025 con SMS y, desde la excepción del 28-12-2025, solo con contraseña (caso S-04). La cuenta `svc_deploy` aparece 12 veces iniciando sesión a mano, de noche y desde redes externas (caso S-07). Y la cuenta `EMERG-1` se usa una sola vez, el 14-06-2026 a las 03:12:41, con una llave FIDO2 (caso S-12). Al final guarda la regla de excepción de MFA para proveedores, sin fecha de término y sin aprobador.",
          detalle:
            "Los 12 inicios de `svc_deploy` se generan cada 25 días a partir del 12-01-2026. La tabla `excepciones_acceso_condicional` representa lo que mostraría el registro de auditoría de Entra ID.",
        },
        {
          desde: 139,
          hasta: 147,
          titulo: "Despliegues sin nombre (H4)",
          texto:
            "Crea el historial de los pipelines: despliegues en días hábiles hacia producción, preproducción y laboratorio. Todos usan la misma identidad, `svc_deploy`, y la columna `ejecutor_individual` queda vacía. Es decir, de ningún despliegue se sabe qué persona lo lanzó (caso S-06).",
          detalle:
            "Hay cuatro pipelines (uno de producción, dos de preproducción, uno de laboratorio) y cada uno despliega con 70 % de probabilidad por día hábil, alrededor de las 19:00. El conteo final da 762 despliegues.",
        },
        {
          desde: 148,
          hasta: 163,
          titulo: "Accesos normales a los datos de tarjeta",
          texto:
            "Define la tabla central del módulo, `accesos_datos`: cada fila es una consulta a la base con fecha, ambiente, tabla, identidad, IP, acción, filas leídas y ticket. La llena primero con la actividad normal de producción: las 11 personas propietarias consultan `transacciones` y `tokens_tarjeta` en horario de oficina, pocas filas por vez. Cerca de tres de cada cuatro consultas llevan un ticket `CHG-` que las justifica.",
          detalle:
            "Horario simulado: de 09:00 a 17:59. Entre 1 y 400 filas por consulta. La función «base de datos» consulta mucho más que el resto (probabilidad 0,8 contra 0,18). Probabilidad de tener ticket: 72 %. La API de autorización no está aquí: se registra aparte, resumida por día.",
        },
        {
          desde: 164,
          hasta: 184,
          titulo: "Proveedores, migraciones y la copia en preproducción (H5)",
          texto:
            "Añade tres tipos más de actividad. Los proveedores consultan `transacciones` en sus días de soporte, siempre con un ticket `INC-`. La cuenta `svc_deploy` hace un cambio de estructura (`ALTER`) una vez por semana a las 21:00. Y desde el 24-10-2026 aparece el problema del hallazgo H5: desarrollo y calidad consultan en preproducción la tabla `copia_prod_tarjetas`, que es una copia de producción sin enmascarar, y lo hacen sin ticket.",
          detalle:
            "La fecha 24-10-2026 corresponde a las «5 semanas» del caso contadas desde el 28-11-2026. Los `ALTER` de `svc_deploy` no leen filas (`filas = 0`), por eso P-10 no los marca como lectura fuera de horario.",
        },
        {
          desde: 185,
          hasta: 196,
          titulo: "Tres casos sembrados en los accesos",
          texto:
            "Aquí se plantan a mano tres situaciones sospechosas. **S-08**: `EMP-007` saca 48.000 filas de la copia sin enmascarar el 10-11-2026. **S-14**: el proveedor `PROV-B` consulta 2.400 transacciones el 22-07-2026 sin ticket. **S-13**: `EMP-018` hace 12 consultas de 15.000 filas cada una a los tokens de tarjeta, de madrugada, el 03-09-2026.",
          detalle:
            "Las 12 consultas de S-13 empiezan a las 02:42 y van separadas por 83 segundos; todas caen en la hora de las 02:00. Suman 180.000 filas. Más abajo, el caso S-10 borra tres de ellas, por eso P-10 solo ve 9 consultas y 135.000 filas.",
        },
        {
          desde: 197,
          hasta: 203,
          titulo: "La API se resume por día (y el caso que nadie detecta)",
          texto:
            "La API de autorización lee millones de filas, así que no se guarda evento por evento: solo un total por día, cercano a 160.000 lecturas. El 05-10-2026 se planta el caso **S-15**: ese día la API lee un 38 % más sin causa de negocio. Se siembra sabiendo que ninguna prueba lo va a encontrar, para poder declarar con honestidad qué no cubre el procedimiento.",
          detalle:
            "Es la respuesta a la pregunta 5 del banco y está tratada en E7.4 del informe. Las 160.000 lecturas diarias salen de 4,8 millones de transacciones al mes.",
        },
        {
          desde: 204,
          hasta: 215,
          titulo: "Sellar cada hora y después borrar tres eventos",
          texto:
            "Este bloque prepara la prueba de integridad. Calcula una [[Huella (SHA-256)]] de cada evento, junta las de cada hora y calcula una huella de la hora completa. Esa tabla, `resumen_horario`, representa lo que quedaría guardado en el archivo inmutable. **Después** del sellado, la última línea borra tres eventos de la lectura masiva de las 02:00 (caso **S-10**). Así la tabla de accesos y el resumen sellado dejan de coincidir, y P-07 debe notarlo.",
          detalle:
            "La macro `huella_evento` une con `|` el identificador, la fecha, la identidad, la tabla, la acción y las filas, y aplica `sha256`. El orden importa: primero se crea `resumen_horario` (línea 208) y luego se ejecuta el `DELETE` (línea 214).",
        },
        {
          desde: 216,
          hasta: 235,
          titulo: "Eventos del bucket de AWS y la clave usada desde fuera",
          texto:
            "Simula lo que registraría [[CloudTrail]] sobre el bucket de conciliación: cada día el banco deja un archivo y la identidad `integracion-azure` lo lee y sube el resultado, siempre desde direcciones de Azure. Luego planta el caso **S-02**: el 07-04-2026 a las 19:22, la misma clave hace 36 solicitudes desde la dirección `203.0.113.45`, que no es de Azure. Primero lista el contenido y después descarga archivos del banco. La tabla `rangos_azure` guarda los prefijos de direcciones que se consideran legítimos.",
          detalle:
            "Las 36 solicitudes van cada 9 segundos: un `ListBucket` y 35 `GetObject` sobre el prefijo `banco/`. Los rangos de Azure están simplificados para la prueba (tres prefijos), como advierte el comentario.",
        },
        {
          desde: 236,
          hasta: 246,
          titulo: "Cuántos registros llegan por día (y dos días que faltan)",
          texto:
            "Crea una estadística de ingesta: cuántos eventos llegaron cada día desde cada una de las seis fuentes de registro. La última condición quita a propósito dos días de la auditoría de Azure SQL, el 14 y el 15 de marzo de 2026, como si el envío hubiera fallado (caso **S-09**). P-06 debe encontrar ese hueco.",
          detalle:
            "Las seis fuentes y su volumen base diario: inicios de sesión de Entra ID (1.500), auditoría y PIM de Entra ID (300), registro de actividad de Azure (2.000), auditoría de datos de Azure SQL (320.000), CloudTrail de administración (5.000) y CloudTrail de datos de S3 (500). Son 6 × 365 − 2 = 2.188 filas.",
        },
        {
          desde: 247,
          hasta: 262,
          titulo: "Las 1.240 alertas sin dueño (H7)",
          texto:
            "Genera 1.240 alertas en los últimos tres meses, repartidas en seis reglas (inicio de sesión inusual, cambio de firewall, escaneo de puertos, etc.). Ninguna tiene responsable ni fecha de cierre: están en estado «Nueva» o «En curso» (caso **S-11**). Aparte agrega una alerta distinta, la del uso de la cuenta de emergencia: se creó a las 03:16:02, la revisó `EMP-027` y se cerró a las 10:21 como emergencia real. Esa sí está bien atendida y es la que mide P-09.",
          detalle:
            "Las alertas se reparten desde el 30-08-2026 a lo largo de 131.040 minutos (91 días). El 80 % queda en «Nueva». La alerta de emergencia lleva el identificador 9001 y corresponde a la regla del diseño (D-11).",
        },
        {
          desde: 263,
          hasta: 277,
          titulo: "La matriz de roles del diseño",
          texto:
            "Escribe como tabla la matriz de roles que propone el informe: qué perfil puede hacer qué, sobre qué recurso y en qué ambiente. Son 11 permisos. Por ejemplo, desarrollo puede escribir en preproducción y laboratorio, pero en producción solo lee métricas; el trabajador de conciliación solo lee `banco/` y escribe en `conciliacion/`. Todo lo que no aparece en esta lista se considera prohibido.",
          detalle:
            "«Elegible, 2 h» significa que el permiso no está activo: hay que pedirlo y dura dos horas. Ojo: esta tabla describe el **diseño**, no el estado actual de AndesPay.",
        },
        {
          desde: 278,
          hasta: 298,
          titulo: "18 intentos de acceso con su resultado esperado",
          texto:
            "Lista 18 intentos de acceso para poner a prueba la matriz. Cada uno dice quién intenta, qué quiere hacer y si **debería** permitirse (`true`) o rechazarse (`false`). Hay 9 de cada tipo. Por ejemplo, el intento 1 (desarrollo quiere leer Azure SQL de producción) debe rechazarse, y el 16 (el trabajador de conciliación quiere borrar en `banco/`) también.",
          detalle:
            "La prueba V-01 compara cada intento con la matriz. Los intentos 9, 10 y 14 prueban la separación de funciones: quien administra datos o despliega no administra los registros, y quien audita no escribe en la base.",
        },
        {
          desde: 299,
          hasta: 317,
          titulo: "La lista oficial de casos sembrados",
          texto:
            "Deja por escrito los 15 [[Casos sembrados]], de S-01 a S-15, cada uno con la prueba que debería encontrarlo. Es la «hoja de respuestas» del simulacro: E-01 la usa para calcular cuántos casos detectó el procedimiento. El último, S-15, figura con la prueba «ninguna»: se declara de antemano que queda fuera del alcance.",
          detalle:
            "Reparto: P-01 (S-01, S-02), P-02 (S-03), P-03 (S-04, S-05), P-04 (S-06, S-07), P-05 (S-08), P-06 (S-09), P-07 (S-10), P-08 (S-11), P-09 (S-12), P-10 (S-13, S-14).",
        },
        {
          desde: 318,
          hasta: 324,
          titulo: "Conteo final de control",
          texto:
            "Al terminar, cuenta las filas de las tablas principales. El resultado se guarda en `resultados/00_generacion.txt` y sirve para comprobar que la generación salió completa: 248 identidades, 57.568 inicios de sesión, 3.286 accesos a datos, 762 despliegues, 1.131 eventos de S3, 1.241 alertas y 2.188 filas de ingesta.",
          detalle:
            "Las 1.241 alertas son las 1.240 sin cierre más la de emergencia. Los 3.286 accesos ya descuentan los tres eventos borrados por el caso S-10.",
        },
      ],
      preguntas: [
        {
          p: "¿Los datos son reales?",
          r: "No: 12 meses sintéticos, en tablas simplificadas con los campos que necesita cada prueba, y 15 casos sembrados; se declara en el informe y en el informe al banco (E6.4, Anexo E).",
        },
      ],
    },
    {
      ruta: "auditoria/ejecutar.sh",
      lenguaje: "bash",
      titulo: "ejecutar.sh · Correr las pruebas y dejar el acta",
      enUnaFrase:
        "Genera los datos si faltan, ejecuta cada consulta y guarda un papel de trabajo con la fecha, la versión del motor y las huellas SHA-256.",
      comoEs: "el acta de una revisión: otro auditor puede repetirla.",
      comoEsOrigen: "glosario",
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 8,
          titulo: "Para qué sirve y cómo se usa",
          texto:
            "Es el programa que hace funcionar todo el módulo. Sin argumentos ejecuta las 14 pruebas; con un nombre como `P-07` ejecuta solo esa y la muestra en pantalla; con `--regenerar` borra la base y la crea de nuevo. Cada prueba deja un [[Papel de trabajo]] en la carpeta `resultados/`.",
          detalle:
            "El comentario cita NIST SP 800-53A Rev. 5, método «probar»: el papel de trabajo guarda consulta, resultado, fecha, versión del motor y huellas para que otro auditor pueda repetir la prueba.",
        },
        {
          desde: 9,
          hasta: 15,
          titulo: "Preparación: dónde está DuckDB",
          texto:
            "Le pide al intérprete que se detenga ante cualquier error, se ubica en su propia carpeta y busca el programa DuckDB en tres lugares posibles. También fija el nombre de la base de datos (`andespay.duckdb`) y crea la carpeta de resultados si no existe.",
          detalle:
            "`set -euo pipefail` corta la ejecución si un comando falla o si se usa una variable no definida. DuckDB es un motor SQL que funciona como un solo archivo, sin servidor.",
        },
        {
          desde: 16,
          hasta: 22,
          titulo: "Generar los datos solo si hace falta",
          texto:
            "Si pediste `--regenerar`, borra la base. Después, si la base no existe, ejecuta `01_generar_datos.sql` para crearla y guarda el conteo final en `resultados/00_generacion.txt`. Si la base ya existe, este paso se salta: las pruebas siempre corren sobre los mismos datos.",
        },
        {
          desde: 23,
          hasta: 29,
          titulo: "Ejecutar cada consulta en modo solo lectura",
          texto:
            "Anota la versión de DuckDB y recorre los archivos de la carpeta `consultas/`. Cada consulta se ejecuta con la base abierta en modo **solo lectura**, de manera que una prueba no puede modificar los datos que revisa. Si la consulta falla o el resultado contiene un mensaje de error, el programa se detiene y lo muestra.",
          detalle:
            "La opción `-readonly` es la que impide escribir. El patrón `consultas/${1:-}*.sql` toma todas las consultas o solo las que empiezan con el nombre indicado.",
        },
        {
          desde: 30,
          hasta: 40,
          titulo: "Escribir el papel de trabajo",
          texto:
            "Arma el archivo final de cada prueba. Primero escribe el encabezado: nombre de la prueba, fecha y hora, versión del motor, la advertencia «Datos: SINTÉTICOS» y dos huellas SHA-256, una de la consulta y otra del resultado. Debajo pega el resultado. Con esas huellas, cualquiera puede comprobar que la consulta no cambió y que al repetirla obtiene exactamente lo mismo.",
          detalle:
            "Las huellas se calculan con `sha256sum`. Si ejecutaste una sola prueba, además muestra en pantalla la consulta y su resultado; si ejecutaste todas, solo imprime «ok» y el nombre.",
        },
      ],
      preguntas: [
        {
          p: "¿Por qué SQL y no KQL?",
          r: "Para ejecutar en vivo sin conexión; la traducción a KQL está en el Anexo D.",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/P-01_credenciales_estaticas.sql",
      lenguaje: "sql",
      titulo: "P-01 · Credenciales estáticas",
      enUnaFrase: "¿Quedan claves de larga duración sin rotar, y alguien las usó desde un lugar que no corresponde?",
      comoEs: "una llave que nadie cambia hace casi tres años y que tiene copias en cuatro lugares.",
      comoEsOrigen: "glosario",
      remedia: ["H1"],
      resultado: "auditoria/resultados/P-01_credenciales_estaticas.txt",
      lectura:
        "La primera tabla revisa cuatro credenciales. Dos **no cumplen**: la clave IAM `integracion-azure`, con 34 meses sin rotar y copiada en 4 lugares, y la contraseña de `svc_deploy`, con 29 meses. Los dos certificados cumplen (11 y 9 meses, bajo el límite de 12). La segunda tabla muestra el uso sospechoso: 36 solicitudes con la clave IAM el 07-04-2026, entre las 19:22 y las 19:27, desde la dirección `203.0.113.45`, que no es de Azure. Listó el bucket y descargó archivos del prefijo `banco/`.",
      bloques: [
        {
          desde: 1,
          hasta: 6,
          titulo: "Qué pregunta responde",
          texto:
            "Busca toda [[Credencial estática]] que lleve demasiado tiempo sin cambiarse. El criterio es claro: ninguna clave o contraseña debe pasar de 90 días sin rotación ni estar copiada en más de un lugar. Los certificados guardados en Key Vault tienen un plazo más largo: 12 meses.",
          detalle:
            "Controles NIST SP 800-53 Rev. 5: IA-5 (gestión de autenticadores) e IA-5(1). Fuentes: inventario de credenciales (Key Vault, IAM) y eventos de datos de CloudTrail. En el diseño objetivo no debe existir ninguna clave estática (E4.3).",
        },
        {
          desde: 7,
          hasta: 13,
          titulo: "Antigüedad y copias de cada credencial",
          texto:
            "Para cada credencial calcula cuántos meses lleva sin rotar y en cuántos lugares está copiada. Después le pone la nota: «cumple» o «NO CUMPLE». Si la credencial nunca se rotó, cuenta desde la fecha de creación.",
          detalle:
            "`coalesce(ultima_rotacion, creada)` usa la fecha de creación cuando no hay rotación. `date_sub('month', ...)` cuenta los meses hasta el 28-11-2026. `string_split(ubicaciones, ';')` separa los lugares y `len` los cuenta. El `CASE` aplica el umbral de 12 meses a los certificados y de 90 días al resto.",
        },
        {
          desde: 14,
          hasta: 21,
          titulo: "¿Se usó la clave desde fuera de Azure?",
          texto:
            "La clave IAM solo debería usarla el programa de conciliación, que vive en Azure. Esta consulta busca en los eventos del bucket cualquier uso de esa clave desde una dirección que **no** pertenezca a Azure. Si aparece algo, es señal de una posible filtración: alguien más tiene la clave.",
          detalle:
            "`NOT EXISTS` con `starts_with(e.ip, r.prefijo)` descarta las direcciones que empiezan con algún prefijo de `rangos_azure`. Encuentra el caso sembrado S-02.",
        },
      ],
      preguntas: [
        {
          p: "¿Qué haría primero?",
          r: "Eliminar la clave IAM (7 días) y la copia sin enmascarar (48 horas) (E7.5).",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/P-02_propietarios_permanentes.sql",
      lenguaje: "sql",
      titulo: "P-02 · Propietarios permanentes",
      enUnaFrase: "¿Quién es propietario de producción sin aprobación, sin fecha de término y sin revisión?",
      comoEs: "tener la llave maestra del edificio para siempre.",
      comoEsOrigen: "glosario",
      remedia: ["H2"],
      resultado: "auditoria/resultados/P-02_propietarios_permanentes.txt",
      lectura:
        "La primera tabla lo resume en una fila: 14 propietarios permanentes; los 14 sin aprobación, los 14 sin vigencia y los 14 sin revisión. De ellos, 2 son proveedores y 1 es una cuenta compartida. La segunda tabla los lista como P-01 a P-14: `svc_deploy`, `PROV-A`, `PROV-B` y las personas `EMP-015` a `EMP-025`. Llevan entre 31 y 66 meses con el rol; todos sin aprobador («—») y «sin fin». El criterio del diseño es 0.",
      bloques: [
        {
          desde: 1,
          hasta: 11,
          titulo: "Contar a los propietarios y sus tres vacíos",
          texto:
            "Cuenta cuántas identidades tienen el rol [[Propietario (Owner)]] sobre producción de forma permanente. En la misma pasada cuenta cuántas no tienen aprobador, cuántas no tienen fecha de término y cuántas nunca fueron revisadas. También separa cuántas son de proveedores y cuántas son cuentas compartidas.",
          detalle:
            "Controles: AC-2 (gestión de cuentas), AC-6(5) (cuentas con privilegios) y AC-6(7) (revisión de privilegios). Fuente: exportación de asignaciones de roles de Azure. `count(*) FILTER (WHERE ...)` cuenta solo las filas que cumplen una condición; `IS NULL` significa «campo vacío».",
        },
        {
          desde: 12,
          hasta: 18,
          titulo: "La lista, uno por uno",
          texto:
            "Muestra a los 14 con nombre de código, tipo y antigüedad en el rol. Les asigna un identificador de P-01 a P-14, ordenando primero la cuenta compartida, luego los proveedores y después las personas. Es la misma numeración que usa la matriz del informe para decidir qué pasa con cada acceso.",
          detalle:
            "`row_number()` numera las filas según el orden indicado y `lpad` completa con ceros (P-01, P-02...). Corresponde al Anexo F (decisión D-07). Las fechas de inicio son sintéticas.",
        },
      ],
      preguntas: [
        {
          p: "¿Qué pasa con las 11 cuentas sin identificar?",
          r: "Elegibles con recertificación en 30 días; si nadie justifica la función, se eliminan (E5.2, Anexo F).",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/P-03_autenticacion_debil.sql",
      lenguaje: "sql",
      titulo: "P-03 · Autenticación débil",
      enUnaFrase: "¿Quién entra a administrar Azure sin un factor resistente al phishing?",
      comoEs: "revisar quién saca plata del cajero solo con la tarjeta, sin que le pidan la clave.",
      comoEsOrigen: "nuevo",
      remedia: ["H3"],
      resultado: "auditoria/resultados/P-03_autenticacion_debil.txt",
      lectura:
        "Ninguna fila cumple. Los 11 propietarios internos iniciaron sesión 2.005 veces desde la red corporativa solo con contraseña, y 609 veces desde fuera con SMS. Los 2 proveedores entraron 73 veces solo con contraseña y 5 veces con SMS (antes de la excepción). La segunda tabla muestra la regla que lo explica: «Excepción temporal de MFA para proveedores externos», creada el 28-12-2025, vigente hace 11 meses, sin fecha de término y sin aprobación registrada; bajo ella ocurrieron los 73 inicios con un solo factor.",
      bloques: [
        {
          desde: 1,
          hasta: 10,
          titulo: "Con qué método entra cada grupo",
          texto:
            "Toma los inicios de sesión al Portal de Azure y los agrupa por tipo de usuario, red y método. Solo da por bueno un método: la llave [[FIDO2]]. Una contraseña sola no cumple, y un SMS tampoco, porque el criterio del diseño exige un factor resistente al phishing desde cualquier red.",
          detalle:
            "Controles: IA-2(1) (multifactor en cuentas con privilegios), IA-2(2) y AC-17 (acceso remoto). Fuente: SigninLogs de Entra ID. Criterio en E4.1. `GROUP BY ALL` agrupa por todas las columnas que no son conteos. Solo mira personas y proveedores; las cuentas compartidas y de emergencia se revisan en P-04 y P-09.",
        },
        {
          desde: 11,
          hasta: 17,
          titulo: "La excepción de los proveedores",
          texto:
            "Muestra la regla que exime a los proveedores de la [[MFA]]: cuándo se creó, cuántos meses lleva vigente, si tiene fecha de término y quién la aprobó. Al lado cuenta cuántos inicios de sesión de proveedores se hicieron solo con contraseña. Una excepción «temporal» sin fecha de término ni aprobador es justamente el hallazgo H3.",
          detalle:
            "La regla viene de la tabla `excepciones_acceso_condicional` (registro de auditoría de Entra ID). El conteo usa una subconsulta: una consulta pequeña dentro de la principal.",
        },
      ],
      preguntas: [
        {
          p: "¿Qué AAL exigen?",
          r: "AAL2 con factor resistente al phishing obligatorio para administración y proveedores; SP 800-63B-4, Sec. 2.2.2 obliga a ofrecerlo en AAL2. No se afirma AAL3 (E4.1).",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/P-04_despliegues_no_atribuibles.sql",
      lenguaje: "sql",
      titulo: "P-04 · Despliegues no atribuibles",
      enUnaFrase: "¿Qué cambios en los sistemas no se pueden atribuir a una persona?",
      comoEs: "una sola tarjeta de acceso que usa todo el equipo: no se sabe quién entró.",
      comoEsOrigen: "glosario",
      remedia: ["H4"],
      resultado: "auditoria/resultados/P-04_despliegues_no_atribuibles.txt",
      lectura:
        "El 100 % de los despliegues carece de ejecutor individual en los tres ambientes: 198 de 198 en laboratorio, 367 de 367 en preproducción y 197 de 197 en producción. La segunda tabla lista 12 inicios de sesión interactivos de `svc_deploy`, del 06-02-2026 al 08-11-2026, todos de noche (entre las 21:31 y las 22:59), desde redes externas, al Portal de Azure y solo con contraseña.",
      bloques: [
        {
          desde: 1,
          hasta: 7,
          titulo: "Despliegues sin persona responsable",
          texto:
            "Cuenta los despliegues por ambiente y, de ellos, cuántos no tienen un ejecutor individual. Como cada [[Pipeline]] usa la cuenta compartida [[svc_deploy]], el registro dice «lo hizo svc_deploy» y nada más. El porcentaje indica qué parte de los cambios no se puede atribuir a nadie.",
          detalle:
            "Controles: IA-2 (identificación única), AU-10 (no repudio) y AC-2 (cuentas compartidas). Fuentes: historial de los pipelines y SigninLogs. Criterio (E4.3): cada despliegue con una identidad federada por ambiente y un aprobador nominal.",
        },
        {
          desde: 8,
          hasta: 11,
          titulo: "Alguien usa la cuenta de servicio a mano",
          texto:
            "Una cuenta de servicio es para programas, no para personas. Esta consulta lista todos los inicios de sesión de `svc_deploy`: si aparece alguno, es que una persona entró con ella al portal. El criterio es que no haya ninguno.",
          detalle: "`id_identidad = 2001` es `svc_deploy`. Encuentra el caso sembrado S-07.",
        },
      ],
      preguntas: [],
    },
    {
      ruta: "auditoria/consultas/P-05_datos_fuera_de_produccion.sql",
      lenguaje: "sql",
      titulo: "P-05 · Datos de tarjeta fuera de producción",
      enUnaFrase: "¿Quién consultó la copia sin enmascarar que quedó en preproducción?",
      comoEs: "ensayar una obra con las joyas verdaderas en vez de las de utilería, y revisar quién las tocó.",
      comoEsOrigen: "nuevo",
      remedia: ["H5"],
      resultado: "auditoria/resultados/P-05_datos_fuera_de_produccion.txt",
      lectura:
        "Desde el 26-10-2026 hubo 183 consultas a la copia, hechas por 18 identidades, que leyeron 65.815 filas en total. La mayor consulta fue de 48.000 filas. La segunda tabla la identifica: `EMP-007`, de desarrollo, el 10-11-2026 a las 16:44, desde la dirección `10.30.4.77`. El criterio es 0 consultas a datos reales fuera de producción.",
      bloques: [
        {
          desde: 1,
          hasta: 6,
          titulo: "Cuánto se consultó la copia",
          texto:
            "En preproducción hay una tabla, `copia_prod_tarjetas`, que es una copia de los datos reales sin enmascarar. Esta consulta resume su uso: desde cuándo se consulta, cuántas veces, por cuántas identidades, cuántas filas se leyeron y cuál fue la consulta más grande.",
          detalle:
            "Controles: AC-3 (aplicación del acceso), AC-4 (flujo de información), SC-28 y PT-2 (autoridad para tratar datos). Fuente: auditoría de Azure SQL de preproducción. Criterio: ítem SE:03.",
        },
        {
          desde: 7,
          hasta: 10,
          titulo: "Las extracciones grandes",
          texto:
            "Lista las consultas de preproducción que leyeron 10.000 filas o más, con fecha, persona, función y dirección IP. Una lectura de ese tamaño ya no parece una prueba normal: parece una exportación.",
          detalle: "El umbral `filas >= 10000` es el mismo que usa P-10 para la lectura masiva. Encuentra el caso sembrado S-08.",
        },
      ],
      preguntas: [
        {
          p: "¿Qué haría primero?",
          r: "Eliminar la clave IAM (7 días) y la copia sin enmascarar (48 horas) (E7.5).",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/P-06_cobertura_de_registros.sql",
      lenguaje: "sql",
      titulo: "P-06 · Cobertura de los registros",
      enUnaFrase: "¿Hay días sin registros en alguna fuente dentro de los 12 meses?",
      comoEs: "revisar que al libro de novedades del conserje no le falte la página de ningún día.",
      comoEsOrigen: "nuevo",
      remedia: ["H6"],
      resultado: "auditoria/resultados/P-06_cobertura_de_registros.txt",
      lectura:
        "Cinco de las seis fuentes cumplen con 365 de 365 días. La que falla es «Azure SQL · auditoría de datos»: 363 de 365, con 2 días faltantes. La segunda tabla dice cuáles: el 14-03-2026 y el 15-03-2026. En el informe esto es el indicador I3: 99,5 % de cobertura.",
      bloques: [
        {
          desde: 1,
          hasta: 9,
          titulo: "Días con datos por fuente",
          texto:
            "Un registro con huecos no sirve para responderle al banco. Esta consulta cuenta, para cada fuente de [[Registros (logs)]], cuántos días del período tienen datos y los compara con los 365 esperados. Si falta aunque sea un día, la fuente queda como «NO CUMPLE».",
          detalle:
            "Controles: AU-2 (eventos registrables), AU-12 (generación) y AU-5 (respuesta a fallas del registro). Fuente: estadística de ingesta del espacio de trabajo (tabla Usage). `WITH esperado AS (...)` guarda el total de días para reutilizarlo.",
        },
        {
          desde: 10,
          hasta: 14,
          titulo: "Cuáles son los días que faltan",
          texto:
            "Cruza cada fuente con cada día del calendario y deja solo las combinaciones para las que no llegó ningún dato. Así el auditor no solo sabe que faltan dos días: sabe exactamente cuáles, y puede preguntar qué pasó.",
          detalle: "`CROSS JOIN` arma todas las combinaciones fuente-día y `NOT EXISTS` conserva las que no tienen fila en `ingesta_diaria`. Encuentra el caso sembrado S-09.",
        },
      ],
      preguntas: [],
    },
    {
      ruta: "auditoria/consultas/P-07_integridad_del_registro.sql",
      lenguaje: "sql",
      titulo: "P-07 · Integridad del registro",
      enUnaFrase: "¿Alguien borró o cambió registros de acceso a datos después de guardados?",
      comoEs: "el sello de un frasco: si alguien lo abrió, se nota.",
      comoEsOrigen: "glosario",
      remedia: ["H6"],
      resultado: "auditoria/resultados/P-07_integridad_del_registro.txt",
      lectura:
        "De 1.828 horas selladas, 1.827 están íntegras y **1 está alterada**. La segunda tabla la muestra: la hora 03-09-2026 02:00 tenía 12 eventos cuando se selló y ahora tiene 9; faltan 3. La huella sellada empieza con `f0405a3658f75790` y la actual con `660f19e82044907c`: no coinciden. Es la hora de la lectura masiva de tokens que marca P-10.",
      bloques: [
        {
          desde: 1,
          hasta: 5,
          titulo: "Qué pregunta responde y cómo",
          texto:
            "Es la prueba que le demuestra al banco que el registro no fue alterado. La idea: cada hora se calcula una huella de todos sus eventos y se guarda en un [[Archivo inmutable]]. Más tarde se vuelve a calcular la huella con lo que hay en la tabla. Si alguien borró o cambió un evento, las dos huellas ya no coinciden.",
          detalle:
            "Controles: [[AU-9]] (protección de la información de auditoría) y AU-9(3) (protección criptográfica). Responde la pregunta 3 del banco. En AWS, lo mismo hace `aws cloudtrail validate-logs` con los archivos de resumen firmados.",
        },
        {
          desde: 6,
          hasta: 14,
          titulo: "Recalcular y contar las horas alteradas",
          texto:
            "La parte `recalculo` vuelve a calcular la huella de cada hora con los eventos actuales. Luego la compara con el resumen sellado y cuenta tres cosas: horas selladas, horas que coinciden y horas que no coinciden.",
          detalle:
            "`date_trunc('hour', ts)` agrupa por hora. `string_agg(... ORDER BY id_evento)` junta las huellas de los eventos siempre en el mismo orden, y `sha256` calcula la huella de la hora. `IS DISTINCT FROM` también detecta el caso en que la hora desapareció por completo, porque el `LEFT JOIN` parte del resumen sellado.",
        },
        {
          desde: 15,
          hasta: 25,
          titulo: "Mostrar la hora alterada",
          texto:
            "Repite el recálculo y esta vez muestra el detalle de cada hora que no coincide: cuántos eventos tenía al sellarse, cuántos tiene ahora, cuántos faltan y el comienzo de las dos huellas. Con eso el auditor sabe dónde mirar.",
          detalle:
            "`left(huella, 16)` muestra solo los primeros 16 caracteres para que la tabla sea legible. Encuentra el caso sembrado S-10: tres eventos borrados después del sellado.",
        },
      ],
      preguntas: [
        {
          p: "¿Qué controles AC, IA y AU sustentan la auditoría y cómo demuestra que el registro no se alteró?",
          r: "AC-2 y AC-6(7) (cuentas y revisión de privilegios), IA-2(1) e IA-5 (MFA y autenticadores), AU-6 (revisión y reporte), AU-9 y AU-9(3) (protección criptográfica de la información de auditoría), AU-11 (retención). Integridad: huella SHA-256 por hora sellada en almacenamiento inmutable; en AWS, `aws cloudtrail validate-logs` sobre los resúmenes firmados y Object Lock en modo cumplimiento. La prueba P-07 encontró 1 hora alterada de 1.828 (E6.3, E6.5).",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/P-08_alertas_sin_cierre.sql",
      lenguaje: "sql",
      titulo: "P-08 · Alertas sin cierre",
      enUnaFrase: "¿Las alertas tienen responsable y se cierran?",
      comoEs: "una alarma que suena todos los días y que nadie va a mirar.",
      comoEsOrigen: "nuevo",
      remedia: ["H7"],
      resultado: "auditoria/resultados/P-08_alertas_sin_cierre.txt",
      lectura:
        "En los últimos 3 meses hubo 1.240 alertas: 0 con responsable, 0 cerradas y 1.003 que nadie revisó nunca (estado «Nueva»). La mediana es de 45 días abiertas. La segunda tabla las reparte por regla, entre 199 y 222 cada una; la más frecuente es «Asignación de rol», con 222 alertas, 78 de ellas de severidad alta. Ninguna regla tiene alertas cerradas.",
      bloques: [
        {
          desde: 1,
          hasta: 9,
          titulo: "El resumen: cuántas, con dueño y cerradas",
          texto:
            "Cuenta las alertas de los últimos tres meses y revisa cuántas tienen responsable, cuántas están cerradas y cuántas siguen en estado «Nueva», es decir, sin que nadie las haya abierto. También calcula cuántos días lleva abierta la alerta típica. Deja fuera la alerta de la cuenta de emergencia, porque esa se evalúa aparte en P-09.",
          detalle:
            "Controles: SI-4 (monitoreo del sistema), IR-4 (manejo de incidentes), IR-5 (seguimiento) y AU-6 (revisión). Fuente: alertas de Azure Monitor / Defender. Criterio (SE:12): 100 % con responsable y críticas revisadas en 24 horas. `median` es el valor del medio: la mitad lleva más días abierta y la mitad menos.",
        },
        {
          desde: 10,
          hasta: 14,
          titulo: "El desglose por tipo de alerta",
          texto:
            "Agrupa las mismas alertas por regla y muestra cuántas hay de cada tipo, cuántas son de severidad alta y cuántas se cerraron. Sirve para ver que el problema no es de una regla ruidosa: ninguna se atiende.",
          detalle: "`severidad = 1` es la más alta en estos datos. Encuentra el caso sembrado S-11.",
        },
      ],
      preguntas: [],
    },
    {
      ruta: "auditoria/consultas/P-09_uso_de_emergencia.sql",
      lenguaje: "sql",
      titulo: "P-09 · Uso de la cuenta de emergencia",
      enUnaFrase: "¿Se detectó cada uso de la cuenta de emergencia, en cuánto tiempo y quién lo revisó?",
      comoEs: "el extintor: nadie lo usa a diario, pero se revisa y, si se usa, suena la alarma.",
      comoEsOrigen: "glosario",
      remedia: [],
      resultado: "auditoria/resultados/P-09_uso_de_emergencia.txt",
      lectura:
        "Hay un solo uso en el año y **cumple**. La cuenta `EMERG-1` inició sesión el 14-06-2026 a las 03:12:41, con llave FIDO2, desde la dirección `198.51.100.23`. La alerta saltó a las 03:16:02, es decir, a los 3,4 minutos (meta: 15). La revisó `EMP-027` a las 7,1 horas (meta: 24) y la clasificó como «Emergencia real: acceso condicional bloqueó a los administradores».",
      bloques: [
        {
          desde: 1,
          hasta: 4,
          titulo: "Qué pregunta responde",
          texto:
            "Una [[Cuenta de emergencia]] casi nunca se usa, así que cada uso debe hacer ruido. Esta prueba comprueba dos plazos: que la alerta salte en menos de 15 minutos y que alguien la revise en menos de 24 horas.",
          detalle:
            "Controles: AC-2(12) (monitoreo de uso atípico de cuentas), AU-6 (revisión) e IR-4. Responde el requerimiento 2 y la pregunta 4 del banco. Fuentes: SigninLogs y las alertas de la regla «Uso de cuenta de emergencia». Los plazos son de la decisión D-11.",
        },
        {
          desde: 5,
          hasta: 14,
          titulo: "Unir cada uso con su alerta y medir los tiempos",
          texto:
            "Toma cada inicio de sesión de una cuenta de emergencia y busca la alerta que se generó en la hora siguiente. Con las dos fechas calcula los minutos que tardó la alerta y las horas que tardó la revisión. Muestra también quién revisó y cómo clasificó el caso. Si un uso no tuviera alerta, aparecería igual en la lista, con los datos de la alerta vacíos y marcado «NO CUMPLE».",
          detalle:
            "`date_diff` mide la diferencia entre dos fechas. El `LEFT JOIN` es lo que conserva los usos sin alerta. Recuerda que es una prueba sobre datos sintéticos: la regla no se desplegó en un Entra ID real.",
        },
      ],
      preguntas: [
        {
          p: "El administrador de emergencia se usó una vez. ¿Cómo se detectó, en cuánto y quién lo revisó?",
          r: "Regla de alerta sobre los inicios de sesión de las dos cuentas (umbral: más de 0). En los datos de prueba: alerta a los 3,4 minutos, revisión por Seguridad (EMP-027) a las 7,1 horas, clasificada como emergencia real. Meta: 15 minutos y 24 horas. Control AC-2(12). Ojo: es una prueba sobre datos sintéticos; en Entra ID real no se desplegó (exige administrar un directorio con P1/P2) (E5.5, P-09).",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/P-10_accesos_a_datos_de_tarjeta.sql",
      lenguaje: "sql",
      titulo: "P-10 · Accesos a datos de tarjeta",
      enUnaFrase: "¿Quién accedió a los datos de tarjeta en producción, cuándo, a qué y con qué justificación?",
      comoEs: "el libro de visitas de una bóveda.",
      comoEsOrigen: "glosario",
      remedia: [],
      resultado: "auditoria/resultados/P-10_accesos_a_datos_de_tarjeta.txt",
      lectura:
        "La primera tabla da un resumen por mes: entre 233 y 281 accesos, de 12 a 14 identidades. Casi todos los meses se leen entre 45.000 y 56.000 filas, pero septiembre de 2026 salta a 182.745: ahí está la anomalía. La segunda tabla nombra las dos excepciones: `PROV-B` consultó 2.400 transacciones el 22-07-2026 a las 15:10 sin ticket, y `EMP-018` leyó 135.000 filas de `tokens_tarjeta` en 9 consultas desde las 02:42 del 03-09-2026, con las tres señales juntas (fuera de horario, lectura masiva y sin ticket). La tercera tabla da el dato de contexto: 886 de 3.016 consultas de personas no tienen ticket, el 29,4 %.",
      bloques: [
        {
          desde: 1,
          hasta: 4,
          titulo: "Qué pregunta responde y qué señales busca",
          texto:
            "Es la prueba central del procedimiento: revisa cada acceso a las tablas `transacciones` y `tokens_tarjeta` de producción. Busca tres señales de alerta: acceso fuera de horario (antes de las 07:00 o después de las 21:00), acceso sin [[Ticket]] y [[Lectura masiva]] (10.000 filas o más en una hora).",
          detalle:
            "Controles: AU-3 (contenido de los registros), [[AU-6]] (revisión, análisis y reporte) y AC-6(9) (registro del uso de funciones privilegiadas). Responde el requerimiento 7. Excluye a la API de autorización, que se resume por día.",
        },
        {
          desde: 5,
          hasta: 15,
          titulo: "Marcar las señales y resumir por mes",
          texto:
            "La parte `acc` le agrega a cada acceso tres marcas de sí o no, una por señal. Después agrupa por mes y cuenta accesos, identidades, filas leídas y cuántos accesos tienen al menos una señal. Es la vista general que permite ver un mes anormal de un vistazo.",
          detalle:
            "La lectura masiva se calcula con `sum(filas) OVER (PARTITION BY id_identidad, date_trunc('hour', ts))`: suma las filas de la misma identidad en la misma hora, de modo que varias consultas medianas seguidas también cuentan. Las marcas de horario y ticket solo aplican a lecturas (`accion = 'SELECT'`). La suma de los 12 meses da 3.103 accesos, el mismo universo de M-01.",
        },
        {
          desde: 16,
          hasta: 30,
          titulo: "Las excepciones con nombre",
          texto:
            "Vuelve a marcar las señales y ahora lista los casos que merecen investigación, agrupados por identidad, tabla y día. Muestra desde qué hora, cuántas consultas, cuántas filas y qué señales se juntan. Incluye todo acceso fuera de horario o masivo; la falta de ticket por sí sola se lista solo cuando quien consulta no es una persona de la empresa (por ejemplo, un proveedor).",
          detalle:
            "`bool_or` responde «¿alguna fila del grupo tiene la marca?» y `concat_ws(' + ', ...)` junta los nombres de las señales. Encuentra los casos sembrados S-13 y S-14. `EMP-018` aparece con 9 consultas y no 12 porque tres eventos fueron borrados (lo detecta P-07).",
        },
        {
          desde: 31,
          hasta: 36,
          titulo: "Cuántas consultas de personas no tienen ticket",
          texto:
            "Calcula qué porcentaje de las consultas hechas por personas en producción no tiene ticket. Es un dato de contexto para el informe. El comentario lo aclara: no todas son incidentes, pero sí muestran que hoy la justificación no es obligatoria.",
        },
      ],
      preguntas: [],
    },
    {
      ruta: "auditoria/consultas/M-01_muestra_para_el_banco.sql",
      lenguaje: "sql",
      titulo: "M-01 · Muestra para el banco",
      enUnaFrase: "¿Qué accesos se revisan uno por uno para el informe al banco, y cómo se eligen?",
      comoEs: "sacar los mismos números de una tómbola cada vez que se repite el sorteo.",
      comoEsOrigen: "glosario",
      remedia: [],
      resultado: "auditoria/resultados/M-01_muestra_para_el_banco.txt",
      lectura:
        "El universo son 3.103 accesos. Se revisan 156: los 96 de alto riesgo (el 100 %) más 60 elegidos al azar (5 por mes). De esos 60, 18 no tenían ticket. La segunda tabla es el extracto que va en el informe al banco, un acceso por mes: 12 filas, de las cuales 9 están «conforme» y 3 quedan como «observado: sin ticket» (12-01-2026, 27-02-2026 y 24-07-2026).",
      bloques: [
        {
          desde: 1,
          hasta: 9,
          titulo: "El método de muestreo, declarado",
          texto:
            "No se pueden revisar a mano miles de accesos, así que se usa [[Muestreo]] en dos partes. Primero, se revisa el 100 % de los accesos de alto riesgo. Segundo, del resto se toman 5 accesos al azar por mes, 60 en el año. El azar usa una [[Semilla]] fija, de modo que cualquiera que repita la consulta obtiene exactamente la misma muestra. La cabecera también advierte que la muestra sintética no representa estadísticamente a la AndesPay real.",
          detalle:
            "El método se declara según NIST SP 800-53A Rev. 5 (atributo de cobertura). Es el entregable del requerimiento 7. La semilla es el texto `'muestra-AndesPay-2026'` dentro de `hash(id_evento, ...)`.",
        },
        {
          desde: 10,
          hasta: 25,
          titulo: "Separar el alto riesgo, sortear el resto y contar",
          texto:
            "La parte `acc` marca como alto riesgo todo acceso fuera de horario, toda lectura masiva y todo acceso de un proveedor o de la cuenta compartida. La parte `aleatoria` toma los demás, los desordena dentro de cada mes y los numera. La consulta final entrega cinco cifras: el universo, cuántos son de alto riesgo, cuántos entran en la muestra al azar, el total revisado y cuántos de la muestra no tienen ticket.",
          detalle:
            "`row_number() OVER (PARTITION BY date_trunc('month', ts) ORDER BY hash(...))` numera los accesos de cada mes en un orden que parece aleatorio pero es fijo; `orden <= 5` se queda con los cinco primeros. Eso es una muestra estratificada por mes.",
        },
        {
          desde: 26,
          hasta: 41,
          titulo: "El extracto que ve el banco",
          texto:
            "Repite la misma selección y muestra el primer acceso sorteado de cada mes, ya con el formato de la tabla del informe: fecha, identidad, tabla, acción, filas, ticket y resultado. Si el acceso tiene ticket queda «conforme»; si no, «observado: sin ticket».",
          detalle: "`orden = 1` toma un acceso por mes. Corresponde a la Tabla 26 del Anexo E del informe.",
        },
      ],
      preguntas: [
        {
          p: "¿Cómo se repite la muestra?",
          r: "Orden por `hash(id_evento, 'muestra-AndesPay-2026')`, semilla fija (M-01).",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/C-01_costo_de_registros.sql",
      lenguaje: "sql",
      titulo: "C-01 · Costo de los registros",
      enUnaFrase: "¿Cuánto costaría al mes guardar todos los registros que propone el plan?",
      comoEs: "un presupuesto antes de una obra: no es la boleta final, pero dice de qué tamaño es el gasto.",
      comoEsOrigen: "nuevo",
      remedia: [],
      resultado: "auditoria/resultados/C-01_costo_de_registros.txt",
      lectura:
        "La primera tabla muestra el volumen: la auditoría de Azure SQL genera 9,6 GB al mes y las otras cuatro fuentes juntas apenas 0,54 GB. La segunda da el costo total: en el escenario base, USD 30 al mes en East US y USD 57 en Brazil South, sobre 10,1 GB. El rango va de USD 15 (East US, mitad del volumen) a USD 115 (Brazil South, el doble). La tercera compara dos alcances: auditar solo las tablas de tarjeta son 9,6 GB y USD 22 de ingesta; auditar todas las sentencias serían 48 GB y USD 110, cinco veces más.",
      bloques: [
        {
          desde: 1,
          hasta: 10,
          titulo: "Supuestos y precios, a la vista",
          texto:
            "Esta prueba no mide nada: estima. La cabecera declara de dónde sale cada número. El volumen parte de 4,8 millones de transacciones al mes, unas 160.000 al día, con 2 sentencias auditadas por transacción solo en las tablas de datos de tarjeta. Los precios son de lista, verificados el 28-11-2026. También fija la [[Retención]]: 90 días consultables, hasta 400 días a largo plazo y una copia inmutable de 400 días.",
          detalle:
            "Responde el requerimiento 6. Precios en USD: ingesta de Log Analytics 2,30 por GB (East US) y 4,60 (Brazil South); eventos de datos de CloudTrail 0,10 por cada 100.000. Chile Central no tenía precio publicado en la consulta, por eso se comparan esas dos regiones.",
        },
        {
          desde: 11,
          hasta: 20,
          titulo: "Cuántos gigabytes genera cada fuente",
          texto:
            "Crea una tabla temporal con los supuestos de cada fuente: eventos por día y tamaño de cada evento en kilobytes. Con eso calcula los gigabytes al mes. El resultado deja claro que casi todo el volumen viene de una sola fuente, la auditoría de Azure SQL.",
          detalle:
            "Fórmula: `eventos_dia * 30 * kb_evento / 1e6`. Los 320.000 eventos diarios de Azure SQL son 160.000 transacciones por 2 sentencias, a 1 KB cada una.",
        },
        {
          desde: 21,
          hasta: 35,
          titulo: "Costo total en tres escenarios y dos regiones",
          texto:
            "Multiplica el volumen por los precios de cada región y lo repite en tres escenarios: la mitad del volumen, el volumen base y el doble. Separa el costo en partes (ingesta, retención de 90 días, largo plazo, copia inmutable y la parte de AWS) y entrega el total mensual. Dar un rango en vez de una cifra única es honesto, porque el volumen real solo se conocerá con el primer mes de uso.",
          detalle:
            "Los factores `59 / 30` y `310 / 30` reparten la retención: los días 32 a 90 son 59 días de retención interactiva adicional, y de 90 a 400 hay 310 días de largo plazo. `CROSS JOIN` combina cada región con cada escenario: 2 × 3 = 6 filas.",
        },
        {
          desde: 36,
          hasta: 42,
          titulo: "La decisión que contiene el costo",
          texto:
            "Compara dos opciones: auditar solo las tablas de datos de tarjeta, como propone el diseño, o auditar todas las sentencias de la base. La segunda supone 10 sentencias por transacción en lugar de 2. Sirve para justificar por qué el diseño audita solo lo que importa.",
          detalle: "1.600.000 eventos al día contra 320.000: cinco veces la ingesta de esa fuente, como dice E6.2 del informe.",
        },
      ],
      preguntas: [
        {
          p: "¿De dónde sale el costo?",
          r: "Supuestos explícitos: 160.000 transacciones al día, 2 sentencias auditadas por transacción, 1 KB por evento; precios de lista verificados (C-01).",
        },
      ],
    },
    {
      ruta: "auditoria/consultas/V-01_pruebas_de_acceso.sql",
      lenguaje: "sql",
      titulo: "V-01 · Pruebas de acceso",
      enUnaFrase: "¿La matriz de roles del diseño permite lo que debe y rechaza todo lo demás?",
      comoEs: "probar cada llave en cada puerta y comprobar que abre solo las que debe.",
      comoEsOrigen: "nuevo",
      remedia: [],
      resultado: "auditoria/resultados/V-01_pruebas_de_acceso.txt",
      lectura:
        "Los 18 intentos salen «conforme»: en todos, lo obtenido coincide con lo esperado. De los 18, 9 eran intentos que debían rechazarse y los 9 se rechazaron. Por ejemplo, el intento 1 (desarrollo lee Azure SQL de producción) se deniega y el intento 13 (el pipeline de producción despliega en AKS) se permite. El resumen final lo confirma: 18 intentos, 9 denegados esperados, 18 conformes.",
      bloques: [
        {
          desde: 1,
          hasta: 4,
          titulo: "Qué pregunta responde y qué no prueba",
          texto:
            "Comprueba que la matriz de roles aplica el privilegio mínimo: cada perfil puede hacer solo lo que está escrito, y lo que no está permitido de forma explícita se deniega. La cabecera es franca con su límite: prueba la **lógica** de la matriz, no controles instalados en una nube real.",
          detalle:
            "Controles: AC-3 (aplicación del acceso), AC-6 (mínimo privilegio) y AC-5 ([[Separación de funciones]]). Corresponde a la sección E5 del informe.",
        },
        {
          desde: 5,
          hasta: 11,
          titulo: "Comparar cada intento con la matriz",
          texto:
            "Para cada uno de los 18 intentos busca si existe una fila en la matriz con el mismo perfil, ambiente, recurso y permiso. Si existe, el resultado obtenido es «permite»; si no, «deniega». Luego lo compara con lo que se esperaba y pone «conforme» o «NO CONFORME».",
          detalle:
            "El `LEFT JOIN` deja `m.perfil` vacío cuando no hay coincidencia, y eso se interpreta como denegación: es la regla de «denegar por defecto» escrita en SQL.",
        },
        {
          desde: 12,
          hasta: 16,
          titulo: "El resumen en una fila",
          texto:
            "Cuenta el total de intentos, cuántos debían rechazarse y cuántos resultaron conformes. Es la cifra que cita el informe.",
        },
      ],
      preguntas: [],
    },
    {
      ruta: "auditoria/consultas/E-01_eficacia_del_procedimiento.sql",
      lenguaje: "sql",
      titulo: "E-01 · Eficacia del procedimiento",
      enUnaFrase: "¿Cuántos de los 15 casos sembrados detectan las pruebas?",
      comoEs: "corregir tu propia prueba: la nota real no será más alta que esa.",
      comoEsOrigen: "glosario",
      remedia: [],
      resultado: "auditoria/resultados/E-01_eficacia_del_procedimiento.txt",
      lectura:
        "De 15 casos sembrados se detectan 14: una eficacia de 93,3 %. La tabla los lista uno por uno, de S-01 a S-14 como «detectado», cada uno con la prueba que lo encontró. El único «NO detectado» es S-15, la lectura anómala de la propia API de autorización, que quedó fuera del alcance a propósito. La meta del informe para este indicador es 90 % o más.",
      bloques: [
        {
          desde: 1,
          hasta: 12,
          titulo: "El indicador y los primeros ocho casos",
          texto:
            "La prueba mide al propio procedimiento: casos detectados dividido por casos sembrados. Arma una tabla temporal con una fila por caso y una respuesta de sí o no: ¿existe en los datos la evidencia que ese caso debía dejar? Aquí están los casos de credenciales, propietarios, autenticación, despliegues y la copia en preproducción (S-01 a S-08). La cabecera ya advierte el límite: como sembró los casos el mismo equipo que escribió las pruebas, el resultado es un [[Techo]], no una medición independiente.",
          detalle:
            "Cada fila usa `EXISTS (...)`, que responde verdadero si la consulta interior encuentra al menos una fila. Las condiciones repiten, en corto, los criterios de P-01 a P-05.",
        },
        {
          desde: 13,
          hasta: 23,
          titulo: "Los casos de registros, alertas y accesos, y el que se declara perdido",
          texto:
            "Sigue con los casos S-09 a S-14: días sin auditoría, eventos borrados, alertas sin responsable, uso de emergencia, lectura masiva nocturna y proveedor sin ticket. La última línea es distinta: para S-15 escribe directamente `false`. No hay consulta que lo busque, porque ninguna prueba mira las lecturas de la propia API. Es una limitación declarada, no un descuido.",
          detalle: "La limitación está en E7.4 del informe. S-10 se comprueba recalculando las huellas por hora, igual que P-07.",
        },
        {
          desde: 24,
          hasta: 30,
          titulo: "La lista de resultados y el porcentaje",
          texto:
            "Une la tabla de detección con la lista oficial de casos sembrados y muestra, para cada uno, su prueba, su descripción y si fue detectado. La última consulta calcula el [[Indicador]]: sembrados, detectados y porcentaje de eficacia.",
          detalle: "En el informe es el indicador I6 (E7.3), que se mide en cada versión del procedimiento.",
        },
      ],
      preguntas: [
        {
          p: "¿Por qué el 93 % es un techo?",
          r: "Quien sembró los casos escribió las pruebas (E7.4).",
        },
        {
          p: "¿Qué escenario no cubre su procedimiento y cómo lo cubriría?",
          r: "El abuso a través de la propia API de autorización: sus lecturas se revisan solo como volumen diario (caso S-15, no detectado). Se cubre con un rango normal de lecturas por día y por comercio, una alerta sobre el 25 % y el registro del comercio y del token consultado en la aplicación (E7.4).",
        },
      ],
    },
  ],
};
