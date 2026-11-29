# Caso 1 · AndesPay

<!-- Transcripción literal de «Casos_Gestión _Seguridad_Info_ Eva2.pdf», págs. 6 a 8. Ante cualquier diferencia, manda el PDF. -->

<!-- p. 6 -->

CASO 1 · SERVICIOS FINANCIEROS · AZURE PRIMARIO CON CARGA EN AWS

## AndesPay: pasarela de pagos con acceso privilegiado sin control

Procesadora de pagos con operación en Chile, Perú y Colombia. 4,8 millones de transacciones mensuales, 180 comercios integrados, 240 colaboradores, 36 personas en tecnología.

Azure · AWS · Datos de medios de pago · Identidad federada entre nubes · Secretos en pipelines

### Contexto

AndesPay autoriza y liquida pagos con tarjeta. El negocio exige disponibilidad continua en horario comercial y un cierre de conciliación diario antes de las 06:00 h. La empresa está en proceso de certificación de un estándar de la industria de medios de pago y se le aplica la normativa de gestión de riesgo operacional y ciberseguridad del regulador financiero chileno. Un cliente bancario exige, como condición para renovar el contrato, un informe de auditoría de accesos a datos de tarjeta de los últimos doce meses.

### Arquitectura actual

- Un solo tenant de identidad corporativa y tres suscripciones de Azure: producción, preproducción y laboratorio, sin jerarquía de grupos de administración ni políticas heredadas.
- API de autorización en contenedores sobre un clúster administrado de Kubernetes, expuesta por una puerta de enlace de API y un servicio de entrega global; base de datos relacional administrada con los datos de transacción y un almacén de tokens de tarjeta.
- Mensajería asíncrona para la conciliación. La conciliación nocturna corre en funciones serverless en AWS y escribe en un bucket de objetos, porque el cliente bancario entrega los archivos de respaldo en esa nube.
- La integración entre nubes usa una clave de acceso de usuario IAM de larga duración, creada en 2023, almacenada en la configuración de la aplicación en Azure y replicada en tres pipelines de despliegue.
- 14 cuentas con rol de propietario permanente en la suscripción de producción, entre ellas dos de proveedores externos y una cuenta de servicio compartida llamada `svc_deploy` cuya contraseña conoce todo el equipo de operaciones.
- La base de datos y el almacén de objetos aceptan tráfico desde internet con reglas de firewall por rango de IP. No hay puntos de enlace privados.
- Registros de plataforma concentrados en un único espacio de trabajo con retención de 30 días. Los registros de acceso a datos de la base de datos no están habilitados.
- Secretos de la aplicación en variables de entorno del pipeline; el almacén de secretos administrado existe pero solo guarda dos certificados.

### Hallazgos de la revisión preliminar

<!-- p. 7 -->

- **H1** Credencial de larga duración entre nubes, sin rotación registrada en 34 meses y con permisos equivalentes a administrador sobre el bucket de conciliación.
- **H2** Privilegio permanente de propietario en producción, sin aprobación, sin vigencia y sin revisión de accesos documentada.
- **H3** Autenticación multifactor exigida solo a usuarios administrativos que ingresan desde fuera de la red corporativa; los proveedores externos están exceptuados por una regla temporal creada hace 11 meses.
- **H4** Cuenta de servicio compartida e interactiva, sin trazabilidad individual de quién ejecutó cada despliegue.
- **H5** Datos de tarjeta accesibles por consulta directa desde preproducción mediante una copia de producción sin enmascarar, tomada hace cinco semanas.
- **H6** Retención de registros insuficiente para responder el requerimiento de doce meses del cliente bancario, y sin protección contra alteración o borrado.
- **H7** Sin propietario asignado para la revisión de alertas: en los últimos tres meses se generaron 1.240 alertas y ninguna fue cerrada formalmente.

### Requerimientos de la solución

1. Eliminar toda credencial estática entre Azure y AWS. Diseñar la confianza entre proveedores de identidad para que la carga de conciliación obtenga credenciales temporales, y especificar las condiciones de la política de confianza que impiden que otra carga asuma el mismo rol.
2. Reemplazar el privilegio permanente por acceso privilegiado elevado por tiempo limitado, con justificación, aprobación y vigencia máxima declarada; definir cuántos administradores de emergencia existen, cómo se custodian y cómo se detecta su uso.
3. Definir políticas de acceso condicional por riesgo: señales usadas, nivel de garantía de autenticación exigido, resistencia al phishing de los factores y tratamiento de los accesos de proveedores externos.
4. Diseñar la jerarquía de gobierno de la suscripción con políticas que impidan desplegar recursos con acceso público o sin cifrado con clave administrada por el cliente.
5. Aislar los datos: enlaces privados, segmentación de red por zona de confianza, cifrado en tránsito y en reposo, y enmascaramiento o tokenización para ambientes distintos de producción.
6. Diseñar el plan de registros que sostenga el requerimiento del cliente: qué se registra, dónde se consolida, con qué retención caliente y de archivo, con qué protección contra alteración y con qué costo mensual estimado.
7. Construir el procedimiento de auditoría de accesos a datos de tarjeta de los últimos doce meses, con las consultas que lo responden y el formato del informe que recibe el cliente.

### Entregables específicos

- Diagrama de la federación de identidad entre nubes, con el flujo de emisión del token y el punto donde se valida la condición de confianza.
- Política de confianza del rol en la nube secundaria y definición de la identidad administrada del lado primario, en código.
- Matriz de los 14 accesos de propietario actuales, con la decisión tomada para cada uno: eliminar, reducir, convertir en elegible o mantener con justificación.
- Informe de auditoría de accesos de doce meses, en el formato que recibiría el cliente bancario, con una muestra de resultados y el método de muestreo declarado.

<!-- p. 8 -->

### Banco de preguntas de defensa

1. Si mañana se filtra el repositorio de pipelines, ¿qué puede hacer el atacante con lo que allí queda después de su diseño, y qué no puede hacer? Justifique con el flujo de obtención de credenciales.
2. Nombre el ítem de la lista de verificación del pilar Seguridad que respalda su decisión de eliminar los puntos de acceso públicos, y explique qué pilar del marco se ve perjudicado por esa decisión y en cuánto.
3. ¿Qué controles de las familias AC, IA y AU sustentan su procedimiento de auditoría de accesos, y cómo demuestra ante el cliente que el registro no fue alterado?
4. El administrador de emergencia se usó una vez durante el año. ¿Cómo lo detectó su diseño, en cuánto tiempo y quién lo revisó?
5. Su procedimiento de auditoría no cubre un escenario. Dígalo usted: ¿cuál es y qué haría para cubrirlo?
