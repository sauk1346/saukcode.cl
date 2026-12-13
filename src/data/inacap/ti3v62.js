const courseData = {
  courseCode: "TI3V62",
  courseTitle: "Gestión de Seguridad de la Información",
  courseDescription: "Gestión de Seguridad de la Información es una asignatura Práctica, del área formativa de Tecnologías y Ciberseguridad, dictada en modalidad presencial. Al finalizar, el estudiante será capaz de Diseñar e Implementar infraestructuras tecnológicas seguras, considerando las normativas legales vigentes, requerimientos técnicos, necesidades de la industria y el aprendizaje continuo o permanente. Esta es una asignatura evaluativa, por lo que contempla una unidad final que tiene el objetivo de realizar una evaluación intermedia del Perfil de Egreso.",
  professorData: {
    name: "Rubén Andrés Coello González",
    email: "ruben.coello@inacapmail.cl"
  },
  unitsData: [
    { 
      unit: '1',
      description: 'Fundamentos de gestión de la seguridad de la información'
    },
    { 
      unit: '2',
      description: 'Seguridad en Cloud Computing'
    },
    { 
      unit: '3',
      description: 'Seguridad en Infraestructura red'
    },
  ],
  evaluationsData: [
    {
      evaluationNumber: 1,
      date: '',
      weighting: '15%',
      description: [
        {
          text: 'Informe 01',
          href: 'docs/informe01.pdf',
        },
        {
          text: 'Presentación',
          href: 'docs/presentacion.pdf',
        }
      ]
    },
    {
      evaluationNumber: 2,
      date: '',
      weighting: '35%',
      description: [
        {
          text: 'Informe 02',
          href: 'docs/informe02.pdf',
        },
        {
          text: 'Presentación',
          href: 'docs/presentacion02.pdf',
        }
      ]
    },
    {
      evaluationNumber: 3,
      date: 'Lun 21, Dic 2026',
      weighting: '35%',
      description:[ 
        {
          text: '',
          href: '',
        },
      ]
    },
    {
      evaluationNumber: 4,
      date: 'Lun 14, Dic 2026',
      weighting: '15%',
      description: [
        {
          text: 'Controles',
          href: 'controles',
        },
      ]
        
    },
  ],
  classData: [
    { 
      week: '01', 
      class: '01', 
      date: 'Lun 19, Oct 2026', 
      description: [
        {
          text: 'Introducción GSI',
          href: 'clase01'
        }
      ]
    },
    { 
      week: '01', 
      class: '02', 
      date: 'Mar 20, Oct 2026', 
      description: [
        {
          text: 'Suspensión clases: comunicado sede',
          strikethrough: true
        }
      ]
    },
    { 
      week: '02', 
      class: '03', 
      date: 'Lun 26, Oct 2026', 
      description: [
        {
          text: 'no asistí',
          strikethrough: true
        }
      ]
    },
    { 
      week: '02', 
      class: '04', 
      date: 'Mar 27, Oct 2026',
      description: [
        {
          text: 'Gobierno de seguridad y marco legal',
          href: 'clase04'
        }
      ]
    },
    { 
      week: '03', 
      class: '05', 
      date: 'Lun 02, Nov 2026',
      description: [
        {
          text: 'Controles, diseño seguro y vulnerabilidades',
          href: 'clase05'
        }
      ]
    },
    { 
      week: '03', 
      class: '06', 
      date: 'Mar 03, Nov 2026',
      description: [
        {
          text: 'Acceso, protección de datos y ambientes',
          href: 'clase06'
        }
      ]
    },
    { 
      week: '04', 
      class: '07', 
      date: 'Lun 09, Nov 2026', 
      description: [
        {
          text: 'Evaluación 01 (1)',
          href: ''
        }
      ]
    },
    { 
      week: '04', 
      class: '08', 
      date: 'Mar 10, Nov 2026', 
      description: [
        {
          text: 'Evaluación 01 (2)',
          href: ''
        }
      ]
    },
    { 
      week: '05', 
      class: '09', 
      date: 'Lun 16, Nov 2026', 
      description: [
        {
          text: 'Respaldo y replicación de datos',
          href: 'clase09'
        }
      ]
    },
    { 
      week: '05', 
      class: '10', 
      date: 'Mar 17, Nov 2026', 
      description: [
        {
          text: 'Seguridad en la nube: Azure y NIST',
          href: 'docs/clase10.pdf'
        }
      ]
    },
    { 
      week: '06', 
      class: '11', 
      date: 'Lun 23, Nov 2026', 
      description: [
        {
          text: 'WAF, certificados y firewalls',
          href: 'clase11'
        }
      ]
    },
    { 
      week: '06', 
      class: '12', 
      date: 'Mar 24, Nov 2026', 
      description: [
        {
          text: 'Cabeceras de seguridad HTTP',
          href: 'clase12'
        }
      ]
    },
    { 
      week: '07', 
      class: '13', 
      date: 'Lun 30, Nov 2026', 
      description: [
        {
          text: 'Por qué la nube cambia el problema',
          href: 'clase13'
        }
      ]
    },
    { 
      week: '07', 
      class: '14', 
      date: 'Mar 01, Dic 2026', 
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
      date: 'Mar 08, Dic 2026', 
      description: [
        {
          text: 'Feriado: Inmaculada Concepción',
          strikethrough: true
        }
      ]
    },
    { 
      week: '09', 
      class: '17', 
      date: 'Lun 14, Dic 2026', 
      description: [
        {
          text: '',
          href: ''
        }
      ]
    },
    { 
      week: '09', 
      class: '18', 
      date: 'Mar 15, Dic 2026', 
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
          text: 'Evaluación 03',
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
      date: 'Sáb 24, Oct 2026', 
      description: {
          text: 'Fundamentos de la gestión de seguridad de la información',
          href: 'docs/lectura01.pdf'
      }
    },
    { 
      week: '01', 
      lecture: '02', 
      date: 'Sáb 24, Oct 2026', 
      description: {
          text: 'La información vale más de lo que imaginas',
          href: 'lectura02'
      }
    },
    { 
      week: '02', 
      lecture: '03', 
      date: 'Sáb 31, Oct 2026', 
      description: {
          text: 'La seguridad funciona mejor por capas',
          href: 'lectura03'
      }
    },
    { 
      week: '03', 
      lecture: '04', 
      date: 'Sáb 07, Nov 2026', 
      description: {
          text: 'Seguridad en cloud computing',
          href: 'docs/lectura04.pdf'
      }
    },
    { 
      week: '03', 
      lecture: '05', 
      date: 'Sáb 07, Nov 2026', 
      description: {
          text: 'La nube exige decisiones seguras',
          href: 'lectura05'
      }
    },
    { 
      week: '04', 
      lecture: '06', 
      date: 'Sáb 14, Nov 2026', 
      description: {
          text: 'La auditoría revela lo que otros no observan',
          href: 'lectura06'
      }
    },
    { 
      week: '05', 
      lecture: '07', 
      date: 'Sáb 21, Nov 2026', 
      description: {
          text: 'Seguridad en infraestructura de red',
          href: 'docs/lectura07.pdf'
      }
    },
    { 
      week: '05', 
      lecture: '08', 
      date: 'Sáb 21, Nov 2026', 
      description: {
          text: 'Cada dispositivo puede convertirse en una vulnerabilidad',
          href: 'lectura08'
      }
    },
    { 
      week: '06', 
      lecture: '09', 
      date: 'Sáb 28, Nov 2026', 
      description: {
          text: 'Cada conexión deja una señal en la red',
          href: 'lectura09'
      }
    },
  ]
};

export default courseData;