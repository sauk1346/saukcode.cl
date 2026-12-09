// Plataformas del subsitio cursos.saukcode.cl. La clave es la carpeta de
// src/data/cursos/<clave>/ y el primer tramo de la URL. Solo se publican las
// que tienen al menos un curso.
export const plataformas = {
  codigofacilito: {
    nombre: 'Código Facilito',
    url: 'https://codigofacilito.com',
    orden: 1,
  },
  devtalles: {
    nombre: 'DevTalles',
    url: 'https://cursos.devtalles.com',
    orden: 2,
  },
  coursera: {
    nombre: 'Coursera',
    url: 'https://www.coursera.org',
    orden: 3,
  },
  udemy: {
    nombre: 'Udemy',
    url: 'https://www.udemy.com',
    orden: 4,
  },
  platzi: {
    nombre: 'Platzi',
    url: 'https://platzi.com',
    orden: 5,
  },
  udd: {
    nombre: 'UDD (Universidad del Desarrollo)',
    url: 'https://bootcamp.udd.cl',
    orden: 6,
  },
};
