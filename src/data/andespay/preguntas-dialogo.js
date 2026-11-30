// Preguntas por diapositiva para que cada integrante arme su diálogo a partir
// de sus respuestas. La página Defensa las muestra al inicio de cada bloque,
// cada una con su respuesta oculta en un desplegable.
//
// `diapositivas` usa los id de guion.json (s01…s16).
// Cada pregunta: `p` (texto) y su respuesta, que es una de estas dos:
//   `r`: frases del guion, como 'sXX.n' (diapositiva y número de frase,
//        desde 1); la página las copia textuales y en ese orden.
//   `texto`: respuesta escrita aparte, solo cuando el guion no la tiene
//        separada (con su fuente en un comentario).
// `origen`: 'grupo' = escritas o aprobadas por el grupo (I1, mejoradas desde las
//           del grupo; I2 a I5, desde el guion; aprobadas el 29-11-2026);
//           'propuesta' = redactadas por el sitio y aún sin revisar (la página
//           lo indica con una etiqueta).
export const PREGUNTAS_DIALOGO = {
  I1: {
    origen: 'grupo',
    grupos: [
      {
        diapositivas: ['s01'],
        preguntas: [
          { p: '¿Qué es AndesPay y dónde opera?', r: ['s01.1'] },
          { p: '¿Para qué usa cada una de sus dos nubes?', r: ['s01.2'] },
          { p: '¿Cuál fue nuestro encargo?', r: ['s01.3'] },
        ],
      },
      {
        diapositivas: ['s02'],
        preguntas: [
          { p: '¿Qué le exige el banco a AndesPay para renovar el contrato?', r: ['s02.1'] },
          { p: '¿Por qué hoy AndesPay no puede responderle?', r: ['s02.2'] },
          { p: '¿Qué vamos a mostrar en estos quince minutos?', r: ['s02.3'] },
        ],
      },
      {
        diapositivas: ['s03'],
        preguntas: [
          { p: '¿Qué datos protegemos?', r: ['s03.1'] },
          { p: '¿Cuáles son las tres puertas abiertas a esos datos?', r: ['s03.2'] },
          { p: '¿Qué impide que AndesPay se dé cuenta de un ataque?', r: ['s03.3'] },
          { p: '¿Cómo modelamos las amenazas y cómo calculamos el riesgo?', r: ['s03.4'] },
          { p: '¿Cómo clasificamos los activos y por qué esos quedan como restringidos?', r: ['s03.5'] },
        ],
      },
      {
        diapositivas: ['s04'],
        preguntas: [
          { p: '¿Cómo ordenamos los riesgos si todos salen críticos?', r: ['s04.1'] },
          {
            p: '¿Cuáles son los tres riesgos priorizados y qué puede pasar con cada uno?',
            r: ['s04.2', 's04.3', 's04.4'],
          },
          { p: '¿Qué hacemos con la pérdida de evidencia y la detección tardía?', r: ['s04.5'] },
          { p: '¿La puntuación del riesgo es una estadística?', r: ['s04.6'] },
          { p: '¿Por qué el problema es de AndesPay y no de Microsoft o Amazon?', r: ['s04.7'] },
        ],
      },
    ],
  },
  I2: {
    origen: 'grupo',
    grupos: [
      {
        diapositivas: ['s05'],
        preguntas: [
          { p: '¿Qué mantuvimos y qué cambia en la arquitectura?', r: ['s05.1', 's05.6'] },
          { p: '¿Qué queda expuesto a internet y qué no?', r: ['s05.2'] },
          { p: '¿Cómo se conectan Azure y AWS?', r: ['s05.3'] },
          { p: '¿Dónde se guarda la evidencia y quién la controla?', r: ['s05.4'] },
          { p: '¿Cómo se organizan las zonas y qué regla siguen?', r: ['s05.5', 's05.7'] },
        ],
      },
      {
        diapositivas: ['s06'],
        preguntas: [
          { p: '¿Qué respalda quitar los accesos públicos?', r: ['s06.1', 's06.4'] },
          { p: '¿Qué pilares se perjudican y cuánto cuesta?', r: ['s06.2', 's06.5', 's06.6'] },
          { p: '¿Por qué aceptamos ese costo?', r: ['s06.3'] },
        ],
      },
      {
        diapositivas: ['s07'],
        preguntas: [
          { p: '¿Dónde probamos el diseño?', r: ['s07.1', 's07.5'] },
          { p: '¿Qué rechazó y qué aceptó Azure?', r: ['s07.2', 's07.3'] },
          { p: '¿Qué no pudimos probar y por qué?', r: ['s07.4'] },
        ],
      },
    ],
  },
  I3: {
    origen: 'grupo',
    grupos: [
      {
        diapositivas: ['s08'],
        preguntas: [
          { p: '¿Cómo reemplazamos la clave entre nubes?', r: ['s08.1', 's08.6'] },
          { p: '¿Qué revisa AWS antes de dar acceso?', r: ['s08.2', 's08.3'] },
          { p: '¿Cómo se lo explicamos a la dirección?', r: ['s08.5'] },
          { p: '¿Qué pasa si se filtra el repositorio o alguien fabrica un token?', r: ['s08.4'] },
          {
            p: '¿Cómo lo probamos?',
            // Fuente: explicaciones/pruebas.js (prueba de la federación, casos C1 a C7)
            texto:
              'Con una prueba que imita la revisión de AWS STS: fabrica siete tokens, uno legítimo y seis de ataque, y comprueba que la política de confianza solo deja pasar al legítimo. Los siete dieron el resultado esperado.',
          },
        ],
      },
      {
        diapositivas: ['s09'],
        preguntas: [
          { p: '¿Qué pasa con los 14 propietarios permanentes?', r: ['s09.1'] },
          { p: '¿Qué se exige para activar un permiso alto?', r: ['s09.2', 's09.3'] },
          { p: '¿Cómo separamos funciones?', r: ['s09.4'] },
          { p: '¿Cuánto cuesta?', r: ['s09.5'] },
        ],
      },
      {
        diapositivas: ['s10'],
        preguntas: [
          { p: '¿Qué pasa si falla el acceso condicional?', r: ['s10.4', 's10.1'] },
          { p: '¿Cómo se protegen y se vigilan las cuentas de emergencia?', r: ['s10.2', 's10.3'] },
        ],
      },
    ],
  },
  I4: {
    origen: 'grupo',
    grupos: [
      {
        diapositivas: ['s11'],
        preguntas: [
          { p: '¿Qué registros guardamos y por cuánto tiempo?', r: ['s11.1', 's11.2'] },
          { p: '¿Cuánto cuesta y cómo lo contenemos?', r: ['s11.3', 's11.5'] },
          { p: '¿Dónde se guardan y quién puede borrarlos?', r: ['s11.4'] },
        ],
      },
      {
        diapositivas: ['s12'],
        preguntas: [
          { p: '¿Cómo respondemos la pregunta del banco?', r: ['s12.1', 's12.3', 's12.5'] },
          { p: '¿Qué encontró la consulta?', r: ['s12.2'] },
          { p: '¿Por qué usamos datos sintéticos?', r: ['s12.4'] },
        ],
      },
      {
        diapositivas: ['s13'],
        preguntas: [
          { p: '¿Cómo sabe el banco que los registros no se alteraron?', r: ['s13.1', 's13.3', 's13.4'] },
          { p: '¿Qué encontró la prueba de integridad?', r: ['s13.2'] },
        ],
      },
    ],
  },
  I5: {
    origen: 'grupo',
    grupos: [
      {
        diapositivas: ['s14'],
        preguntas: [
          { p: '¿Cómo evaluamos los controles?', r: ['s14.1', 's14.5'] },
          { p: '¿Cuántos casos detectó el procedimiento y cuál no?', r: ['s14.2', 's14.3'] },
          { p: '¿Cómo medimos si el procedimiento funciona?', r: ['s14.4', 's14.7'] },
          { p: '¿Cuántos controles tienen una prueba ejecutada?', r: ['s14.6'] },
        ],
      },
      {
        diapositivas: ['s15'],
        preguntas: [
          { p: '¿En qué orden se remedian los hallazgos?', r: ['s15.1', 's15.3'] },
          { p: '¿Cuándo se considera cerrado un hallazgo?', r: ['s15.2'] },
          { p: '¿Qué hacemos con la lectura masiva con eventos borrados?', r: ['s15.4'] },
        ],
      },
      {
        diapositivas: ['s16'],
        preguntas: [
          { p: '¿Qué le pedimos a la dirección?', r: ['s16.1'] },
          { p: '¿Hasta dónde quedó probado el diseño?', r: ['s16.2'] },
          { p: '¿Qué cambia con la propuesta?', r: ['s16.3'] },
        ],
      },
    ],
  },
};
