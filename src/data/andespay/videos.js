// Videos del caso, publicados en YouTube. Para agregar o cambiar uno basta
// editar esta lista; un video sin `url` se muestra como «pendiente».
export const VIDEOS = [
  {
    grupo: 'Para empezar',
    titulo: 'Resumen del caso 1 y de la defensa',
    detalle: 'El caso, el problema, la solución y qué presenta cada bloque.',
    duracion: '4:00',
    url: 'https://www.youtube.com/watch?v=xR_idKQ7DEM',
  },
  {
    grupo: 'Defensa',
    titulo: 'Simulación de la defensa completa',
    detalle: 'Las 16 diapositivas con la voz de cada integrante. Sirve para ensayar los 3 minutos por bloque.',
    duracion: '15:18',
    url: 'https://www.youtube.com/watch?v=ccKbyiU6Mj4',
  },
  {
    grupo: 'Glosarios por integrante',
    integrante: 'I1',
    titulo: 'Glosario 1 · Diego Orellana',
    detalle: 'Bloque 1 · Escenario y riesgo',
    duracion: '3:00',
    url: 'https://www.youtube.com/watch?v=3APK4jCfQj0',
  },
  {
    grupo: 'Glosarios por integrante',
    integrante: 'I2',
    titulo: 'Glosario 2 · Alex Camus',
    detalle: 'Bloque 2 · Arquitectura objetivo',
    duracion: '3:14',
    url: 'https://www.youtube.com/watch?v=KldJSkTglIM',
  },
  {
    grupo: 'Glosarios por integrante',
    integrante: 'I3',
    titulo: 'Glosario 3 · Antonio Morales',
    detalle: 'Bloque 3 · Identidad y acceso',
    duracion: '3:57',
    url: 'https://www.youtube.com/watch?v=_tPA8no3kVg',
  },
  {
    grupo: 'Glosarios por integrante',
    integrante: 'I4',
    titulo: 'Glosario 4 · Daniel Otero',
    detalle: 'Bloque 4 · Procedimiento de auditoría',
    duracion: '3:37',
    url: 'https://www.youtube.com/watch?v=iPIoytMICzM',
  },
  {
    grupo: 'Glosarios por integrante',
    integrante: 'I5',
    titulo: 'Glosario 5 · Francisco Palacios',
    detalle: 'Bloque 5 · Evaluación y remediación',
    duracion: '3:27',
    url: 'https://www.youtube.com/watch?v=l6LnTKGdMqg',
  },
];

export const videoGlosario = (integrante) => VIDEOS.find((v) => v.integrante === integrante);
