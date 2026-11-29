# Banco de preguntas · Caso 1, AndesPay

Respuestas cortas para preparar la defensa (rúbricas B1 y B4: responder sin leer, con el control
NIST y el ítem SE precisos, y distinguir lo que se sabe de lo que se supone). Entre paréntesis,
dónde está la respuesta en el informe.

## Las cinco preguntas del caso (guía, p. 8)

**1. Si mañana se filtra el repositorio de pipelines, ¿qué puede hacer el atacante y qué no?**

> No encuentra claves: los pipelines usan credenciales federadas por ambiente y la clave IAM se elimina. No puede pedir un token para la audiencia de AWS, porque Entra ID solo lo emite a la identidad administrada del trabajador (la aplicación exige asignación de rol). Si fabrica un token con su propia clave, STS lo rechaza por la firma (caso C6). Lo que sí puede: proponer un cambio malicioso al código, que queda detenido por la aprobación obligatoria del ambiente de producción. *Dónde: E5.7, prueba de federación.*

**2. ¿Qué ítem SE respalda eliminar los puntos públicos y qué pilar se perjudica, y en cuánto?**

> SE:06 (red y segmentación). Se perjudica Optimización de costos: unos USD 220 al mes a precios de lista (VPN en Azure USD 0,21/h, en AWS USD 0,05/h, punto de enlace en 2 zonas USD 0,021/h cada una). También Confiabilidad: un componente más antes del cierre de las 06:00, mitigado con dos túneles. *Dónde: E2, E3.4.*

**3. ¿Qué controles AC, IA y AU sustentan la auditoría y cómo demuestra que el registro no se alteró?**

> AC-2 y AC-6(7) (cuentas y revisión de privilegios), IA-2(1) e IA-5 (MFA y autenticadores), AU-6 (revisión y reporte), AU-9 y AU-9(3) (protección criptográfica de la información de auditoría), AU-11 (retención). Integridad: huella SHA-256 por hora sellada en almacenamiento inmutable; en AWS, `aws cloudtrail validate-logs` sobre los resúmenes firmados y Object Lock en modo cumplimiento. La prueba P-07 encontró 1 hora alterada de 1.828. *Dónde: E6.3, E6.5.*

**4. El administrador de emergencia se usó una vez. ¿Cómo se detectó, en cuánto y quién lo revisó?**

> Regla de alerta sobre los inicios de sesión de las dos cuentas (umbral: más de 0). En los datos de prueba: alerta a los 3,4 minutos, revisión por Seguridad (EMP-027) a las 7,1 horas, clasificada como emergencia real. Meta: 15 minutos y 24 horas. Control AC-2(12). Ojo: es una prueba sobre datos sintéticos; en Entra ID real no se desplegó (exige administrar un directorio con P1/P2). *Dónde: E5.5, P-09.*

**5. ¿Qué escenario no cubre su procedimiento y cómo lo cubriría?**

> El abuso a través de la propia API de autorización: sus lecturas se revisan solo como volumen diario (caso S-15, no detectado). Se cubre con un rango normal de lecturas por día y por comercio, una alerta sobre el 25 % y el registro del comercio y del token consultado en la aplicación. *Dónde: E7.4.*

## Preguntas probables por bloque

### Bloque 1 · Escenario y riesgo (Diego Orellana)

**¿Por qué todos los riesgos dan 9?**

> Porque los cinco tienen exposición directa e impacto máximo; por eso se declaró un desempate: primero datos de pago y credenciales (E1.7).

**¿Es PCI DSS?**

> El caso no nombra el estándar; no se afirma ninguno (E1.1).

**¿Qué norma chilena aplica?**

> Ley 21.663 con certeza (medios de pago, servicio esencial; alerta al CSIRT en 3 h). Si es operador de tarjetas, Circulares 1 y 2 de la CMF y la RAN 20-7, 20-8 y 20-10 (E1.1, E6.1).


### Bloque 2 · Arquitectura (Alex Camus)

**¿Dónde están el PDP y el PEP?**

> PDP: Entra ID (personas) y STS (cargas hacia AWS). PEP: Front Door/WAF, APIM, RBAC, la política del bucket y los roles IAM (E3.5).

**¿Por qué no un SIEM?**

> Costo y complejidad inicial; Log Analytics cubre consulta y alertas (tabla de servicios, E3.3).

**¿El laboratorio prueba todo?**

> No: solo las políticas de almacenamiento y la identidad administrada; el resto está validado en código (E5.7, Anexo C).


### Bloque 3 · Identidad y acceso (Antonio Morales)

**¿Qué AAL exigen?**

> AAL2 con factor resistente al phishing obligatorio para administración y proveedores; SP 800-63B-4, Sec. 2.2.2 obliga a ofrecerlo en AAL2. No se afirma AAL3 (E4.1).

**¿Por qué 900 segundos?**

> Es el mínimo que admite STS; reduce la ventana si se roban las credenciales; el SDK las renueva (D-08).

**¿Por qué no IAM Roles Anywhere?**

> Exige una PKI propia (E4.3).

**¿Qué pasa con las 11 cuentas sin identificar?**

> Elegibles con recertificación en 30 días; si nadie justifica la función, se eliminan (E5.2, Anexo F).

**¿Quién aprueba al aprobador?**

> Nadie se aprueba a sí mismo; los aprobadores son un grupo distinto y su actividad queda en la auditoría de PIM (E5.3).


### Bloque 4 · Auditoría (Daniel Otero)

**¿Los datos son reales?**

> No: 12 meses sintéticos, en tablas simplificadas con los campos que necesita cada prueba, y 15 casos sembrados; se declara en el informe y en el informe al banco (E6.4, Anexo E).

**¿Cómo se repite la muestra?**

> Orden por `hash(id_evento, 'muestra-AndesPay-2026')`, semilla fija (M-01).

**¿De dónde sale el costo?**

> Supuestos explícitos: 160.000 transacciones al día, 2 sentencias auditadas por transacción, 1 KB por evento; precios de lista verificados (C-01).

**¿Por qué SQL y no KQL?**

> Para ejecutar en vivo sin conexión; la traducción a KQL está en el Anexo D.


### Bloque 5 · Evaluación (Francisco Palacios)

**¿Por qué el 93 % es un techo?**

> Quien sembró los casos escribió las pruebas (E7.4).

**¿Qué controles no evaluaron?**

> CP-9 y SC-8; AU-11 solo se examinó en el código (E7.2).

**¿Qué haría primero?**

> Eliminar la clave IAM (7 días) y la copia sin enmascarar (48 horas) (E7.5).

