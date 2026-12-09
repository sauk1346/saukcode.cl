# Subsitio cursos.saukcode.cl

Apuntes de bootcamps y cursos en línea. Está **oculto** a propósito: lleva noindex, queda fuera del sitemap y del buscador, y saukcode.cl no lo enlaza. Así se puede avanzar a ritmo propio.

## Agregar un curso

1. Si la plataforma no existe, agrégala en `plataformas.js`. La clave es la carpeta y el primer tramo de la URL.
2. Crea `src/data/cursos/<plataforma>/<id>.js`. El `id` es el nombre del archivo y va en la URL (`cursos.saukcode.cl/<plataforma>/<id>/`). Copia el formato de `_plantilla.js`. Los archivos que empiezan con `_` no se publican.
3. Escribe cada apunte en `src/content/cursos/<plataforma>/<id>/<slug>.mdx`. Para que se publique, el `slug` tiene que estar registrado en una clase del curso.
4. Las imágenes y los PDF van en `public/cursos/<plataforma>/<id>/` (por ejemplo `images/` y `docs/`). No se versionan: suben al VPS con `scripts/sync-assets.sh` (el hook pre-push lo corre).
   - En un MDX, enlázalos con la ruta absoluta `/cursos/<plataforma>/<id>/images/x.png`. En el subdominio, nginx redirige `/cursos/…` a la ruta sin prefijo.
   - En los datos del curso, una ruta relativa (`docs/slides.pdf`) se resuelve dentro del curso.

## Ver en local

`astro dev` → `http://localhost:4321/cursos/`. En desarrollo los enlaces llevan el prefijo `/cursos`; en producción no (ver `BASE` en `src/lib/cursos.js`).
