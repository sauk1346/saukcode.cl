const courseData = {
  courseCode: "TI3V61",
  courseTitle: "Minería de Datos",
  courseDescription: "Minería de datos es una asignatura práctica del área formativa de especialidad de Tecnologías de Información y Ciberseguridad, dictada en modalidad semipresencial. Al finalizar, el estudiante será capaz de aplicar herramientas y técnicas para generar conocimiento, a través de un proceso de descubrimiento y extracción de información, considerando la Ética y la Ciudadanía.",
  professorData: {
    name: "Alejandro Hernán Cuevas Rivero",
    email: "alejandro.cuevas04@inacapmail.cl"
  },
  unitsData: [
    { 
      unit: '1',
      description: 'Fundamentos de la minería de datos'
    },
    { 
      unit: '2',
      description: 'Análisis estadístico y descriptivo de los datos'
    },
    { 
      unit: '3',
      description: 'Procesamiento y análisis de datos'
    },
  ],
  evaluationsData: [
    {
      evaluationNumber: 1,
      date: '',
      weighting: '15%',
      description: {
        text: 'Prueba Mixta (alternativa-escrita)',
        href: 'eval01',
      }
    },
    {
      evaluationNumber: 2,
      date: 'Jue 03, Dic 2026',
      weighting: '35%',
      description: {
        text: 'Interrogación sobre R',
        href: '',
      }
    },
    {
      evaluationNumber: 3,
      date: 'Dom 20, Dic 2026',
      weighting: '35%',
      description:[ 
        {
          text: 'Trabajo práctico: CRISP-DM y EDA con R',
          href: 'docs/guia-evaluacion03.pdf',
        },
      ]
    },
    {
      evaluationNumber: 4,
      date: 'Sáb 19, Dic 2026',
      weighting: '15%',
      description: [
        {
          text: 'Evaluación Diagnóstica',
          href: 'diagnostica',
        },
        {
          text: 'Controles',
          href: 'controles',
        },
      ]
        
    },
  ],
  // Pestaña «Laboratorio»: material interactivo del profesor (páginas independientes)
  labData: [
    {
      title: 'Laboratorio interactivo',
      href: 'laboratorio',
      meta: '19 módulos · 85 laboratorios',
      description: 'Material interactivo del profesor, un módulo por página.',
      newTab: true,
    },
    {
      title: 'Banco de preguntas',
      href: 'banco-preguntas',
      meta: '182 preguntas · 15 temas',
      description: 'Preguntas de repaso del profesor, un tema por página.',
      newTab: true,
    },
    {
      title: 'Banco de preguntas de R',
      href: 'banco-r',
      meta: 'Unidad 2 · 519 preguntas · 18 temas',
      description: 'Preparación de la interrogación sobre R: escribir código, predecir la salida, explicar y encontrar errores, con respuestas verificadas en R.',
    },
    {
      title: 'Simulador de R · Parte 1',
      href: 'simulador-r1',
      meta: 'Unidad 2 · 12 simuladores · 21 ejercicios',
      description: 'Material del profesor: de calculadora a vectores, con consolas para probar cada concepto.',
      newTab: true,
    },
    {
      title: 'Simulador de R · Parte 2',
      href: 'simulador-r2',
      meta: 'Unidad 2 · 20 simuladores · 29 ejercicios',
      description: 'Material del profesor: matrices, listas, data frames, control de flujo y estadística descriptiva.',
      newTab: true,
    },
  ],
  classData: [
    { 
      week: '01', 
      class: '01', 
      date: 'Lun 19, Oct 2026', 
      description: [
        {
          text: 'Presentación Inicial',
          href: 'docs/clase01a.pdf'
        },
        {
          text: 'Introducción a Minería de Datos',
          href: 'docs/clase01b.pdf'
        },
        
      ]
    },
    { 
      week: '01', 
      class: '02', 
      date: 'Jue 22, Oct 2026', 
      description: [
        {
          text: 'De los datos a modelos útiles',
          href: 'docs/clase02a.pdf'
        },
        {
          text: 'Fundamentos matemáticos',
          href: 'docs/clase02b.pdf'
        },
      ]
    },
    { 
      week: '02', 
      class: '03', 
      date: 'Lun 26, Oct 2026', 
      description: [
        {
          text: 'Estadística, distancias y ganancias de información',
          href: 'docs/clase03a.pdf'
        },
        {
          text: 'Estadística Descriptiva e Inferencial',
          href: 'docs/clase03b.pdf'
        },
        {
          text: 'Temario prueba Unidad I',
          href: 'docs/clase03c.pdf'
        },
      ]
    },
    { 
      week: '02', 
      class: '04', 
      date: 'Jue 29, Oct 2026', 
      description: [
        {
          text: 'Reforzamiento Unidad I',
          href: 'docs/clase04a.pdf'
        },
      ]
    },
    { 
      week: '03', 
      class: '05', 
      date: 'Lun 02, Nov 2026', 
      description: [
        {
          text: 'Guía de ejercicios Unidad 1',
          href: 'clase05a'
        },
        {
          text: 'Guía de preparación prueba mixta',
          href: 'clase05b'
        }
      ]
    },
    { 
      week: '03', 
      class: '06', 
      date: 'Jue 05, Nov 2026', 
      description: [
        {
          text: 'Evaluación 01',
          href: ''
        }
      ]
    },
    { 
      week: '04', 
      class: '07', 
      date: 'Lun 09, Nov 2026', 
      description: [
        {
          text: 'Revisión Evaluación 01',
          href: ''
        }
      ]
    },
    { 
      week: '04', 
      class: '08', 
      date: 'Jue 12, Nov 2026', 
      description: [
        {
          text: 'Introducción R',
          href: 'clase08a'
        },
        {
          text: 'Vista general de R',
          href: 'clase08b'
        },
        {
          text: 'Libro: R para principiantes (J. B. Mendoza)',
          href: 'https://bookdown.org/jboscomendoza/r-principiantes4/'
        },
        {
          text: 'Libro: R para principiantes (E. Paradis)',
          href: 'https://cran.r-project.org/doc/contrib/rdebuts_es.pdf'
        }
      ]
    },
    { 
      week: '05', 
      class: '09', 
      date: 'Lun 16, Nov 2026', 
      description: [
        {
          text: 'Ejercicios de repaso',
          href: 'clase09a'
        },
        {
          text: 'Matrices, valores especiales y texto',
          href: 'clase09b'
        }
      ]
    },
    { 
      week: '05', 
      class: '10', 
      date: 'Jue 19, Nov 2026', 
      description: [
        {
          text: 'Vista general de R (continuación)',
          href: 'clase10a'
        },
        {
          text: 'Condicionales y ciclos',
          href: 'clase10b'
        }
      ]
    },
    { 
      week: '06', 
      class: '11', 
      date: 'Lun 23, Nov 2026', 
      description: [
        {
          text: 'Caso práctico: matrices, gráficos y cruce de tablas',
          href: 'clase11a'
        },
        {
          text: 'Estadística descriptiva y correlación',
          href: 'clase11b'
        }
      ]
    },
    { 
      week: '06', 
      class: '12', 
      date: 'Jue 26, Nov 2026', 
      description: [
        {
          text: 'Análisis descriptivo con R',
          href: 'clase12a'
        },
        {
          text: 'Tarea: análisis descriptivo de mtcars',
          href: 'clase12b'
        }
      ]
    },
    { 
      week: '07', 
      class: '13', 
      date: 'Lun 30, Nov 2026', 
      description: [
        {
          text: 'Regresión lineal',
          href: 'clase13a'
        },
        {
          text: 'Tarea: análisis gráfico de tenistas chilenos',
          href: 'clase13b'
        }
      ]
    },
    { 
      week: '07', 
      class: '14', 
      date: 'Jue 03, Dic 2026', 
      description: [
        {
          text: 'Evaluación 02',
          href: ''
        }
      ]
    },
    { 
      week: '08', 
      class: '15', 
      date: 'Lun 07, Dic 2026', 
      description: [
        {
          text: 'Suspensión clases: inter-feriado',
          strikethrough: true
        }
      ]
    },
    { 
      week: '08', 
      class: '16', 
      date: 'Jue 10, Dic 2026', 
      description: [
        {
          text: 'Instrucciones Evaluación 03',
          href: 'docs/guia-evaluacion03.pdf'
        },
        {
          text: 'Plantilla CRISP-DM + EDA (notebook)',
          href: 'docs/plantilla-evaluacion03.ipynb'
        },
        {
          text: 'Datos: pacientes_evaluacion_limpieza.csv',
          href: 'data/pacientes_evaluacion_limpieza.csv'
        }
      ]
    },
    { 
      week: '09', 
      class: '17', 
      date: 'Lun 14, Dic 2026', 
      description: [
        {
          text: 'Evaluación 02 (recuperación)',
          href: ''
        }
      ]
    },
    { 
      week: '09', 
      class: '18', 
      date: 'Jue 17, Dic 2026', 
      description: [
        {
          text: '',
          href: ''
        }
      ]
    },
    { 
      week: '10', 
      class: '19', 
      date: 'Lun 21, Dic 2026', 
      description: [
        {
          text: 'Interrogación (según uso de IA)',
          href: ''
        }
      ]
    },
    { 
      week: '10', 
      class: '20', 
      date: 'Jue 24, Dic 2026', 
      description: [
        {
          text: 'Cierre de Notas',
          href: ''
        }
      ]
    },
  ],
  lectureData: [
    { 
      week: '01', 
      lecture: '01', 
      date: 'Dom 25, Oct 2026', 
      description: {
          text: 'Fundamentos de la minería de datos',
          href: 'docs/lectura01.pdf'
      }
    },
    { 
      week: '01', 
      lecture: '02', 
      date: 'Dom 25, Oct 2026', 
      description: {
          text: 'Datos en todas partes: el origen de la minería de datos',
          href: 'lectura02'
      }
    },
    { 
      week: '02', 
      lecture: '03', 
      date: 'Dom 01, Nov 2026', 
      description: {
          text: 'Precedir o describir: dos miradas para entender los datos y datos limpios, decisiones certeras',
          href: 'lectura03'
      }
    },
    { 
      week: '03', 
      lecture: '04', 
      date: 'Dom 08, Nov 2026', 
      description: {
          text: 'Análisis estadístico y descriptivo de los datos',
          href: 'docs/lectura04.pdf'
      }
    },
    { 
      week: '03', 
      lecture: '05', 
      date: 'Dom 08, Nov 2026', 
      description: {
          text: 'R como aliado: tus primeros pasos en estadística / Media, mediana y más: estadística básica en R',
          href: 'lectura05'
      }
    },
    { 
      week: '04', 
      lecture: '06', 
      date: 'Dom 15, Nov 2026', 
      description: {
          text: 'El origen de la minería de datos / De lo crudo a lo útil: transformación y validación',
          href: 'lectura06'
      }
    },
    { 
      week: '05', 
      lecture: '07', 
      date: 'Dom 22, Nov 2026', 
      description: {
          text: 'Describir para comprender: análisis descriptivo en R / Patrones ocultos: visualización y correlación en R',
          href: 'lectura07'
      }
    },
    { 
      week: '06', 
      lecture: '08', 
      date: 'Dom 29, Nov 2026', 
      description: {
          text: 'Anticipar el futuro: regresión y predicción en R / Clasificar para decidir: modelos predictivos aplicados',
          href: 'lectura08'
      }
    },
    { 
      week: '07', 
      lecture: '09', 
      date: 'Dom 06, Dic 2026', 
      description: {
          text: 'Procesamiento y análisis de datos',
          href: 'docs/lectura09.pdf'
      }
    },
    { 
      week: '07', 
      lecture: '10', 
      date: 'Dom 06, Dic 2026', 
      description: {
          text: 'El arsenal analítico: técnicas que transforman datos, normas ISO y marcos de referencia',
          href: 'lectura10'
      }
    },
    { 
      week: '08', 
      lecture: '11', 
      date: 'Dom 13, Dic 2026', 
      description: {
          text: 'Normas en acción: analítica con estándares e inferencia estadística en R',
          href: ''
      }
    },
    { 
      week: '09', 
      lecture: '12', 
      date: 'Dom 20, Dic 2026', 
      description: {
          text: 'Datos que hablan: interpretar resultados con criterio',
          href: ''
      }
    },
  ]
};

export default courseData;