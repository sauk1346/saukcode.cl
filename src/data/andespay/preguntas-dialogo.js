// Preguntas por diapositiva para que cada integrante arme su diálogo a partir
// de sus respuestas. La página Defensa las muestra al inicio de cada bloque.
// `diapositivas` usa los id de guion.json (s01…s16).
// `origen`: 'grupo' = escritas por el grupo (texto literal);
//           'propuesta' = redactadas por el sitio a partir del guion, pendientes
//           de revisión (la página lo indica). Al reemplazarlas por las del
//           grupo, cambia el origen a 'grupo'.
export const PREGUNTAS_DIALOGO = {
  I1: {
    origen: 'grupo',
    grupos: [
      {
        diapositivas: ['s01', 's02'],
        preguntas: ['¿Qué es AndesPay?', '¿Cómo opera?', '¿De qué nos encargamos?', '¿Cuál es el problema actual?'],
      },
      {
        diapositivas: ['s03'],
        preguntas: [
          '¿Qué se protege y qué está abierto actualmente?',
          '¿Cómo modelamos las amenazas?',
          '¿Cómo clasificamos los activos?',
        ],
      },
      {
        diapositivas: ['s04'],
        preguntas: ['¿Cuáles son los riesgos encontrados?', '¿Cómo ordenamos estos riesgos?'],
      },
    ],
  },
  I2: {
    origen: 'propuesta',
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
    origen: 'propuesta',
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
    origen: 'propuesta',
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
    origen: 'propuesta',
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
