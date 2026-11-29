// Utilidades del subsitio /andespay (material de la evaluación 2, caso 1):
// carga de las fuentes copiadas, resaltado con Prism en el build y formato
// de los textos de explicación con enlaces al glosario.
import Prism from 'prismjs';
import 'prismjs/components/prism-hcl.js';
import 'prismjs/components/prism-sql.js';
import 'prismjs/components/prism-python.js';
import 'prismjs/components/prism-bash.js';
import 'prismjs/components/prism-json.js';
import glosario from '../data/andespay/glosario.json';

// Base de los enlaces. En producción el subsitio se sirve en la raíz de
// andespay.saukcode.cl (nginx apunta a dist/andespay/), así que va vacía; en
// desarrollo las páginas siguen en localhost:4321/andespay/.
export const BASE = import.meta.env.DEV ? '/andespay' : '';

export const INTEGRANTES = [
  { id: 'I1', n: 1, nombre: 'Diego Orellana', bloque: 'Escenario y riesgo', diapositivas: '1 a 4', enVivo: '—' },
  { id: 'I2', n: 2, nombre: 'Alex Camus', bloque: 'Arquitectura objetivo', diapositivas: '5 a 7', enVivo: 'Capturas del laboratorio de Azure' },
  { id: 'I3', n: 3, nombre: 'Antonio Morales', bloque: 'Identidad y acceso', diapositivas: '8 a 10', enVivo: 'Política en código y prueba de federación' },
  { id: 'I4', n: 4, nombre: 'Daniel Otero', bloque: 'Procedimiento de auditoría', diapositivas: '11 a 13', enVivo: 'Consultas P-10 y P-07' },
  { id: 'I5', n: 5, nombre: 'Francisco Palacios', bloque: 'Evaluación y remediación', diapositivas: '14 a 16', enVivo: '—' },
];

// Hallazgos del caso (texto literal de la guía, pág. 7)
export const HALLAZGOS = [
  { id: 'H1', corto: 'Clave entre nubes sin rotar', texto: 'Credencial de larga duración entre nubes, sin rotación registrada en 34 meses y con permisos equivalentes a administrador sobre el bucket de conciliación.' },
  { id: 'H2', corto: 'Propietarios permanentes', texto: 'Privilegio permanente de propietario en producción, sin aprobación, sin vigencia y sin revisión de accesos documentada.' },
  { id: 'H3', corto: 'MFA parcial', texto: 'Autenticación multifactor exigida solo a usuarios administrativos que ingresan desde fuera de la red corporativa; los proveedores externos están exceptuados por una regla temporal creada hace 11 meses.' },
  { id: 'H4', corto: 'Cuenta compartida', texto: 'Cuenta de servicio compartida e interactiva, sin trazabilidad individual de quién ejecutó cada despliegue.' },
  { id: 'H5', corto: 'Datos de tarjeta en preproducción', texto: 'Datos de tarjeta accesibles por consulta directa desde preproducción mediante una copia de producción sin enmascarar, tomada hace cinco semanas.' },
  { id: 'H6', corto: 'Registros insuficientes', texto: 'Retención de registros insuficiente para responder el requerimiento de doce meses del cliente bancario, y sin protección contra alteración o borrado.' },
  { id: 'H7', corto: 'Alertas sin responsable', texto: 'Sin propietario asignado para la revisión de alertas: en los últimos tres meses se generaron 1.240 alertas y ninguna fue cerrada formalmente.' },
];

// --- Fuentes -----------------------------------------------------------
const crudos = import.meta.glob('../data/andespay/fuentes/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Texto de un archivo de fuentes/, por su ruta relativa. */
export function fuente(ruta) {
  const texto = crudos[`../data/andespay/fuentes/${ruta}`];
  if (texto === undefined) throw new Error(`andespay: no existe la fuente ${ruta}`);
  return texto.replace(/\n$/, '');
}

const LENGUAJES = { hcl: 'hcl', sql: 'sql', python: 'python', bash: 'bash', json: 'json' };

export function lenguajeDe(ruta, declarado) {
  if (declarado && LENGUAJES[declarado]) return declarado;
  if (ruta.endsWith('.tf')) return 'hcl';
  if (ruta.endsWith('.sql')) return 'sql';
  if (ruta.endsWith('.py')) return 'python';
  if (ruta.endsWith('.sh')) return 'bash';
  if (ruta.endsWith('.json') || ruta.endsWith('.tftpl')) return 'json';
  return null;
}

export function escapar(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Resalta un archivo completo y lo devuelve como arreglo de líneas HTML.
 * Los <span> de tokens que cruzan un salto de línea se cierran y se
 * vuelven a abrir, para que cada línea sea HTML válido por sí sola.
 */
export function lineasResaltadas(texto, lenguaje) {
  const html = lenguaje && Prism.languages[lenguaje]
    ? Prism.highlight(texto, Prism.languages[lenguaje], lenguaje)
    : escapar(texto);
  const lineas = [];
  const abiertos = [];
  let actual = '';
  const re = /<span[^>]*>|<\/span>|\n|[^<\n]+|</g;
  let m;
  while ((m = re.exec(html))) {
    const t = m[0];
    if (t === '\n') {
      lineas.push(actual + '</span>'.repeat(abiertos.length));
      actual = abiertos.join('');
    } else if (t.startsWith('<span')) {
      abiertos.push(t);
      actual += t;
    } else if (t === '</span>') {
      abiertos.pop();
      actual += t;
    } else {
      actual += t;
    }
  }
  lineas.push(actual + '</span>'.repeat(abiertos.length));
  return lineas;
}

// --- Glosario ----------------------------------------------------------
export function normalizar(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const indiceGlosario = new Map();
for (const t of glosario.terminos) {
  indiceGlosario.set(normalizar(t.termino), t);
  for (const a of t.alias ?? []) {
    if (!indiceGlosario.has(normalizar(a))) indiceGlosario.set(normalizar(a), t);
  }
}

export function terminoGlosario(nombre) {
  return indiceGlosario.get(normalizar(nombre));
}

/**
 * Formato en línea de los textos de explicación: `código`, **negrita** y
 * [[término]] (enlace al glosario si existe; texto plano si no).
 */
export function formato(texto = '') {
  let s = escapar(texto);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>');
  s = s.replace(/\[\[([^\]]+)\]\]/g, (_, nombre) => {
    const crudo = nombre.replace(/&amp;/g, '&');
    const t = terminoGlosario(crudo);
    if (!t) return nombre;
    return `<a class="ap-term" href="${BASE}/glosario/#${t.id}" title="${escapar(t.significado)}">${nombre}</a>`;
  });
  return s;
}

export { glosario };
