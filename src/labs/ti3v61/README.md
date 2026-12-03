# Páginas independientes de Minería de Datos (TI3V61)

Material interactivo del profesor, cada uno un solo archivo HTML con su CSS y
su JavaScript:

| Archivo | Página | Qué es |
| --- | --- | --- |
| `laboratorio.html` | `/inacap/ti3v61/laboratorio` | Laboratorio interactivo (19 módulos, 85 laboratorios) |
| `banco.html` | `/inacap/ti3v61/banco-preguntas` | Banco de preguntas (182 preguntas en 15 temas) |
| `simulador-r1.html` | `/inacap/ti3v61/simulador-r1` | Simulador de R · Parte 1 (Unidad 2) |
| `simulador-r2.html` | `/inacap/ti3v61/simulador-r2` | Simulador de R · Parte 2 (Unidad 2) |

El banco de preguntas de R (`/inacap/ti3v61/banco-r`) no es una página
independiente: es una página nativa del sitio, con datos en `banco-r/` (ver su
README).

Se publican con `src/pages/inacap/ti3v61/*.astro`, que pasan el HTML por
`render.js` (solo reapunta recursos a `public/labs/ti3v61/` y marca el
contenido para el buscador).

## Cambios hechos sobre los archivos originales

En todos:

- Se quitaron las tipografías de Google Fonts y se enlazó la piel
  (`saukcode.css` y `saukcode.js`, en `public/labs/ti3v61/`).

Solo en `laboratorio.html`:

- Se quitaron el interruptor «Modo clase» y el botón «Concepto al azar», con
  su código, y la frase del módulo 15 que mencionaba el modo clase.

En los simuladores la piel se enlaza con `data-page="sim"`: solo agrega la
cabecera del sitio y los colores; cada simulador conserva su índice lateral,
su buscador y su modo interrogación.

Todo lo demás vive en la piel y no toca el contenido: colores, tipografías,
marcos pixel, cabecera del sitio, un módulo por página en el laboratorio y un
tema por página en el banco. Las imágenes de ambos son las mismas y están en
`public/labs/ti3v61/img/`.

Para actualizar a una versión nueva: reemplazar el HTML, repetir los cambios
de arriba y copiar las imágenes nuevas.
