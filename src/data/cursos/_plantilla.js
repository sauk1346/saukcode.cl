// Plantilla de un curso (no se publica: empieza con _).
// Copia este archivo a src/data/cursos/<plataforma>/<id>.js y complétalo.
export default {
  codigo: 'DVT001', // etiqueta corta que se muestra en la tarjeta
  titulo: 'JavaScript Moderno: Guía para dominar el lenguaje',
  tipo: 'curso', // 'curso' o 'bootcamp'
  categoria: 'programming', // programming, database, security, systems, math, business, methodology, general
  estado: 'current', // 'current' (en curso), 'completed' (terminado), 'pending' (por empezar)
  descripcion: 'De qué trata el curso, en una o dos frases.',
  instructor: 'Nombre del instructor', // opcional
  url: 'https://…', // opcional: página del curso en la plataforma
  certificado: '', // opcional: enlace al certificado
  modulos: [
    {
      nombre: 'Introducción a JavaScript',
      clases: [
        // slug: el apunte en src/content/cursos/<plataforma>/<id>/<slug>.mdx
        { nombre: 'Variables y comentarios', slug: 'clase01' },
        // sin slug: la clase aparece en la lista, todavía sin apunte
        { nombre: 'Prompt, confirm y alert' },
        // recursos: PDF, diapositivas o enlaces externos (ruta relativa = dentro del curso)
        { nombre: 'Tipos primitivos', slug: 'clase03', recursos: [{ texto: 'Diapositivas', href: 'docs/clase03.pdf' }] },
      ],
    },
  ],
};
