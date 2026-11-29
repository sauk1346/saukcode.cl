# 03 Marco de referencia obligatorio

<!-- Transcripción literal de «Casos_Gestión _Seguridad_Info_ Eva2.pdf», págs. 4 y 5. Ante cualquier diferencia, manda el PDF. -->

<!-- p. 4 -->

Las propuestas se construyen y se defienden sobre estos marcos. No es válido citarlos en la introducción y luego argumentar por preferencia personal o por costumbre del proveedor.

## Arquitectura y seguridad: Azure Well-Architected Framework

Los cinco pilares del marco son Confiabilidad, Seguridad, Optimización de costos, Excelencia operativa y Eficiencia del rendimiento. El trabajo se centra en el pilar Seguridad, y cada decisión de seguridad debe declarar su efecto sobre los otros cuatro pilares: ese es el trade-off que el marco exige hacer explícito.

La lista de verificación del pilar Seguridad organiza el diseño en doce recomendaciones, de SE:01 a SE:12, que cubren el establecimiento de una línea base de seguridad, la protección del ciclo de vida de desarrollo, la clasificación de datos, la gestión de identidades y accesos, la segmentación de red, el cifrado de datos en tránsito y en reposo, la protección de secretos, la modelación de amenazas, la supervisión y detección, las pruebas de seguridad, la respuesta a incidentes y la postura de seguridad. La defensa exige poder nombrar el ítem que respalda cada control propuesto.

Son también exigibles los principios de Zero Trust aplicados al diseño: verificación explícita, acceso con el menor privilegio y suposición de brecha; y el enfoque de confidencialidad, integridad y disponibilidad como criterio de priorización.

## Auditoría y evaluación: publicaciones NIST

### PUBLICACIONES DE USO OBLIGATORIO POR INDICADOR

| Publicación | Uso en el trabajo | Indicador |
|---|---|---|
| SP 800-53 Rev.5 — Controles de seguridad y privacidad | Selección de controles de las familias AC (control de acceso), IA (identificación y autenticación), AU (auditoría y rendición de cuentas), SC (protección de sistemas y comunicaciones), SI (integridad), CP (contingencia) y PT (tratamiento de datos personales). | 2.2.4 |
| SP 800-53A Rev.5 — Evaluación de controles | Método de assessment por control: examinar, entrevistar y probar; definición de objetivos de evaluación y determinación de satisfecho o no satisfecho. | 2.2.5 |
| SP 800-92 — Gestión de registros de seguridad | Diseño del ciclo de vida del log: generación, transmisión, almacenamiento, análisis y disposición; retención y protección de la evidencia. | 2.2.4 |
| SP 800-137 — Monitoreo continuo | Estrategia de supervisión continua: métricas, frecuencias de monitoreo y umbrales de respuesta. | 2.2.5 |
| SP 800-207 — Arquitectura Zero Trust | Componentes de decisión y aplicación de política de acceso; punto de decisión y punto de aplicación en el diseño propuesto. | 2.2.2 · 2.2.3 |
| SP 800-63B — Autenticación y ciclo de vida | Justificación del nivel de garantía de autenticación y de la resistencia al phishing de los factores elegidos. | 2.2.2 |
| Cybersecurity Framework 2.0 | Organización de resultados por funciones: gobernar, identificar, proteger, detectar, responder y recuperar. | Transversal |
| SP 800-61 — Manejo de incidentes | Procedimiento de respuesta y cadena de custodia de la evidencia de auditoría. | 2.2.4 · Caso 3 |

<!-- p. 5 -->

**Vigencia.** Las revisiones y numeraciones citadas deben verificarse en la fuente oficial al momento de redactar el informe. Un control atribuido a una familia o a una publicación equivocada se penaliza como error normativo en la rúbrica.
