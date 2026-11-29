// Preguntas por diapositiva para que cada integrante arme su diálogo a partir
// de sus respuestas. La página Defensa las muestra al inicio de cada bloque.
// `diapositivas` usa los id de guion.json (s01…s16).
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
          '¿Qué es AndesPay y dónde opera?',
          '¿Para qué usa cada una de sus dos nubes?',
          '¿Cuál fue nuestro encargo?',
        ],
      },
      {
        diapositivas: ['s02'],
        preguntas: [
          '¿Qué le exige el banco a AndesPay para renovar el contrato?',
          '¿Por qué hoy AndesPay no puede responderle?',
          '¿Qué vamos a mostrar en estos quince minutos?',
        ],
      },
      {
        diapositivas: ['s03'],
        preguntas: [
          '¿Qué datos protegemos?',
          '¿Cuáles son las tres puertas abiertas a esos datos?',
          '¿Qué impide que AndesPay se dé cuenta de un ataque?',
          '¿Cómo modelamos las amenazas y cómo calculamos el riesgo?',
          '¿Cómo clasificamos los activos y por qué esos quedan como restringidos?',
        ],
      },
      {
        diapositivas: ['s04'],
        preguntas: [
          '¿Cómo ordenamos los riesgos si todos salen críticos?',
          '¿Cuáles son los tres riesgos priorizados y qué puede pasar con cada uno?',
          '¿Qué hacemos con la pérdida de evidencia y la detección tardía?',
          '¿La puntuación del riesgo es una estadística?',
          '¿Por qué el problema es de AndesPay y no de Microsoft o Amazon?',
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
          '¿Qué mantuvimos y qué cambia en la arquitectura?',
          '¿Qué queda expuesto a internet y qué no?',
          '¿Cómo se conectan Azure y AWS?',
          '¿Dónde se guarda la evidencia y quién la controla?',
          '¿Quién decide y quién aplica las reglas de acceso?',
        ],
      },
      {
        diapositivas: ['s06'],
        preguntas: [
          '¿Qué respalda quitar los accesos públicos?',
          '¿Qué pilares se perjudican y cuánto cuesta?',
          '¿Por qué aceptamos ese costo?',
        ],
      },
      {
        diapositivas: ['s07'],
        preguntas: [
          '¿Dónde probamos el diseño?',
          '¿Qué rechazó y qué aceptó Azure?',
          '¿Qué no pudimos probar y por qué?',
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
          '¿Cómo reemplazamos la clave entre nubes?',
          '¿Qué revisa AWS antes de dar acceso?',
          '¿Qué pasa si se filtra el repositorio o alguien fabrica un token?',
          '¿Cómo lo probamos?',
        ],
      },
      {
        diapositivas: ['s09'],
        preguntas: [
          '¿Qué pasa con los 14 propietarios permanentes?',
          '¿Qué se exige para activar un permiso alto?',
          '¿Cómo separamos funciones?',
          '¿Cuánto cuesta?',
        ],
      },
      {
        diapositivas: ['s10'],
        preguntas: [
          '¿Qué pasa si falla el acceso condicional?',
          '¿Cómo se protegen y se vigilan las cuentas de emergencia?',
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
          '¿Qué registros guardamos y por cuánto tiempo?',
          '¿Cuánto cuesta y cómo lo contenemos?',
          '¿Dónde se guardan y quién puede borrarlos?',
        ],
      },
      {
        diapositivas: ['s12'],
        preguntas: [
          '¿Cómo respondemos la pregunta del banco?',
          '¿Qué encontró la consulta?',
          '¿Por qué usamos datos sintéticos?',
        ],
      },
      {
        diapositivas: ['s13'],
        preguntas: [
          '¿Cómo sabe el banco que los registros no se alteraron?',
          '¿Qué encontró la prueba de integridad?',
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
          '¿Cómo evaluamos los controles?',
          '¿Cuántos casos detectó el procedimiento y cuál no?',
          '¿Cómo medimos si el procedimiento funciona?',
          '¿Cuántos controles tienen una prueba ejecutada?',
        ],
      },
      {
        diapositivas: ['s15'],
        preguntas: [
          '¿En qué orden se remedian los hallazgos?',
          '¿Cuándo se considera cerrado un hallazgo?',
          '¿Qué hacemos con la lectura masiva con eventos borrados?',
        ],
      },
      {
        diapositivas: ['s16'],
        preguntas: [
          '¿Qué le pedimos a la dirección?',
          '¿Hasta dónde quedó probado el diseño?',
          '¿Qué cambia con la propuesta?',
        ],
      },
    ],
  },
};
