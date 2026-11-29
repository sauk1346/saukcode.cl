# 07 Pauta de evaluación

<!-- Transcripción literal de «Casos_Gestión _Seguridad_Info_ Eva2.pdf», págs. 15 a 18. Ante cualquier diferencia, manda el PDF. -->

<!-- p. 15 -->

Se aplican dos rúbricas. Cada criterio se califica en un solo nivel; no se asignan niveles intermedios ni puntajes fraccionados dentro de un criterio. Ante duda entre dos niveles, se asigna el inferior.

### Niveles de desempeño

| Nivel | Puntaje | Descripción |
|---|---|---|
| Destacado | 100% | Cumple íntegramente, con justificación normativa y análisis crítico propio. |
| Competente | 75% | Cumple lo exigido, con justificación correcta y omisiones menores que no alteran la validez. |
| Elemental | 50% | Cumple parcialmente; justificación incompleta o imprecisiones técnicas relevantes. |
| Insuficiente | 25% | Presenta el elemento, pero con errores que invalidan el resultado o sin relación con el caso. |
| No logrado | 0% | Ausente, ilegible, no verificable o copiado sin atribución. |

<!-- p. 16 -->

## 07 Pauta de evaluación — Rúbrica A

### Desarrollo del caso · 30% de la actividad

| Criterio | Indicador | Destacado (100%) | Competente (75%) | Elemental (50%) | Insuficiente (25%) | Peso |
|---|---|---|---|---|---|---|
| A1. Caracterización de la seguridad en la nube según el marco de arquitectura | 2.2.1 | Los doce ítems de la lista de verificación del pilar Seguridad están aplicados al caso con brecha, control y trade-off explícito contra otros pilares; el modelo de amenazas prioriza con criterio declarado y la responsabilidad compartida está delimitada servicio por servicio. | Los doce ítems aplicados, con trade-offs declarados en la mayoría; modelo de amenazas correcto con priorización razonable. | Falta la aplicación de hasta tres ítems o los trade-offs son genéricos; la responsabilidad compartida se menciona sin delimitar. | Reproduce la lista de verificación sin aplicarla al caso o confunde los pilares del marco. | 15% |
| A2. Arquitectura objetivo y calidad del diseño | Transversal | Diagrama propio, correcto y legible, con zonas de confianza, flujos, puntos de decisión y de aplicación de política; cada servicio justificado con su alternativa descartada; el diseño resuelve los siete hallazgos del caso y lo demuestra. | Diagrama correcto y propio; justificaciones presentes; resuelve al menos cinco hallazgos de forma verificable. | Diagrama incompleto o sin zonas de confianza; justificaciones declarativas; resuelve tres o cuatro hallazgos. | Diagrama de referencia sin adaptar, con errores de notación o de servicios, o que no resuelve los hallazgos. | 15% |
| A3. Selección de métodos de acceso y control de usuarios | 2.2.2 | Cada decisión de acceso compara tres alternativas con criterios explícitos, declara el nivel de garantía de autenticación exigido, la resistencia al phishing de los factores y el riesgo residual aceptado; cubre personas, cargas de trabajo y terceros. | Compara alternativas en las decisiones principales, con criterios y riesgo residual; cubre los tres tipos de identidad. | Presenta el método elegido con justificación breve y sin alternativas, o deja fuera un tipo de identidad. | Enumera mecanismos del proveedor sin selección ni criterio, o propone métodos incompatibles con el escenario. | 15% |
| A4. Aplicación de la gestión de identidad y acceso | 2.2.3 | Matriz de roles por identidad y ambiente con privilegio mínimo demostrado; segregación de funciones; privilegio temporal con aprobación y vigencia; acceso de emergencia con <!-- p. 17 --> custodia y alerta; ciclo de vida completo de la identidad; políticas en código válidas y comentadas. | Modelo IAM completo y coherente, con privilegio temporal y acceso de emergencia definidos; políticas en código válidas con comentarios parciales. | Matriz de roles general, sin segregación de funciones o sin ciclo de vida; políticas en código incompletas. | Mantiene privilegios permanentes amplios, credenciales estáticas o identidades compartidas; código inválido. | 20% |
| A5. Procedimiento de auditoría de accesos y de tratamiento de datos | 2.2.4 | Procedimiento ejecutable: alcance, controles NIST citados con identificador y revisión correctos, fuente de registro por control, consultas concretas, periodicidad, responsables y papeles de trabajo con al menos cinco pruebas ejecutadas y sus resultados; protección e integridad del registro resueltas. | Procedimiento completo y trazable, con controles bien citados y al menos tres pruebas ejecutadas con resultados. | Describe qué auditar sin cómo obtener la evidencia, o sin pruebas ejecutadas; citación normativa imprecisa. | Lista controles copiados sin relación con el caso, o atribuye controles a familias o publicaciones equivocadas. | 20% |
| A6. Evaluación del procedimiento de auditoría | 2.2.5 | Aplica el método de evaluación por control, informa cobertura de controles y de fuentes, entrega indicadores con fórmula, meta y fuente del dato, reconoce las limitaciones de su propio procedimiento y prioriza la remediación con responsable, plazo y criterio de cierre. | Evalúa con método declarado, entrega indicadores y hallazgos con severidad y un plan de remediación con responsables. | Evalúa de forma descriptiva, sin método ni indicadores medibles, o sin priorizar la remediación. | Confunde evaluar el procedimiento con repetir sus resultados, o declara que el procedimiento es eficaz sin evidencia. | 15% |

<!-- p. 18 -->

## 07 Pauta de evaluación — Rúbrica B

### Presentación y defensa · 70% de la actividad

| Criterio | Tipo | Destacado (100%) | Competente (75%) | Elemental (50%) | Insuficiente (25%) | Peso |
|---|---|---|---|---|---|---|
| B1. Dominio técnico en la defensa | Individual | Responde con precisión técnica y sin consultar material, distingue lo que sabe de lo que supone y corrige o matiza la premisa de la pregunta cuando corresponde. | Responde correctamente las preguntas de su ámbito, con apoyo puntual del material. | Responde de forma parcial o general; depende del material o de otro integrante. | No responde, responde con contenido erróneo o desconoce decisiones firmadas en su propio informe. | 30% |
| B2. Justificación de las decisiones de arquitectura | Grupal | Explica cada decisión por su efecto en el riesgo, nombra el ítem del marco que la respalda y cuantifica o acota el costo y el impacto operacional del trade-off. | Justifica por riesgo y referencia el marco, con estimaciones de impacto aproximadas. | Justifica por buena práctica o por recomendación del proveedor, sin análisis de impacto. | Justifica por preferencia, costumbre o disponibilidad del servicio. | 20% |
| B3. Evidencia demostrada en pantalla | Grupal | Muestra y explica línea por línea políticas, consultas y resultados a petición del docente, y relaciona cada evidencia con el hallazgo que remedia. | Muestra la evidencia solicitada y la explica correctamente en lo esencial. | Muestra la evidencia pero no logra explicarla, o solo muestra parte de lo solicitado. | No puede mostrar la evidencia que su informe declara, o esta no corresponde a lo informado. | 20% |
| B4. Fundamento normativo bajo pregunta | Individual | Cita con precisión el control o la publicación NIST y el ítem del marco de arquitectura que sostiene la respuesta, y explica su alcance real. | Cita correctamente la publicación o la familia de controles, con precisión suficiente. | Alude al marco o a la norma sin identificar control ni ítem. | Atribuye controles o exigencias inexistentes, o confunde los marcos entre sí. | 15% |
| B5. Estructura, material y uso del tiempo | Grupal | Exposición dentro del tiempo, con secuencia lógica, material legible, diagramas propios proyectables y cierre con conclusiones accionables. | Se ajusta al tiempo con desviaciones menores; material claro y pertinente. | Excede el tiempo o deja contenido exigido fuera; material sobrecargado o poco legible. | Lee el material, desaprovecha el tiempo o depende de recursos no entregados previamente. | 10% |
| B6. Integración del equipo | Grupal | Los cuatro dominan el trabajo completo, se complementan al responder y no hay contradicciones entre integrantes. | Los cuatro participan y conocen su ámbito; contradicciones menores resueltas en la defensa. | Participación desigual notoria o contradicciones entre integrantes sobre decisiones de diseño. | Uno o más integrantes desconocen el trabajo presentado. | 5% |
