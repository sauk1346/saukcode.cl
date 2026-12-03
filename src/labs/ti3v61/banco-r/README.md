# Banco de preguntas de R (TI3V61, Unidad 2)

Página nativa `/inacap/ti3v61/banco-r` (`src/pages/inacap/ti3v61/banco-r.astro`),
con la misma estructura que el laboratorio de CVET01: todas las preguntas se
escriben al compilar (para el buscador del sitio) y un script corto muestra un
tema por lámina, filtra por forma y origen y arma la ruleta de preguntas.

| Archivo | Qué es |
| --- | --- |
| `preguntas.json` | Datos generados: temas, preguntas y el código de los datos de la Lista. **No editar a mano.** |
| `render.js` | HTML de una pregunta (resaltado de R con Prism y salida con el bloque `terminal`). |

## De dónde sale `preguntas.json`

El banco se escribe y se verifica fuera del sitio, en la carpeta del ramo
(`Unidad02/Banco de preguntas R/`):

1. Las preguntas están en `preguntas/*.txt` (nuevas) y `preguntas/existentes/*.txt`
   (del profesor), con el formato de `herramientas/FORMATO.md`.
2. `python3 -I herramientas/verificar.py` las ejecuta todas en R y escribe
   `preguntas/verificadas.json` con las salidas reales.
3. `python3 -I herramientas/exportar.py` arma este `preguntas.json`.

Las salidas se generaron con R 4.6.1 (ggplot2, dplyr y corrplot cargados). Los
CSV que usan las preguntas de carga están en `public/inacap/ti3v61/data/`.
