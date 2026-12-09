// Subsitio cursos.saukcode.cl: apuntes de bootcamps y cursos en línea
// (Código Facilito, DevTalles, Coursera, Udemy…). Oculto a propósito:
// noindex, fuera del sitemap y de Pagefind, y sin enlaces desde saukcode.cl,
// para avanzar a ritmo propio sin que se vea incompleto.
//
// Datos: un archivo por curso en src/data/cursos/<plataforma>/<id>.js
// (formato en src/data/cursos/LEEME.md). Apuntes: MDX en
// src/content/cursos/<plataforma>/<id>/<slug>.mdx. Imágenes y PDF:
// public/cursos/<plataforma>/<id>/… (no versionados; suben con sync-assets.sh).
import { plataformas } from '../data/cursos/plataformas.js';

// Base de los enlaces. En producción el subsitio se sirve en la raíz de
// cursos.saukcode.cl (nginx apunta a dist/cursos/), así que va vacía; en
// desarrollo las páginas siguen en localhost:4321/cursos/.
export const BASE = import.meta.env.DEV ? '/cursos' : '';

export { plataformas };

// Archivos que empiezan con _ no se publican (borradores, plantillas)
const modulos = import.meta.glob('../data/cursos/*/[!_]*.js', { eager: true });

const cursos = [];
for (const [ruta, mod] of Object.entries(modulos)) {
  const [plataforma, archivo] = ruta.split('/').slice(-2);
  const id = archivo.replace(/\.js$/, '').toLowerCase();
  const datos = mod.default;
  if (!plataformas[plataforma]) {
    throw new Error(`cursos: la plataforma «${plataforma}» (${ruta}) no está en src/data/cursos/plataformas.js`);
  }
  if (!datos?.titulo) throw new Error(`cursos: ${ruta} no tiene default export con titulo`);
  cursos.push({ ...numerar(datos), id, plataforma });
}

// Numera módulos y clases (correlativo en todo el curso) si no traen número
function numerar(datos) {
  let n = 0;
  const modulos = (datos.modulos ?? []).map((m, i) => ({
    ...m,
    numero: m.numero ?? String(i + 1).padStart(2, '0'),
    clases: (m.clases ?? []).map((c) => {
      n += 1;
      return { ...c, numero: c.numero ?? String(n).padStart(2, '0') };
    }),
  }));
  return { categoria: 'programming', estado: 'current', tipo: 'curso', ...datos, modulos };
}

const orden = (a, b) =>
  (plataformas[a.plataforma].orden ?? 99) - (plataformas[b.plataforma].orden ?? 99) || a.id.localeCompare(b.id);
cursos.sort(orden);

export function todosLosCursos() {
  return cursos;
}

export function cursosDe(plataforma) {
  return cursos.filter((c) => c.plataforma === plataforma);
}

export function getCurso(plataforma, id) {
  return cursos.find((c) => c.plataforma === plataforma && c.id === id);
}

/** Plataformas con al menos un curso, en orden, con sus cursos. */
export function plataformasConCursos() {
  return Object.entries(plataformas)
    .map(([id, p]) => ({ id, ...p, cursos: cursosDe(id) }))
    .filter((p) => p.cursos.length > 0)
    .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
}

/** Ruta pública de una página del subsitio: ruta('devtalles', 'dvt001', 'clase01'). */
export function ruta(...partes) {
  const limpio = partes.filter(Boolean).join('/');
  return limpio ? `${BASE}/${limpio}/` : `${BASE}/`;
}

/**
 * Enlace de un recurso o de una clase. Absoluto (/… o http…) queda igual;
 * relativo se resuelve dentro del curso (docs/slides.pdf → /<plataforma>/<id>/docs/slides.pdf).
 */
export function enlace(curso, href) {
  if (!href) return null;
  if (/^(https?:|mailto:|\/)/.test(href)) return href;
  return `${BASE}/${curso.plataforma}/${curso.id}/${href}`;
}

/** Slugs de apuntes registrados en un curso (solo esos se publican). */
export function slugsDe(curso) {
  return curso.modulos.flatMap((m) => m.clases.map((c) => c.slug).filter(Boolean));
}
